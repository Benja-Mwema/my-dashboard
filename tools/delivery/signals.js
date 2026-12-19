'use strict';
// Presentation only. All decisions and event timestamps come from the alert records.
(() => {
  const $ = (tag, value, cls) => {
    const node = document.createElement(tag);
    if (value != null) node.textContent = value;
    if (cls) node.className = cls;
    return node;
  };
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone:'Africa/Kampala', day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit', hourCycle:'h23'
  });
  const stamp = t => time.format(t*1000).replace(',','');
  const precision = ({xagusd:3,audjpy:3,sp500:1,uk100:1,aex25:2,esp35:1,esx50:1,hsi50:1,smi20:1})[document.querySelector('script[data-market]')?.dataset.market];
  const price = n => Number.isFinite(n) && precision ? n.toFixed(precision) : Number.isFinite(n) ? n.toLocaleString('en-US',{maximumFractionDigits:8}) : '—';
  const side = d => d==='WAIT' ? 'Direction pending' : d+' Watch';
  const names = {
    'BREAKOUT':'H1 breakout','DIRECTION CHANGE':'Breakout changed to','EMA CROSS':'EMA10/20 crossover',
    'EARLY QUALIFIED M5':'M5 qualified', 'QUALIFIED M15':'M15 qualified',
    'QUALIFIED M30 RECOVERY':'M30 recovery qualified', 'RETAINED':'M15 breakout held',
    'WEAKENING':'M15 weakening', 'H1 CONFIRMED':'H1 breakout confirmed',
    'H1 OPPOSITE':'H1 opposite breakout', 'R10 QUALIFIED':'R10 qualified',
    'SUSTAINED':'H1 sustained', 'NOT SUSTAINED':'H1 not sustained', 'WATCH':'Watch opened'
  };
  const changed = w => ['BUY','SELL'].includes(w.side) && ['INVALIDATED','DIRECTION_CHANGED'].includes(w.maturity?.status);
  const pathText = s => s+' → '+(s==='SELL'?'BUY':'SELL');
  function label(event,dir) {
    if(event.kind==='H1 OPPOSITE' && ['BUY','SELL'].includes(dir))return 'H1 direction changed: '+pathText(dir);
    if(event.kind==='OPPOSITE')return 'M15 opposite breakout, H1 pending';
    return [names[event.kind] || event.kind, event.actual, event.tier && 'R12 '+event.tier].filter(Boolean).join(' · ');
  }
  const reasons = {
    gbp_pending:'H1 confirmation pending. The EMA10/20 crossover and breakout must agree.',
    rising:'H1 closed above EMA10 and EMA20. Both rose.',
    falling:'H1 closed below EMA10 and EMA20. Both fell.',
    mixed:'H1 close and EMA slopes gave mixed readings.',
    model_pending:'H1 cluster formed. Direction is pending.',
    model_direction:'Direction from the published H1 model.',
    ema_cross_and_box:'EMA crossover and box confirmation recorded.'
  };
  let selected = Number(new URLSearchParams(location.search).get('watch'));
  let previousLatest;
  const panel = $('section',null,'au-signals');
  panel.setAttribute('aria-label','AURUM signal history');
  function render(key, revision) {
    const host = document.querySelector('[data-signal-slot],.ac-workbench');
    if (!host) return;
    if (!panel.isConnected) host.prepend(panel);
    const d = revision?.signals;
    const s = key==='gold' ? 'XAUUSD' : key.toUpperCase();
    const top = $('div',null,'as-head');
    top.append($('strong','Alert history','as-title'));
    const wasOpen = panel.querySelector('details')?.open;
    panel.replaceChildren(top);
    if (!d || d.symbol!==s || revision.meta?.symbol!==s+'.pro' || !Array.isArray(d.watches)) {
      top.append($('span','Signal data unavailable. Check the next publication.','as-alert'));
      return;
    }
    const observed = Date.parse(revision.observed);
    const lag = Date.now()-d.checked*1000;
    const stale = !Number.isFinite(lag) || lag>1500000 || lag< -60000 ||
      !Number.isFinite(observed) || Date.now()-observed>1500000;
    top.append($('span',d.checked ? 'Monitor checked '+stamp(d.checked)+' EAT' : 'Monitor time unavailable','as-muted'));
    if (stale || d.missing.length || revision.delay) {
      panel.append($('div','Historical only · '+[stale && 'Check freshness',...d.missing.map(x=>x+' unavailable'),revision.delay && 'Quote delayed'].filter(Boolean).join(' · '),'as-alert'));
    }
    const ws = d.watches;
    if (!ws.length) {
      panel.append($('p',d.missing.length || stale ? 'Watch history is incomplete.' : 'No Watch recorded for '+s+' in the last 48 hours.','as-muted'));
    } else {
      if (!ws.some(w=>w.at===selected) || selected===previousLatest) selected=ws[0].at;
      previousLatest=ws[0].at;
      const watch = ws.find(w=>w.at===selected);
      if (ws.length>1) {
        const pick = $('select');
        pick.setAttribute('aria-label','Select Watch in EAT');
        for (const w of ws) pick.add(new Option(stamp(w.at)+' · '+side(w.side),w.at));
        pick.value = String(selected);
        pick.onchange = () => {
          selected=Number(pick.value);
          render(key,revision);
          panel.querySelector('select')?.focus();
        };
        top.append(pick);
      }
      const info = $('div',null,'as-info');
      const status = watch.reason==='ema_cross_and_box'?watch.side+' confirmed':
        watch.reason==='gbp_pending'?(watch.events.at(-1)?.actual||'Watch')+' · H1 pending':
        (changed(watch)?'Original ':'')+side(watch.side);
      info.append($('b',status,'as-'+watch.side),$('span',stamp(watch.at)+' EAT'),
        $('span','H1 box  '+price(watch.low)+' – '+price(watch.high)));
      if (watch.ema) info.append($('span','EMA '+watch.ema.join('/'),'as-muted'));
      panel.append(info);
      const age = watch.maturity;
      if (age && Number.isSafeInteger(age.bars) && age.bars>=0) {
        const closed = ['CONFIRMED','DIRECTION_CHANGED','INVALIDATED','RESOLVED'].includes(age.status);
        const text = [closed?'Age at resolution':'Watch age',age.bars+' closed H1 '+(age.bars===1?'bar':'bars'),
                      changed(watch)?'H1 direction changed: '+pathText(watch.side):closed?age.status:age.stage,age.flag,age.partial?'Partial lower-timeframe data':''].filter(Boolean);
        panel.append($('p',text.join(' | '),age.flag==='CAUTION'?'as-alert':'as-muted'));
      }
      const reason = [watch.comparison && 'Historical comparison only.', reasons[watch.reason]].filter(Boolean).join(' ');
      if (reason) panel.append($('p',reason,'as-muted'));
      const line = $('ol',null,'as-path');
      for (const ev of [{kind:'WATCH',price:watch.price,at:watch.at},...watch.events]) {
        const li=$('li');
        const caution=ev.kind!=='H1 OPPOSITE' && /FAILURE|NOT SUSTAINED|WEAKENING|WARNING|OPPOSITE|FADED/.test(ev.kind);
        li.append($('span',stamp(ev.at)+' EAT','as-muted'),$('strong',s==='GBPUSD' && ev.kind==='WATCH'?'H1 box formed':label(ev,watch.side),caution?'as-alert':''),$('span',price(ev.price)));
        if (ev.tier && ev.atr>0) li.append($('span','Spread '+ev.spread+' / '+ev.atr+' pts · '+(100*ev.spread/ev.atr).toFixed(1)+'% of M5 ATR','as-muted'));
        line.append(li);
      }
      panel.append(line,$('p',precision?'Watches from the last 48 hours. H1 results track the breakout. '+s+' is monitored for advisories only.':'Watches from the last 48 hours. H1 results track the breakout. The entry model qualifies separately.','as-muted'));
    }
    if (d.overview?.length) {
      const list=$('details');
      list.open=wasOpen ?? !document.querySelector('.ac-workbench');
      list.append($('summary','Latest alert events across markets · '+d.overview.length));
      const grid=$('div',null,'as-grid');
      for (const [market,dir,at,kind,watch,partial,actual] of d.overview) {
        if (!/^[A-Z0-9]+$/.test(market)) continue;
        const a=$('a');
        a.href=(market==='XAUUSD'?'index':market.toLowerCase())+'.html?watch='+watch;
        a.append($('strong',market+' ↗'),$('span',side(dir),'as-'+dir),
          $('span',label({kind,actual},dir)), $('span',stamp(at)+' EAT'+(partial?' · Partial':''),'as-muted'));
        grid.append(a);
      }
      list.append(grid);
      panel.append(list);
    } else if (s!=='XAUUSD') {
      const a=$('a','View recent alerts across markets →');
      a.href='index.html';
      panel.append(a);
    }
  }
  window.addEventListener('aurum:signals', e => {
    try {render(e.detail.key,e.detail.revision);}
    catch {panel.replaceChildren($('span','Alert history unavailable.','as-alert'));}
  });
})();
