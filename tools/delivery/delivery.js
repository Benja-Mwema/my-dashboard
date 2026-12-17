'use strict';
// Resolve once across tabs. Pin all reads in a refresh to the same immutable commit.
const aurumRoot='https://raw.githubusercontent.com/Benja-Mwema/my-dashboard/';
const refs=new Map();
async function latestPublication(){
  const lookup=async()=>{
    const key='aurum-main-ref-v1';
    let prior;
    try {prior=JSON.parse(localStorage.getItem(key));} catch {}
    if (prior && /^[0-9a-f]{40}$/.test(prior.sha) && Date.now()>=prior.at && Date.now()-prior.at<60000) return prior.sha;
    try {
      const res=await fetch('https://api.github.com/repos/Benja-Mwema/my-dashboard/git/ref/heads/main',
        {cache:'no-store',signal:AbortSignal.timeout(8000)});
      if (!res.ok) throw Error('Reference unavailable');
      const sha=(await res.json()).object?.sha;
      if (!/^[0-9a-f]{40}$/.test(sha)) throw Error('Invalid revision');
      try{localStorage.setItem(key,JSON.stringify({sha,at:Date.now()}));}catch{}
      return sha;
    } catch {return 'main';}
  };
  return navigator.locks ? navigator.locks.request('aurum-live-ref',lookup) : lookup();
}
function feedWarning(message) {
  let bar=document.getElementById('feed-warning');
  if (!bar) {
    bar=document.createElement('div');bar.id='feed-warning';bar.role='alert';
    bar.style.cssText='position:sticky;top:0;z-index:9999;background:#ffe3a1;color:#3c2900;padding:10px;text-align:center';
    document.body.prepend(bar);
  }
  bar.textContent=message;bar.hidden=!message;
}
async function liveGet(path,tag,hash,ref) {
  if (!/^[a-z0-9_./-]+$/i.test(path)||path.includes('..')) throw Error('Invalid feed path');
  try {
    const response=await fetch(aurumRoot+ref+'/'+path+'?v='+tag,{cache:'no-store',signal:AbortSignal.timeout(20000)});
    if (!response.ok) throw Error('HTTP '+response.status);
    if (hash) {
      const h=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
      const actual=Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,'0')).join('');
      if (!actual.startsWith(hash)) throw Error('Publication changed during read. Refresh again.');
    }
    return response;
  } catch (e) {feedWarning('Data update failed. Check timestamps before using this chart.');throw e;}
}
window.AurumDelivery = {
  interval: 15 * 60 * 1000,
  async revision(key) {
    const send = revision => window.dispatchEvent(new CustomEvent('aurum:signals',{detail:{key,revision}}));
    try {
      const r = await this.loadRevision(key);
      if (!key.endsWith('-history')) send(r);
      return r;
    } catch (error) {
      if (!key.endsWith('-history')) send(null);
      throw error;
    }
  },
  async loadRevision(key) {
    const ref=await latestPublication();
    const response=await liveGet('live/'+key+'.json',Math.floor(Date.now()/60000),null,ref);
    const r=await response.json();
    if (key.endsWith('-history')) {refs.set(key,ref);} else {
      refs.set(r.recent,ref);refs.set(r.context,ref);
      if (r.meta?.symbol!==(key==='gold'?'XAUUSD':key.toUpperCase())+'.pro') throw Error('Bad symbol');
      const age=Date.now()-Date.parse(r.observed);
      feedWarning(!Number.isFinite(age)||age>1500000?'Stale publication. Check source time.':r.delay||(ref==='main'?'Using cached branch. Verify observation time.':''));
    }
    return r;
  },
  async read(filename) {
    const m=/^([a-z0-9]+-(?:recent|context))-([a-f0-9]{24})\.json$/.exec(filename);
    if (!m) throw Error('Invalid chart name');
    return (await liveGet('live/'+m[1]+'.json',m[2],m[2],refs.get(filename))).json();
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
    if (!market) return fetch(name,options);
    const expected = (await api.revision(market+'-history'))[name];
    if (!expected) return liveGet(name,Math.floor(Date.now()/60000),null,refs.get(market+'-history'));
    const id = 'history/'+market+'/'+name;
    const hit = await cache(id);
    if (hit?.hash === expected && hit.bytes instanceof ArrayBuffer && await sha(hit.bytes) === expected)
      return new Response(hit.bytes,{headers:{'Content-Type':'application/json'}});
    const response = await liveGet(name,expected,expected,refs.get(market+'-history'));
    if (response.ok) {
      const bytes = await response.clone().arrayBuffer();
      if (await sha(bytes) === expected) await cache(id,{hash:expected,bytes});
    }
    return response;
  };
  if (market) {
    const notice = document.createElement('div');
    notice.style.cssText='background:#122634;color:#dfecf4;padding:8px 16px;font:14px system-ui;text-align:center';
    notice.textContent='Research snapshot Â· Reload for new signals or replay data. Live chart checks every 15 minutes.';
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
