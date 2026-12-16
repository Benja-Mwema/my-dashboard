'use strict';
// Filenames carry the content hash. Only the small revision file needs revalidation.
window.AurumDelivery = {
  interval: 15 * 60 * 1000,
  async revision(key) {
    const response = await fetch('delivery/' + key + '.json', {cache: 'no-cache'});
    if (!response.ok) throw Error('Revision unavailable (' + response.status + ')');
    return response.json();
  },
  async read(filename) {
    const response = await fetch('delivery/' + filename, {cache: 'force-cache'});
    if (!response.ok) throw Error('Published data unavailable (' + response.status + ')');
    return response.json();
  }
};

// Bounded cache: one verified generation per symbol and dataset, including across reloads.
(() => {
  const api = window.AurumDelivery;
  const market = document.currentScript.dataset.market;
  const memory = new Map();
  const db = new Promise(resolve => {
    try {
      const req = indexedDB.open('aurum-delivery-v1', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('data');
      req.onsuccess = () => resolve(req.result);
      req.onerror = req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
  async function cache(id, value) {
    const storage = await db;
    if (!storage) {
      if (value) memory.set(id,value);
      return memory.get(id);
    }
    return new Promise(resolve => {
      try {
        const tx = storage.transaction('data', value ? 'readwrite' : 'readonly');
        const store = tx.objectStore('data');
        const req = value ? store.put(value,id) : store.get(id);
        tx.oncomplete = () => resolve(req.result);
        tx.onabort = tx.onerror = () => resolve();
      } catch { resolve(); }
    });
  }
  async function sha(bytes) {
    const hash = await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2,'0')).join('');
  }
  async function verified(rows, expected, n) {
    if (!expected || rows.length !== n) return false;
    const data = new DataView(new ArrayBuffer(40*n));
    let pos=0;
    for (const row of rows) {
      if (!row || Object.keys(row).length !== 5) return false;
      for (const name of ['time','open','high','low','close']) {
        if (!Number.isFinite(row[name])) return false;
        data.setFloat64(pos,row[name]); pos+=8;
      }
    }
    return await sha(data.buffer) === expected;
  }
  api.update = async (key, revision, kind) => {
    const {meta, tail, count} = revision;
    const symbol = key==='gold' ? 'XAUUSD.pro' : key.toUpperCase()+'.pro';
    if (!meta || !crypto.subtle) return api.read(revision[kind]);
    if (meta.symbol !== symbol) throw Error('Wrong revision');
    const preview = kind === 'recent';
    const field = preview ? 'candles' : 'completed';
    const size = preview ? Math.min(96,count) : count;
    const hash = revision[kind+'Hash'];
    const id = kind+'/'+symbol+'/'+meta.timeframe;
    const prior = await cache(id);
    if (hash && size && prior && Array.isArray(prior.rows) && tail.length) {
      const rows = prior.rows.filter(r=>r && r.time<tail[0].time).concat(tail).slice(-size);
      if (await verified(rows, hash, size)) {
        if (prior.hash !== hash) await cache(id,{rows,hash});
        return {...meta,[field]:rows};
      }
    }
    const full = await api.read(revision[kind]);
    if (full.symbol !== symbol || full.timeframe !== meta.timeframe) throw Error('Chart identity mismatch');
    if (hash && size) {
      if (!await verified(full[field],hash,size)) throw Error('Candle integrity check failed');
      await cache(id,{rows:full[field],hash});
    }
    return full;
  };
  // Only explicit history visits or manual refreshes use this path.
  api.snapshot = async (name, options) => {
    if (!market || !crypto.subtle) return fetch(name, options);
    let expected;
    try { expected = (await api.revision(market+'-history'))[name]; } catch {}
    if (!expected) return fetch(name,options);
    const id = 'history/'+market+'/'+name;
    const hit = await cache(id);
    if (hit?.hash === expected && hit.bytes instanceof ArrayBuffer && await sha(hit.bytes) === expected)
      return new Response(hit.bytes,{headers:{'Content-Type':'application/json'}});
    const response = await fetch(name,options);
    if (response.ok) {
      const bytes = await response.clone().arrayBuffer();
      if (await sha(bytes) === expected) await cache(id,{hash:expected,bytes});
    }
    return response;
  };
  if (market) {
    const notice = document.createElement('div');
    notice.style.cssText='background:#122634;color:#dfecf4;padding:8px 16px;font:14px system-ui;text-align:center';
    notice.textContent='Research snapshot · Reload for new signals or replay data. Live chart checks every 15 minutes.';
    document.body.prepend(notice);
  }
})();

// Full dashboards keep their assets at the site root via <base>. Resolve
// ordinary section links inside the current dashboard after UI tab handlers.
if (document.querySelector('base')) {
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor || event.defaultPrevented || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    location.hash = anchor.hash;
    document.getElementById(anchor.hash.slice(1))?.scrollIntoView();
  });
}
