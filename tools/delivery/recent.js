'use strict';
(() => {
const registry=JSON.parse(document.getElementById('registry').textContent);
const route=document.body.dataset.key;
const requested=new URLSearchParams(location.search);
const asset=Object.keys(registry).find(i=>registry[i][0]+'.pro'===requested.get('asset')) || route;
if(location.hash){
 location.replace('history/'+registry[asset][2]+location.search+location.hash);
 return;
}
const D={};
const levelSpecs={
 gold:{symbol:'XAUUSD',name:'Gold',host:'goldLevels',version:'gold-m15-v1',load:()=>import('./gold-monitor.js?v=inline1').then(m=>m.mountGold)},
 xagusd:{symbol:'XAGUSD',name:'Silver',host:'silverLevels',version:'silver-m15-v1',load:()=>import('./silver-monitor.js?v=1').then(m=>m.mountSilver)}
};
const indexKeys=["ws30", "dax40", "nas100", "cac40", "jpn225", "aus200", "sp500", "uk100", "aex25", "esp35", "esx50", "hsi50", "smi20"];
for(const key of indexKeys){
 const symbol=key.toUpperCase();
 if(registry[key]?.[0]!==symbol)continue;
 const host='levels-'+key;
 levelSpecs[key]={symbol,name:symbol,host,version:'index-m15-v1',isIndex:true,
   load:()=>import('./index-monitor.js?v=2').then(m=>(...args)=>m.mountIndex(...args,symbol))};
 const panel=document.createElement('section');
 panel.id=host;panel.hidden=true;panel.className='indexHost';
 panel.setAttribute('aria-label',symbol+' weekly map and M15 replay');
 panel.textContent='Loading '+symbol+' levels…';
 document.getElementById('indexMount').append(panel);
}
const hasLevels=key=>Object.hasOwn(levelSpecs,key);
const summaries={},levelCharts={};

let activeRef='',lastCheck=0,busy=false,failed=false,revisionTime=0;
const api=window.AurumDelivery;
const broker=t=>new Date(t*1000).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'UTC'}).replace(',','');
const eat=t=>Number.isFinite(Date.parse(t))?new Date(Date.parse(t)+10800000).toISOString().slice(11,19):'—';
const age=t=>!Number.isFinite(t)||Date.now()-t>25*60000||t-Date.now()>60000;
// Scope Markets broker time. This calendar describes sessions, never quote freshness.
const scopePlan={"until":"2027-01-01","source":"https://www.scopemarkets.co.ke/documents/holiday-schedules/december-2026.pdf","hours":{"WS30":[[61,1438]],"NAS100":[[61,1438]],"SP500":[[61,1438]],"JPN225":[[61,1438]],"UK100":[[61,1438]],"DAX40":[[61,120],[135,1438]],"AEX25":[[541,1378]],"CAC40":[[541,1378]],"ESP35":[[541,1258]],"ESX50":[[541,1378]],"SMI20":[[541,1378]],"HSI50":[[195,360],[420,630],[675,1259]],"AUS200":[[50,450],[490,1320]],"METALS":[[61,1438]],"FX":[[1,1438]]},"friday":{"UK100":1378,"DAX40":1378},"exceptions":{"2026-12-25":{"FX":0,"WS30":0,"NAS100":0,"SP500":0,"JPN225":0,"UK100":0,"DAX40":0,"AEX25":0,"CAC40":0,"ESP35":0,"ESX50":0,"SMI20":0,"HSI50":0,"AUS200":0,"METALS":0},"2027-01-01":{"FX":0,"WS30":0,"NAS100":0,"SP500":0,"JPN225":0,"UK100":0,"DAX40":0,"AEX25":0,"CAC40":0,"ESP35":0,"ESX50":0,"SMI20":0,"HSI50":0,"AUS200":0,"METALS":0},"2026-12-24":{"WS30":1215,"NAS100":1215,"SP500":1215,"JPN225":1215,"UK100":890,"DAX40":0,"AEX25":900,"CAC40":900,"ESP35":900,"ESX50":0,"SMI20":0,"HSI50":360,"AUS200":330,"METALS":1245},"2026-12-28":{"UK100":0,"AUS200":0},"2026-12-31":{"UK100":890,"DAX40":0,"AEX25":900,"CAC40":900,"ESP35":900,"ESX50":0,"SMI20":0,"AUS200":330}}};
function scopeSession(symbol,now=Date.now()){
 const name=symbol.split('.')[0],p=scopePlan,key=p.hours[name]?name:/^XA[UG]/.test(name)?'METALS':'FX';
 const change=m=>{let d=new Date(Date.UTC(new Date(now).getUTCFullYear(),m,31,1));return d.getTime()-d.getUTCDay()*86400000};
 const delta=now>=change(2)&&now<change(9)?0:60;
 const t=Math.floor(now/60000)+180-delta,zero=t-t%1440;
 const dayLabel=x=>new Date(60000*x).toISOString().slice(0,10);
 const show=x=>{const d=new Date(60000*(x+delta));return d.getUTCDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()]+' '+d.toISOString().slice(11,16)};
 let code='Closed',reason='Outside session',next='',range='',special='';
 for(let i=0;i<=9;i++){
   const base=zero+i*1440,day=dayLabel(base),dow=new Date(base*60000).getUTCDay();
   const cap=p.exceptions[day]?.[key],limit=dow===0||dow===6?0:Math.min(cap??1440,dow===5?p.friday[key]??1440:1440);
   if(!i){
     if(!limit)reason=cap===0?'Holiday':'Weekend';
     else if(cap && t>=base+cap)reason='Early close';
     if(cap!=null)special=cap?'Early close '+show(base+cap):'Holiday';
     range=p.hours[key].filter(([a])=>a<limit).map(([a,b])=>show(base+a).slice(-5)+'\u2013'+show(base+Math.min(b,limit)).slice(-5)).join(', ');
   }
   for(const [a,b] of p.hours[key]){
     const end=base+Math.min(b,limit);
     if(a>=limit||t>=end)continue;
     if(t>=base+a){
       code='Open';reason=cap===end-base?'Early close':'Session ends';next=show(end);
     }else next=show(base+a);
     break;
   }
   if(next)break;
 }
 const closed=code==='Closed',expiry=dayLabel(zero)>p.until;
 return {closed,code,reason,next,range,special,expiry,
   text:closed?reason+' \u00b7 Next session '+next:reason+' '+next};
}
function sessionPanel(){
 const box=$('scopeSession'), sym=registry[k][0], info=scopeSession(sym);
 const summary=box.querySelector('summary');
 summary.style.color=info.closed?'var(--gold)':'var(--ink)';
 summary.textContent=sym+'  |  '+(info.closed?'Market closed':'Scheduled open')+'  \u00b7  '+info.text+' EAT  \u00b7  All sessions';
 const rows=keys.map(i=>{
   const s=registry[i][0],v=scopeSession(s);
   return '<div class="scopeRow"><strong>'+s+'</strong><span>'+(v.closed?'Closed':'Open')+'</span><span>'+v.text+'</span></div>';
 });
 $('scopeRows').innerHTML=rows.join('');
 $('scopeNote').textContent=(info.closed?'Last available prices only. ':'')+
 'Scope Markets schedule in EAT. Quote health is checked separately. '+(info.expiry?'Regular hours only. Check the latest holiday calendar.':'Holiday exceptions verified through 1 Jan 2027.');
}

function gaps(d){
 const items=[...d.m.missing];
 if(!d.valid || !Number.isFinite(d.b) || !d.prices.length)items.push('Market data unavailable');
 if(d.delay && !scopeSession(d.s).closed)items.push('Session or quote delay');
 if(age(Date.parse(d.t)))items.push('Stale observation');
 if(d.m.checked && age(d.m.checked*1000))items.push('Monitor delayed');
 if(!d.m.checked && !items.includes('Monitor'))items.push('Monitor');
 if(d.error)items.push('Chart unavailable');
 return [...new Set(items)].map(t=>t==='Monitor'?'Alert monitor unavailable':t);
}
function warning(msg){
 $('notice').textContent=msg||'';
 $('notice').hidden=!msg;
}
function stamp(){
 if(!activeRef)return;
 const stale=age(revisionTime);
 const status=failed?'Update failed':stale?'Stale':activeRef==='main'?'Unpinned':'Published';
 $('asof').textContent=status+' · '+broker(revisionTime/1000+10800)+' EAT';
 if(failed||stale)warning('Showing the last loaded publication. Check observation times before using these readings.');
 else if(activeRef==='main')warning('Commit lookup unavailable. Check timestamps before using these readings.');
 else warning('');
}
function validate(key,d){
 if(!d || d.s!==registry[key][0] || d.m?.symbol!==d.s || !['H1','M30'].includes(d.tf))throw Error('Market identity mismatch');
 if(!Array.isArray(d.prices)||!d.prices.every(Number.isFinite)|| !Array.isArray(d.tail) ||
    !Array.isArray(d.m.watches)|| !Array.isArray(d.m.missing)) throw Error('Invalid summary');
 if(d.valid && (d.tail.at(-1)?.close!==d.prices.at(-1) ||
     !new RegExp('^'+key+'-recent-[a-f0-9]{24}\\.json$').test(d.recent) ||
     !/^[a-f0-9]{64}$/.test(d.recentHash)))throw Error('Revision mismatch');
 if(/[<>&"']/.test(JSON.stringify(d).replaceAll('"','')) || JSON.stringify(d).includes('\\"')) throw Error('Unexpected fields');
 for(const w of d.m.watches){
  if(!['WAIT','BUY','SELL'].includes(w.side)|| ![w.at,w.low,w.high].every(Number.isFinite) ||
    !Array.isArray(w.events)|| !w.events.every(e=>Number.isFinite(e.at)&&typeof e.kind==='string'))throw Error('Invalid event');
 }
 const old=D[key];
 const same=old && old.recentHash===d.recentHash && JSON.stringify(old.seed)===JSON.stringify(d.seed);
 d.name=registry[key][1].replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 d.rows=same?old.rows:null;
 return d;
}
function setUrl(){
 const u=new URL(registry[k][2],location.href);
 if(hasLevels(k)&&levelMode==='h1')u.searchParams.set('view','h1');
 if((!hasLevels(k)||levelMode==='h1')&&watch()&&sel>0)u.searchParams.set('watch',watch().at);
 history.replaceState(null,'',u);
 document.title=D[k].s+' · AURUM';
 $('revision').previousElementSibling.textContent='15-minute updates · EAT unless marked broker';
 document.querySelector('.full-link').href='history/'+registry[k][2];
}
async function loadChart(key){
 const d=D[key];
 if(!d||d.rows||d.loading||!d.valid||d.error||!d.count)return;
 d.loading=true;
 const pin=activeRef;
 try{
  const m={symbol:d.s+'.pro',timeframe:d.tf};
  refs.set(d.recent,pin);
  const {candles}=await api.update(key,{...d,meta:m},'recent');
  if(!candles.length || candles.at(-1).time!==d.tail.at(-1).time || candles.at(-1).close!==d.tail.at(-1).close)throw Error('Candle mismatch');
  let smooth=d.seed;
  d.rows=candles.map(bar=>{
   if(smooth)smooth=smooth.map((v,i)=>v+2/([10,20,50][i]+1)*(bar.close-v));
   return [bar.time,bar.open,bar.high,bar.low,bar.close,...(smooth||[])];
  });
 }catch{d.error=true}
 finally{
  d.loading=false;
  if(D[key]===d && key===k && tab==='Monitor')render();
 }
}
async function refresh(force=false,closing=false){
 if(busy||document.hidden||!closing&&!force&&Date.now()-lastCheck<api.interval-1000)return;
 busy=true; lastCheck=Date.now(); $('refresh').disabled=true;
 try{
  const pin=await latestPublication();
  if(!force && activeRef===pin && pin!=='main' && !failed && !D[k]?.error){
   stamp(); navigate(tab); return;
  }
  const resp=await liveGet('live/gold.json',Math.floor(Date.now()/60000),null,pin);
  const envelope=await resp.json(), data=envelope.monitor;
  if(data?.version!==1 || keys.length!==15 || !keys.every(key=>data.markets?.[key]) || !nativeKeys.every(key=>registry[key]))throw Error('Missing publication');
  const next=Object.fromEntries(keys.map(key=>[key,validate(key,data.markets[key])]));
  const latest=Math.max(...Object.values(next).map(d=>Date.parse(d.t)).filter(Number.isFinite));
  if(!Number.isFinite(latest)||latest<revisionTime)throw Error('Older publication');
  const previous=activeRef?(sel>0?watch()?.at:null):Number(requested.get('watch'));
  marketRecords=new Map();summaries.goldAccuracy=envelope.goldAccuracy;summaries.goldClose=envelope.goldClose;summaries.goldH4=envelope.goldH4;summaries.nasT15=envelope.nas100T15;summaries.indexT15=envelope.indexT15;summaries.gold=envelope.goldLevels;summaries.xagusd=envelope.silverLevels;for(const id of indexKeys)summaries[id]=envelope.indexLevels?.[id]; Object.assign(D,next);activeRef=pin;failed=false;revisionTime=latest;
  feedWarning('');
  sel=Math.max(0,D[k].m.watches.findIndex(w=>w.at===previous));
  log=collect();
  $('revision').textContent=pin==='main'?'':'Source '+pin.slice(0,7)+' ↗';
  $('revision').href='https://github.com/Benja-Mwema/my-dashboard/commit/'+pin;
  stamp();navigate(tab);setUrl();
 }catch(err){
  failed=true;
  if(activeRef){stamp();navigate(tab)}
  else{
   $('asof').textContent='Publication unavailable';
   warning('Unable to verify market data. Retry or open Research & replay below.');
   $('refresh').style.display='inline-block';
  }
 }finally{busy=false;$('refresh').disabled=false}
}
const $=id=>document.getElementById(id),keys=Object.keys(registry),live='./',col=['#efc479','#84b8ff','#b69bef'],ink=['#48d5ab','#fb7e82'];
let k=asset,filter='All',tab='Monitor',sel=0,N=48,tog=[true,true,true,true],idx=null,listpick='all';
const paths=['M3 4v16M9 10v8M15 2v17M21 8v14M1 9h4v6H1zM7 12h4v4H7zM13 5h4v8h-4zM19 13h4v5h-4z','M7 5h14M7 12h14M7 19h14M2 5h1M2 12h1M2 19h1','M1 12h5l3-9 5 18 3-9h6'];
const icon=i=>`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[i]}"/></svg>`;
const dig=s=>s==='XAGUSD'||s.endsWith('JPY')?3:['XAUUSD','XAUEUR','AEX25'].includes(s)?2:/\d/.test(s)?1:5;
const fmt=(n,s=D[k].s)=>Number.isFinite(n)?n.toLocaleString('en-US',{minimumFractionDigits:dig(s),maximumFractionDigits:dig(s)}):'—';
const dt=(n,h=3)=>new Date((n+h*3600)*1000).toISOString(),clock=n=>dt(n).slice(11,16),date=n=>broker(n+10800).slice(0,6),full=n=>date(n)+' · '+clock(n);
const watch=()=>D[k].m.watches[sel],last=d=>d.prices.at(-1),change=d=>100*(d.b/last(d)-1),pct=d=>!Number.isFinite(d.b)||!last(d)?'—':(change(d)>0?'+':'')+change(d).toFixed(2)+'%',shade=d=>change(d)>=0?'up':'down',number=(v,x)=>`<div class="statline"><span>${v}</span><b>${x}</b></div>`;
const gbpStatus=w=>{
 if(w?.reason==='ema_cross_and_box')return w.side+' confirmed';
 if(w?.reason!=='gbp_pending')return '';
 const last=w.events.at(-1);
 return last?.actual?last.actual+' · H1 pending':'Watch · H1 pending';
};
const tag=w=>w?`<span class="tag ${w.side}">${gbpStatus(w)||(w.side==='WAIT'?'Direction pending':(changed(w)?'Original ':'')+w.side+' Watch')}</span>`:'<span class="tag neutral">No Watch</span>';
const labels={'WATCH':'Watch opened','EARLY QUALIFIED M5':'M5 qualified','QUALIFIED M15':'M15 qualified','R10 QUALIFIED':'R10 qualified','H1 CONFIRMED':'H1 breakout confirmed','SUSTAINED':'H1 sustained','NOT SUSTAINED':'H1 not sustained','WEAKENING':'M15 weakening','SECOND FAILURE':'Second failed push','RETAINED':'M15 breakout held'};
const opposite=s=>s==='SELL'?'BUY':s==='BUY'?'SELL':'';
const changed=w=>opposite(w?.side) && ['DIRECTION_CHANGED','INVALIDATED'].includes(w?.maturity?.status);
const pathText=s=>s+' → '+opposite(s);
const title=(e,w)=>{
 if(w?.reason==='ema_cross_and_box'||w?.reason==='gbp_pending'){
  if(e.kind==='WATCH')return 'H1 box formed';
  if(e.kind==='EMA CROSS')return 'EMA10/20 crossover · '+e.actual;
  if(e.kind==='BREAKOUT')return e.actual+' breakout';
  if(e.kind==='DIRECTION CHANGE')return 'Breakout changed to '+e.actual;
  if(e.kind==='H1 CONFIRMED')return 'H1 confirmed · '+w.side;
 }
 if(e.kind==='H1 OPPOSITE' && opposite(w?.side))return 'H1 direction changed: '+pathText(w.side);
 if(e.kind==='OPPOSITE')return 'M15 opposite breakout, H1 pending';
 if(['SUSTAINED','NOT SUSTAINED'].includes(e.kind) && ['BUY','SELL'].includes(e.actual))return e.actual+' '+e.kind.toLowerCase();
 return labels[e.kind]||e.kind;
};
const cls=e=>['BREAKOUT','DIRECTION CHANGE','EMA CROSS','H1 OPPOSITE'].includes(e.kind)?'gold':/FAILURE|WEAKENING|NOT SUSTAINED|OPPOSITE/.test(e.kind)?'down':e.kind==='WATCH'||e.tier?'gold':'up';
const reason={gbp_pending:'H1 confirmation pending. EMA10 must cross EMA20 and the H1 close must be beyond the matching boundary.',ema_cross_and_box:'H1 crossover and breakout confirmed. M30 E1 evaluates entry separately.',rising:'H1 closed above EMA10 and EMA20. Both averages rose.',falling:'H1 closed below EMA10 and EMA20. Both averages fell.',model_pending:'An H1 cluster formed. Direction is still pending.',model_direction:'The H1 model assigned the Watch direction.',mixed:'The H1 close and EMA slopes gave mixed readings.'};
const events=w=>[{at:w.at,kind:'WATCH',price:w.price},...w.events];
let log=[];
const collect=()=>keys.flatMap(key=>D[key].m.watches.flatMap((w,j)=>events(w).map(e=>({key,j,w,e})))).sort((a,b)=>b.e.at-a.e.at);
const options=(all,key)=>all.map(i=>`<option value="${i}" ${i===key?'selected':''}>${D[i].s} · ${scopeSession(registry[i][0]).closed?'Closed':D[i].tf}</option>`).join('');
function navigate(name){
 if(name!=='Monitor')pauseLevels();
 tab=name;$('monitor').hidden=tab!=='Monitor';$('other').hidden=tab==='Monitor';
 $('tabs').innerHTML=['Monitor','Alert log','Data health'].map((s,i)=>`<button data-tab="${s}" class="${s===tab?'on':''}">${icon(i)}${s}</button>`).join('');
 if(tab==='Monitor')render();else table();
}
function go(key,j=0,fromWatch=false){if(hasLevels(key))levelMode=fromWatch?'h1':'levels';if(!hasWatch(key))watchesOnly=false;k=key;sel=j;idx=null;filter='All';$('find').value='';navigate('Monitor');setUrl();window.scrollTo(0,0);$('symbols').querySelector('.on')?.scrollIntoView({block:'nearest'});window.scrollTo(0,0)}
function spark(d){
 const p=d.prices,lo=Math.min(...p),hi=Math.max(...p),t=p.map((a,i)=>i*3.5+','+(27-23*(a-lo)/(hi-lo||1))).join(' '),color=ink[change(d)>=0?0:1];
 return `<svg viewBox="0 0 67 31" aria-hidden="true"><polygon points="0,31 ${t} 66.5,31" fill="${color}" opacity=".075"/><polyline points="${t}" fill="none" stroke="${color}" stroke-width="1.55" stroke-linejoin="round"/></svg>`
}
function ageView(w) {
 const a=w?.maturity;
 if(!a || !Number.isSafeInteger(a.bars) || a.bars<0 ||
    !['FRESH','DEVELOPING','AGING','EXTENDED'].includes(a.stage) ||
    !['PENDING','OPEN','CONFIRMED','DIRECTION_CHANGED','INVALIDATED','RESOLVED'].includes(a.status))return null;
 const closed=['CONFIRMED','DIRECTION_CHANGED','INVALIDATED','RESOLVED'].includes(a.status);
 const flag=!closed && ['CAUTION','RECOVERED'].includes(a.flag)?a.flag:'';
 const badge=changed(w)?pathText(w.side):closed?a.status:flag||a.stage;
 const color=badge==='CAUTION'||badge==='AGING'?'gold':changed(w)?'gold':
  ['RECOVERED','CONFIRMED'].includes(badge)?'up':'muted';
 const label=a.bars+' closed H1 '+(a.bars===1?'bar':'bars');
 let detail=changed(w)?'H1 direction changed':closed?'Age at resolution':a.status==='PENDING'?'Direction pending':'Watch age';
 const reason=flag==='CAUTION'?'Two H1 closes and shorter candles showed weakness. Review only.':
 flag==='RECOVERED'?'H1 returned to the midpoint or better. Caution cleared.':'';
 return {badge,color,html:'<div class="between wrap"><small>'+detail+' &middot; '+label+'</small><b class="'+color+'">'+badge+'</b></div>'+
 (reason?'<div class="next">'+a.stage+' &middot; '+reason+'</div>':'')+
 (a.partial?'<div class="next">Partial lower-timeframe data. No new caution evaluated.</div>':'')};
}
const hasWatch=i=>D[i].m.watches.length>0;
let watchesOnly=false;
function mobileMarkets(){
 const watched=keys.filter(hasWatch), shown=watchesOnly?watched:keys;
 const picker=$('mob'), note=$('mobNote'), selected=shown.includes(k);
 $('mobAll').setAttribute('aria-pressed',String(!watchesOnly));
 $('mobWatches').setAttribute('aria-pressed',String(watchesOnly));
 $('mobTotal').textContent=keys.length;
 $('mobCount').textContent=watched.length;
 $('mobileMarkets').classList.toggle('no-selection',!selected);
 picker.hidden=!shown.length;
 picker.disabled=!shown.length;
 picker.innerHTML=options(shown,k);
 if(showingLevels()&&selected)picker.selectedOptions[0].textContent=levelSpecs[k].symbol+(scopeSession(registry[k][0]).closed?' (closed)':'')+' · M15';
 // A refresh can age out the selected Watch. Never silently switch its chart.
 if(!selected && shown.length){
  const prompt=new Option('Choose instrument','',true,true);
  prompt.disabled=true;
  picker.prepend(prompt);
 }
 note.hidden=selected;
 note.textContent=selected?'':shown.length?'The selected instrument no longer has a Watch in the last 48 hours. Choose another instrument or tap All.':'No Watches recorded in the last 48 hours. Tap All to see every instrument.';
}
function setMobileFilter(only){
 watchesOnly=only;
 const first=keys.find(hasWatch);
 if(only && first && !hasWatch(k))go(first);
 else mobileMarkets();
}
function marketList(){
 const found=keys.filter(i=>(filter==='All'||filter==='Watches'&&hasWatch(i)||filter==='Gaps'&&gaps(D[i]).length)&&D[i].s.includes($('find').value.trim().toUpperCase()));
 $('filter').innerHTML=['All','Watches','Gaps'].map(t=>`<button class="${filter===t?'on':''}" data-filter="${t}">${t}</button>`).join('');
 $('n').textContent=found.length+' / '+keys.length;
 $('symbols').innerHTML=found.map(i=>{
 let d=D[i],w=d.m.watches[0],sub=gaps(d).length?'Check feed':w?w.side==='WAIT'?'Pending':w.side+' Watch':d.tf;
 const age=ageView(w);
 if(!gaps(d).length && gbpStatus(w))sub=gbpStatus(w);
 if(age && !gaps(d).length)sub=changed(w)?age.badge:(w.side==='WAIT'?'':w.side+' ')+age.badge;
 if(scopeSession(registry[i][0]).closed)sub='Market closed';
 if(i===k&&showingLevels()&&Number.isFinite(Date.parse(d.t)))sub+='<small class="goldBidTime">Bid '+eat(d.t).slice(0,5)+' EAT</small>';
 return `<button data-market="${i}" class="instrument ${i===k?'on':''}"><div><b>${d.s}</b><span class="${gaps(d).length?'gold':age?age.color:w?w.side:'muted'}">${sub}</span></div>${spark(d)}<div><b>${fmt(d.b,d.s)}</b><span class="${shade(d)}">${pct(d)}</span></div></button>`
 }).join('')||'<p class="empty">No matches. Try another symbol or filter.</p>';
}
const nativeKeys=['xagusd','sp500','uk100','aex25','esp35','esx50','hsi50','smi20'];
function nativePanel(d){
 const market=k==='xagusd'?'Silver':d.s;
 const z=d.structure;
 const ok=d.valid&&Number.isFinite(z?.priorATR)&&z.priorATR>0&&Number.isFinite(z.width)&&z.ema?.length===3&&z.ema.every(Number.isFinite);
 const head='<div class="between"><h2>'+market+' structure</h2><span class="tag neutral">Latest closed H1</span></div>';
 if(!ok)return head+'<p class="next">Structure unavailable. Check Data health.</p>';
 const pctWidth=100*z.width/z.priorATR;
 return head+'<div class="micro">EMA 10 / 20 / 50</div><b>'+z.ema.map(v=>fmt(v)).join(' · ')+'</b>'+
  number('Width / prior ATR',pctWidth.toFixed(1)+'%')+
  number('Width / 25% limit',z.width.toFixed(4)+' / '+(z.priorATR*.25).toFixed(4))+
  '<p class="next">'+(gaps(d).length?'Check feed health before using these readings.':pctWidth<=25?'Within the cluster width limit. Check the Watch record for direction.':'Above the cluster width limit.')+' Only recorded alerts appear in the timeline.</p>'+
  '<div style="margin-top:12px"><a href="history/'+k+'.html">Explore '+market+' history ↗</a></div>';
}
function protectionCard(d){
 if(k!=='nas100'||d.s!=='NAS100')return;
 const p=d.m.protection;
 const box=document.createElement('div');
 box.id='nasProtection';
 box.className='pad';
 box.setAttribute('role','status');
 const line=(tag,txt,cls='')=>{
   const el=document.createElement(tag);el.className=cls;el.textContent=txt;box.append(el);
 };
 line('h2','NAS100 protection · M5 / M30 EMA20');
 if(!p||!Number.isFinite(p.checked)||!Array.isArray(p.alerts)){
   line('div','Advisory feed unavailable','muted');
 }else{
   const late=failed||age(p.checked*1000);
   const status=late?'Delayed':p.state==='closed'?'Market closed':p.state==='ready'?'Monitoring':p.state==='paused'?'Paused':'Check feed';
   line('div',status+' · '+full(p.checked)+' EAT','muted');
   if(!p.alerts.length&&p.state==='ready'&&!late)line('div','No warnings recorded in the last 48 hours.');
   for(const e of p.alerts){
     if(![1,2].includes(e.stage)||!['BUY','SELL'].includes(e.side)||![e.start,e.at,e.price,e.ema,e.watch].every(Number.isFinite)||!Array.isArray(e.levels)||!e.levels.every(Number.isFinite))continue;
     const old=Date.now()>=(e.start+3600)*1000||late||p.state!=='ready';
     line('div',(old?'Recorded · ':'')+e.side+' · '+(e.stage===2?'Strong protection warning':'Protection warning')+' · '+full(e.at)+' EAT',old?'muted':'alert');
     line('div','Watch '+full(e.watch)+' · Breakout '+full(e.start)+' EAT');
     line('div','Crossed levels '+e.levels.map(x=>fmt(x)).join(' / '));
     line('div',(e.stage===2?'Two consecutive M5 closes':'One M5 close')+' lost all levels and closed '+(e.side==='BUY'?'below':'above')+' the M30 EMA20.');
     line('div','M5 '+fmt(e.price)+' · EMA20 '+e.ema.toFixed(4)+' · H1 check '+full(e.start+3600)+' EAT','muted');
   }
   if(p.alerts.length)line('div','Advisory only. Breakout status and direction remain unchanged.');
 }
 if(showingLevels())$('indexMount').prepend(box);else $('hero').append(box);
}
// Price histories stay attached to their own instrument during H1 and market switches.
let levelMode=requested.get('view')==='h1'||requested.has('watch')?'h1':'levels';
let requestId=0,activeLevelKey=null;
const showingLevels=()=>tab==='Monitor'&&hasLevels(k)&&levelMode==='levels';
const levelButtons=()=>document.querySelectorAll('#goldTools button');
function pauseLevels(){
 ++requestId;
 if(activeLevelKey)levelCharts[activeLevelKey]?.pause();
 activeLevelKey=null;
}
async function showLevels(key){
 const spec=levelSpecs[key],host=$(spec.host),request=++requestId,ref=activeRef;
 const current=()=>request===requestId&&key===k&&showingLevels();
 activeLevelKey=key;
 try{
  if(!levelCharts[key]){
   const mount=await spec.load();
   if(!current())return;
   levelCharts[key]=mount(host,()=>selectLevelView('h1'),()=>refresh(true));
  }
  const chart=levelCharts[key];
  await chart.update(ref,summaries[key],failed||!!summaries[key]?.held);
  if(current())levelButtons().forEach(b=>b.disabled=!chart.ready());
 }catch(err){
  if(!current())return;
  if(!levelCharts[key])host.textContent='The level chart could not load. Retry the update or use the H1 monitor.';
  console.error(spec.name+' view unavailable',err);
 }
}
function applyLevelLayout(){
 const yes=hasLevels(k),spec=levelSpecs[k],open=showingLevels(),desk=$('goldViews').parentElement;
 if(activeLevelKey&&(!open||activeLevelKey!==k))pauseLevels();
 desk.classList.toggle('goldSelected',yes);
 desk.classList.toggle('silverSelected',k==='xagusd');
 desk.classList.toggle('levelsOpen',open);
 $('nasProtection')?.remove();
 desk.classList.toggle('indexSelected',!!spec?.isIndex);
 $('indexMount').hidden=!(open&&spec?.isIndex);
 for(const node of $('indexMount').querySelectorAll('.indexHost'))node.hidden=!open||node.id!==spec?.host;
 if(open&&k==='nas100')protectionCard(D[k]);
 $('goldViews').hidden=!yes;
 $('goldTools').hidden=!open;
 $('goldLevels').hidden=!(open&&k==='gold');
 $('silverLevels').hidden=!(open&&k==='xagusd');
 $('goldModel').hidden=!yes||open;
 $('marketChart').hidden=open;
 $('marketDetail').hidden=open;
 if(yes){
  $('goldM15').textContent=spec.name+' levels · M15';
  $('goldM15').setAttribute('aria-controls',spec.host);
  $('goldM15').parentElement.setAttribute('aria-label',spec.name+' view');
  $('goldTools').setAttribute('aria-label',spec.name+' tools');
  $('goldM15').setAttribute('aria-pressed',String(open));
  $('goldH1').setAttribute('aria-pressed',String(!open));
  $('goldModel').textContent=spec.isIndex?spec.symbol+' · H1 Watch and advisory':k==='gold'?'XAUUSD · H1-P1 v2.0':'XAGUSD · H1 Watch and advisory';
 }
 if(open){
  levelButtons().forEach(b=>b.disabled=!levelCharts[k]?.ready());
  showLevels(k);
 }
}
function selectLevelView(view){
 if(!hasLevels(k)||!D[k]||!['levels','h1'].includes(view))return;
 levelMode=view;idx=null;render();setUrl();
 if(view==='levels')levelCharts[k]?.redraw();
 if($('goldViews').getBoundingClientRect().top<0)$('goldViews').scrollIntoView({block:'start'});
}
$('goldViews').addEventListener('click',ev=>{
 const b=ev.target.closest('button');
 if(b?.dataset.goldView)selectLevelView(b.dataset.goldView);
 if(b?.dataset.goldAction&&showingLevels())levelCharts[k]?.action(b.dataset.goldAction);
});
function levelCard(d){
 if(!hasLevels(k)||d.s!==levelSpecs[k].symbol)return;
 const a=summaries[k],box=document.createElement('section');
 box.id=levelSpecs[k].isIndex?'indexSummary':k==='gold'?'goldSummary':'silverSummary';box.className='pad';box.style.cssText='border-top:1px solid var(--edge);background:#161f29;line-height:1.65';
 const row=document.createElement('div');row.className='between wrap';box.append(row);
 const h=document.createElement('h2');h.textContent=levelSpecs[k].name+' levels · M15';row.append(h);
 const link=document.createElement('button');link.className='outline';link.onclick=()=>selectLevelView('levels');link.textContent='Show levels & replay';row.append(link);
 function line(s,cl='muted'){let p=document.createElement('div');p.className=cl;p.textContent=s;box.append(p)}
 const side=s=>s===1?'BUY':s===-1?'SELL':'Mixed';
 if(!a||a.symbol!==levelSpecs[k].symbol+'.pro'||a.version!==levelSpecs[k].version||!Number.isFinite(a.at)||!Array.isArray(a.pending)||!Array.isArray(a.ema))line('M15 data unavailable. Open the map to check its timestamp.','gold');
 else{
 const old=age(a.at*1000)||a.held||failed||!d.valid||d.delay;
 const stamp=full(a.at)+' EAT';
 const q=a.new;
 if(old)line('Delayed · last M15 close '+stamp,'gold');
 else if(q)line(side(q.side)+' · '+[...new Set(q.refs.map(x=>x.kind))].join(' + ')+' · '+(q.delay?'later EMA alignment':'second close')+' · '+stamp,q.side>0?'up':'down');
 else if(a.pending.length)line('Waiting for EMA alignment · '+a.pending.map(e=>side(e.side)+' '+fmt(e.ref)).join(' / ')+' · '+stamp,'gold');
 else line('No new M15 signal · '+stamp);
 if(q&&!old)line('Levels '+q.refs.map(r=>fmt(r.ref)).join(' / ')+' · Next '+(q.next.map(n=>fmt(n)).join(' / ')||'outside map'));
 line('Close '+fmt(a.close)+'  ·  EMA 10/20/50   '+a.ema.map(n=>fmt(n)).join(' / ')+'  ·  '+side(a.order));
 line('P '+fmt(a.piv.P)+'  ·  R1 '+fmt(a.piv.R1)+'  ·  S1 '+fmt(a.piv.S1)+'  ·  '+a.count+' weekly signals  ·  H1 model separate');
 }
 $('hero').append(box);
}
// Fetch only the selected instrument, pinned to the same publication as its M15 summary.
let marketRecords=new Map();
function selectedRecord(){
 return k==='gold'?{forecast:summaries.goldClose,accuracy:summaries.goldAccuracy,replay:goldReplay2026}:marketRecords.get(k);
}
function loadRecord(){
 const id=k,ref=activeRef,cache=marketRecords;
 if(!hasLevels(id)||id==='gold'||!ref||cache.has(id))return;
 cache.set(id,{loading:true});
 (async()=>{
  try{
   const doc=await (await liveGet('live/'+id+'.json',Math.floor(Date.now()/60000),null,ref)).json();
   const item=doc.closeRecord,symbol=registry[id][0];
   if(doc.meta?.symbol!==symbol+'.pro'||item?.symbol!==symbol||item.v!==1||item.accuracy?.v!==1||!item.replay?.H1||!item.replay?.H4)throw Error('Unverified market record');
   if(item.forecast&&(item.forecast.at!==summaries[id]?.at||item.forecast.close!==summaries[id]?.close||summaries[id]?.symbol!==doc.meta.symbol))throw Error('M15 mismatch');
   cache.set(id,item);
  }catch{cache.set(id,{unavailable:true})}
  if(cache===marketRecords&&ref===activeRef&&id===k&&tab==='Monitor'){
   goldClosePanel();goldAccuracyPanel();
  }
 })();
}
function goldClosePanel(){
 const host=$('goldClose');
 if(!host)return;
 host.hidden=!hasLevels(k);
 if(host.hidden)return;
 const record=selectedRecord(),symbol=registry[k][0],titleName=levelSpecs[k].name,d=record?.forecast,now=Date.now()/1000;
 const note=message=>{
   host.innerHTML='<div class="gc-head"><h2>'+titleName+' · H1 &amp; H4 close forecast</h2><span class="gc-note"></span></div>';
   host.querySelector('.gc-note').textContent=message;
 };
 try{
   if(record?.loading)return note('Checking the current publication…');
   if(record?.unavailable)return note('Forecast unavailable for this publication');
   if(scopeSession(symbol).closed)return note('Market closed · Waiting for the next M15 close');
   const known=d?.v===1&&d.at===summaries[k]?.at&&d.close===summaries[k]?.close
       &&[7200,10800].includes(d.offset)&&Number.isInteger(d.at)&&d.at%900===0&&Number.isFinite(d.close);
   if(!known)return note('Waiting for verified M15 prices');
   const ageSec=now-d.at,at=broker(d.at+d.offset);
   if(ageSec< -60||ageSec>=1500)return note('Last checkpoint '+at+' broker · Forecast expired');
   const old=ageSec>=900||failed;
   const time=u=>new Date((u+d.offset)*1000).toISOString().slice(11,16);
   const price=v=>fmt(v,symbol);
   const pct=v=>v.toFixed(1)+'%';
   const card=(name,len)=>{
     const a=d[name];
     if(!a||![a.open,a.end,a.up,a.mid,a.low,a.high].every(Number.isFinite)||
        a.open<=0||a.up<0||a.up>100||a.low>a.mid||a.mid>a.high||a.end<=d.at||a.end>d.at+len||
        (a.end+d.offset)%len!==0)throw Error('Bad forecast');
     const title='<b>'+name+'</b> <span>'+time(a.end-len)+'–'+time(a.end)+'</span>';
     if(now>=a.end)return '<div class="gc-card"><div class="gc-top">'+title+'</div><div class="gc-note">Candle ended · Waiting for the next update</div></div>';
     const conf=Math.max(a.up,100-a.up),up=a.up>=50;
     const word=conf<60?'Wait':(conf<75?'Lean ':'Stronger ')+(up?'above':'below');
     const cls=conf<60?'gold':(up?'up':'down');
     const next=!old&&a.end>d.at+900&&Number.isFinite(a.below)&&Number.isFinite(a.above)&&a.above>a.below?
       'Next 75% levels at '+time(d.at+900)+' · Below '+price(a.below)+' or above '+price(a.above):
       old?'Waiting for fresh M15 prices':a.end===d.at+900?'Next M15 close completes '+name:'No level for the next quarter';
     return '<div class="gc-card"><div class="gc-top">'+title+'<strong class="'+cls+'">'+word+'</strong></div>'+
       '<div class="gc-prob"><span class="up">Above '+pct(a.up)+'</span><span class="down">Below '+pct(100-a.up)+'</span></div>'+
       '<div class="gc-line"><i style="width:'+a.up+'%"></i></div>'+
       '<div class="gc-stats"><span>Open <b>'+price(a.open)+'</b></span><span>Median close <b>'+price(a.mid)+'</b></span></div>'+
       '<div class="gc-range">80% range <b>'+price(a.low)+' – '+price(a.high)+'</b></div>'+
       '<div class="gc-next">'+next+'</div></div>';
   };
   const expanded=host.querySelector('details')?.open;
   host.innerHTML='<div class="gc-head"><h2>'+titleName+' · H1 &amp; H4 close forecast</h2>'+
    '<div class="gc-stamp">'+(old?'<strong class="gold">Previous checkpoint · Updating</strong> · ':'')+
     'M15 closed '+at+' broker · <b>'+price(d.close)+'</b></div></div>'+
    '<div class="gc-grid">'+card('H1',3600)+card('H4',14400)+'</div>'+
    '<details class="gc-info"'+(expanded?' open':'')+'><summary>How to read the forecast and next 75% levels</summary>'+
    '<p>Above and below refer to each candle’s own open. Price can reverse from here and still close on that side. This panel always follows the latest publication, even when the chart is in replay.</p>'+
    '<p>Wait means below 60% confidence. Lean starts at 60% and Stronger at 75%. The next M15 levels estimate where a close could reach 75% if volatility stays unchanged. All times here use the broker clock.</p>'+
    '<p>The model uses same-time price changes from '+(k==='aex25'?'Nov 2022':'2022')+'–2025 scaled by 32 completed M15 ranges. The range spans the estimated 10th to 90th percentile of closing prices. Times use nominal candle boundaries. The final quote may come earlier on a shortened session. Entry alerts remain independent.</p></details>';
 }catch{note('Forecast unavailable · Check the next publication')}
}

// The two data sources never share a denominator. Fixed historical check of the v1 model.
const goldReplay2026={"H1":{"cells":[[3081,6128,0],[1633,2968,0],[1683,2599,0],[1724,2452,0],[4031,4554,0],[4004,4470,0]],"bars":5857,"pending":0,"check":0,"flat":8,"tie":1,"late":0},"H4":{"cells":[[1885,3704,0],[1500,2634,0],[1946,2942,0],[1982,2838,0],[5058,5591,0],[4928,5443,0]],"bars":1527,"pending":0,"check":0,"flat":0,"tie":0,"late":0}};
let accuracyHistory=false;
function goldAccuracyPanel(){
 const box=$('goldAccuracy');
 if(!box)return;
 box.hidden=!hasLevels(k);
 if(box.hidden)return;
 const rec=selectedRecord(),live=rec?.accuracy,hist=accuracyHistory,data=hist?rec?.replay:live;
 if(!data){
   box.textContent=rec?.unavailable?'Close forecast accuracy unavailable for this publication':'Loading close forecast accuracy…';
   box.dataset.stamp='';box.dataset.market=k;return;
 }
 box.dataset.market=k;
 const num=x=>Number.isSafeInteger(x)&&x>=0?x.toLocaleString('en-US'):'—';
 const date=t=>broker(t).slice(0,6)+' '+new Date(t*1000).getUTCFullYear()+' '+broker(t).slice(-5);
 const valid=live?.v===1&&live.n>0&&Number.isFinite(live.last)&&Number.isFinite(live.first);
 const latest=valid?date(live.last):'';
 const choice=box.querySelector('details')?.open;
 const scroll=box.querySelector('.ga-log')?.scrollTop||0;
 const mode=hist?'replay':'live';
 const stamp=k+'/'+activeRef+'/'+mode+'/'+String(failed)+'/'+String(live?.last);
 if(box.dataset.stamp===stamp&&activeRef!=='main')return;
 const banner=hist?'Historical replay only · 02 Jan – 29 Dec 2026':
    valid?(live.n===1?'1 M15 checkpoint · '+latest:num(live.n)+' M15 checkpoints · '+date(live.first)+' – '+latest)+' broker':'Awaiting the first published M15 forecast';
 const header='<div class="ga-head"><h2>'+registry[k][0]+' · Close forecast accuracy</h2><div class="ga-switch" role="group" aria-label="Accuracy source">'+
   '<button type="button" data-ga="live" aria-pressed="'+!hist+'">Live record</button>'+
   '<button type="button" data-ga="replay" aria-pressed="'+hist+'">2026 replay</button></div></div>'+
   '<div class="ga-meta'+(hist?' gold':'')+'">'+banner+(failed&&!hist?' · Update delayed':'')+'</div>';
 const cell=([good,n,pending])=>{
   if(![good,n,pending].every(x=>Number.isSafeInteger(x)&&x>=0)||good>n)throw Error('Bad counts');
   return '<td><b>'+(n?(good*100/n).toFixed(1)+'%':'—')+'</b>'+
     (n?'<small>'+num(good)+' / '+num(n)+'</small>':'')+
     (pending?'<small class="gold">'+num(pending)+' pending</small>':'')+'</td>';
 };
 const labels=[['Wait','50–<60%'],['Lean','60–<75%'],['Stronger','75–100%']];
 const panel=tf=>{
   const d=data[tf], c=d.cells;
   if(c.length!==6)throw Error('Missing bands');
   const sums=[0,1].map(s=>[0,1,2].map(i=>c[s][i]+c[s+2][i]+c[s+4][i]));
   const total=sums[0][1]+sums[1][1];
   const other=[['flat','flat'],['tie','50/50'],['late','late'],['check','unverified']].filter(([id])=>d[id]).map(([id,name])=>num(d[id])+' '+name);
   const notes=[num(total)+' scored',num(d.bars)+' distinct '+(d.bars===1?'candle':'candles'),...(!hist?[num(d.pending)+' pending']:[]),...other];
   return '<div class="ga-card"><h3>'+tf+'</h3><div class="ga-meta">'+notes.join(' · ')+'</div>'+
    '<table aria-label="'+tf+' accuracy by confidence"><thead><tr><th scope="col">Confidence</th><th scope="col" class="up">BUY</th><th scope="col" class="down">SELL</th></tr></thead><tbody>'+
    labels.map(([tag,r],i)=>'<tr><th scope="row">'+tag+'<small>'+r.replace('<','&lt;')+'</small></th>'+cell(c[i*2])+cell(c[i*2+1])+'</tr>').join('')+
    '</tbody><tfoot><tr><th scope="row">All levels</th>'+sums.map(cell).join('')+'</tr></tfoot></table></div>';
 };
 const recent=()=>{
   const status={hit:'Correct',miss:'Wrong',pending:'Pending',late:'Late',tie:'50/50',flat:'Flat',check:'Unverified'};
   const side=sign=>sign===0?'Even':sign>0?'<b class="up">BUY</b>':'<b class="down">SELL</b>';
   const money=x=>fmt(x,registry[k][0]);
   const row=([end,op,up,mid,close,code],tf)=>{
     if(!Object.hasOwn(status,code)||![end,op,up,mid].every(Number.isFinite))throw Error('Invalid record');
     const result=close==null?'—':money(close)+' '+(close===op?'Flat':side(close-op));
     const conf=Math.max(up,100-up);
     const fixed=conf!==50&&conf<50.05||conf<60&&conf>59.95||conf<75&&conf>74.95?4:1;
     const pct=conf.toFixed(fixed)+'%';
     return '<div class="ga-line"><div><b>'+tf+' · '+broker(end).slice(-5)+'</b><small>Open '+money(op)+'</small></div>'+
       '<div>'+side(up-50)+' '+pct+'<small>Median '+money(mid)+'</small></div>'+
       '<div><b class="'+(code==='hit'?'up':code==='miss'?'down':'')+'">'+status[code]+'</b><small>Close '+result+'</small></div></div>';
   };
   return '<details'+(choice?' open':'')+'><summary>Forecasts and actual closes · Latest '+num(live.recent.length)+' M15 checkpoint'+(live.recent.length===1?'':'s')+'</summary>'+
     '<div class="ga-log" tabindex="0" aria-label="Most recent forecasts">'+live.recent.map(([t,h1,h4])=>
     '<div class="ga-item"><div class="ga-date">'+date(t)+' broker</div>'+row(h1,'H1')+row(h4,'H4')+'</div>').join('')+'</div></details>';
 };
 try{
   let body='';
   if(hist||valid||live?.n===0){
     body='<div class="ga-grid">'+panel('H1')+panel('H4')+'</div>'+
       '<p>Accuracy = correct / scored forecasts. BUY means above the candle’s open and SELL means below. Each M15 checkpoint counts once across email and dashboard. Several forecasts can share a close.</p>'+
       '<p>Wait shows the more likely side below 60%. Bands use unrounded probabilities. Pending, flat, 50/50, late and unverified results are excluded.</p>'+
       (hist?'<p>Simulated with the same model on complete candles. Includes rollover forecasts and excludes session openings without a just-closed M15.</p>':
       (live.conflicts?'<p class="gold">'+num(live.conflicts)+' revisions ignored. First published values retained.</p>':'')+(valid?recent():''));
   }
   box.innerHTML=header+body;
   if(choice&&box.querySelector('.ga-log'))box.querySelector('.ga-log').scrollTop=scroll;
   box.dataset.stamp=stamp;
 }catch{box.innerHTML=header+'<p>Accuracy unavailable for this publication.</p>'}
 box.onclick=e=>{
   const btn=e.target.closest('button[data-ga]');
   if(!btn)return;
   const old=accuracyHistory;
   accuracyHistory=btn.dataset.ga==='replay';
   if(accuracyHistory!==old){
     goldAccuracyPanel();
     box.querySelector('button[aria-pressed="true"]')?.focus({preventScroll:true});
   }
 };
}

function goldH4Panel() {
 const panel = $('goldH4');
 panel.hidden = k !== 'gold';
 if (panel.hidden) return;
 const data = summaries.goldH4;
 const row = (title, value) => {
   const p = document.createElement('p'), label = document.createElement('strong');
   label.textContent = title + ' ';
   p.append(label, document.createTextNode(value));
   return p;
 };
 const heading = document.createElement('h2');
 heading.textContent = 'Gold H4 · GT11 and GT37';
 panel.replaceChildren(heading);
 if (!data?.checked) { panel.append(row('Status', 'Recorder unavailable')); return; }
 const old = Date.now() - Date.parse(data.checked) > 25 * 60000;
 panel.append(row(old ? 'Stale snapshot' : 'Recorder', data.health),
   row('Last verified M15 close', data.candle + ' broker'),
   row('Heartbeat', data.checked + ' · Coverage events ' + data.coverage));
 if (!data.legs.length) { panel.append(row('Awaiting crossing', 'No confirmed H4 crossing since activation.')); return; }
 for (const [index, leg] of data.legs.entries()) {
   const card = document.createElement('details'), title = document.createElement('summary');
   card.open = index === 0;
   title.textContent = leg.side + ' · ' + leg.t0 + ' broker · ' + leg.status;
   card.append(title, row('Origin', leg.origin.toFixed(2) + ' · H4 ATR ' + leg.atr.toFixed(2) + ' · Target ' + leg.level.toFixed(2)));
   for (const model of ['GT11','GT37']) {
     let detail = leg.grades[model];
     if (leg[model]) detail += ' · ' + leg[model] + ' broker · Observed ' + leg[model+'_observed_utc'] +
       ' · Target touched at observation: ' + (leg[model+'_already_touched'] ? 'yes' : 'no');
     card.append(row(model, detail));
   }
   if (leg.difference !== null) card.append(row('Decision times', leg.difference === 0 ? 'Simultaneous' :
     (leg.difference > 0 ? 'GT37' : 'GT11') + ' led by ' + Math.abs(leg.difference) + ' min'));
   card.append(row('First target M15 candle',leg.target ? leg.target + ' broker' : ({open:'Pending',resolved:'No touch',excluded:'Excluded'}[leg.status])));
   if (leg.end) card.append(row('End',leg.end + ' broker'));
   if (leg.status === 'resolved') card.append(row('Final comparison','Additional timely '+leg.side+'s: '+Number(leg.additional)+' · Additional false alerts: '+Number(leg.new_false)));
   if (leg.reason) card.append(row('Reason',leg.reason));
   panel.append(card);
 }
}

function nasT15Panel() {
 const panel=$('nasT15');
 panel.hidden=k!=='nas100';
 if(panel.hidden)return;
 const title=document.createElement('h2');
 title.textContent='NAS100 H4 · Original T15';
 panel.replaceChildren(title);
 const text=(parent,value)=>{
   const p=document.createElement('p');p.textContent=value;parent.append(p);
 };
 const data=summaries.nasT15;
 if(!data?.checked){text(panel,'Recorder unavailable');return;}
 const stale=Date.now()-Date.parse(data.checked)>25*60000;
 text(panel,(stale?'Stale snapshot · ':'')+'M15 close '+data.candle+' broker · '+data.model);
 if(!data.rows.length)text(panel,'Awaiting an H4 crossing.');
 for(const [i,r] of data.rows.entries()){
   const detail=document.createElement('details'),label=document.createElement('summary');
   detail.open=i===0;
   label.textContent=r.side+' · '+r.origin+' broker · '+(r.inherited?'Prior confirmation':r.end?'Resolved':r.decision?'Confirmed':'Awaiting T15');
   detail.append(label);
   text(detail,'T15 decision · '+(r.decision?r.decision+' broker':r.end?'No confirmation':'Pending'));
   if(r.observed)text(detail,'First observed · '+r.observed+(r.latest?'':' · Recorded after a later candle'));
   if(r.inherited)text(detail,'This confirmation predates the forward journal.');
   if(Number.isFinite(r.target)){
     text(detail,'Origin '+r.price.toFixed(2)+' · H4 ATR '+r.atr.toFixed(2)+' · Target '+r.target.toFixed(2));
     text(detail,'First target M15 candle · '+(r.first_touch?r.first_touch+' broker':r.end?'No touch recorded':'Pending'));
   }
   if(r.end)text(detail,'Crossing ended · '+r.end+' broker');
   panel.append(detail);
 }
}

function indexT15Panel(){
 const el=$('indexT15'), symbol=registry[k][0]+'.pro', data=summaries.indexT15?.[symbol];
 el.hidden=!data;
 if(!data)return;
 const h=document.createElement('h2');h.textContent=symbol+' H4 · Original T15';el.replaceChildren(h);
 const line=(node,v)=>{const p=document.createElement('p');p.textContent=v;node.append(p);};
 if(!data.checked){line(el,'Recorder unavailable');return;}
 line(el,(Date.now()-Date.parse(data.checked)>25*60000?'Stale snapshot · ':'')+
     'M15 close '+data.candle+' broker · Coverage events '+data.coverage);
 if(!data.rows.length)line(el,'Awaiting first H4 crossing since activation.');
 for(const [i,r] of data.rows.entries()){
  const d=document.createElement('details'),s=document.createElement('summary');d.open=i===0;
  s.textContent=r.side+' · '+r.t0+' broker · '+r.status;d.append(s);
  line(d,'Decision · '+(r.T15?r.T15+' broker':r.status==='open'?'Pending':'No confirmation'));
  line(d,'Origin '+r.origin.toFixed(2)+' · H4 ATR '+r.atr.toFixed(2)+' · Target '+r.target_price.toFixed(2));
  if(r.T15)line(d,'Observed '+r.T15_observed_utc+' · Target already touched: '+(r.already_touched?'yes':'no'));
  line(d,'First target candle · '+(r.target?r.target+' broker':r.status==='open'?'Pending':'No recorded touch'));
  if(r.end)line(d,'End · '+r.end+' broker');
  if(r.reason)line(d,r.reason);
  el.append(d);
 }
}

function render(){
 indexT15Panel();
 nasT15Panel();
 loadRecord();
 goldClosePanel();
 goldAccuracyPanel();
 goldH4Panel();
 let d=D[k],w=watch(),a=w?.events.find(x=>x.tier),ws=d.m.watches,filename=k==='gold'?'index':k;
 sessionPanel();mobileMarkets();marketList();applyLevelLayout();
 if(showingLevels())return;
 $('hero').innerHTML=`<div class="hero line"><div class="between wrap"><div class="row"><h1>${d.s}</h1><span class="tag neutral">${d.tf}</span></div><a class="outline" target="_blank" rel="noopener" href="${live}history/${filename}.html${w?'?watch='+w.at:''}">Research & replay ↗</a></div>
 <div class="between wrap"><div><small>Bid · ${eat(d.t)} EAT</small><div class="row"><div class="quote">${fmt(d.b)}</div><b class="${shade(d)}">${pct(d)}</b></div></div><div class="stats"><div><small>Ask</small><b>${fmt(d.a)}</b></div><div><small>Last close</small><b>${fmt(last(d))}</b></div><div><small>Spread</small><b>${Number.isFinite(d.a)&&Number.isFinite(d.b)?Math.round((d.a-d.b)*10**dig(d.s)):'—'} pts</b></div></div></div></div>${gaps(d).length?'<div class="alert">'+gaps(d).join(' · ')+'. Check Data health before using these observations.'+'</div>':''}`;
 protectionCard(d);levelCard(d);
 $('watch').innerHTML=`<div class="between wrap"><h2>Watch detail</h2>${tag(w)}</div>`+(w?`<select id="selectWatch" aria-label="Watch start in EAT">${ws.map((v,i)=>`<option value="${i}" ${sel===i?'selected':''}>${full(v.at)} EAT · ${gbpStatus(v)||(v.side==='WAIT'?'Pending':v.side)}</option>`).join('')}</select>
 ${ageView(w)?.html || (k==='gbpusd'?'':'<small class="muted">Watch age unavailable</small>')}
 <p class="next">${reason[w.reason]||(nativeKeys.includes(k)?'Direction and boundaries come from the '+d.s+' H1 monitor.':'See the original model record for this Watch.')}</p>
 <div class="micro">H1 cluster · ${w.ema?'EMA '+w.ema.join('/'):'Boundaries'}</div>
 <div class="between"><small>Bid vs Watch box</small><b class="gold">${!Number.isFinite(d.b)?'Unavailable':d.b>w.high?'Above':d.b<w.low?'Below':'Inside'}</b></div>
 <div class="range"><div class="marker" style="left:${Math.min(100,Math.max(0,12+76*(d.b-w.low)/(w.high-w.low||1)))}%"></div></div>
 <div class="watchprice"><span>${fmt(w.low)}</span><span>${fmt(w.high)}</span></div>
 <div class="rule"></div>
 ${a?`<div class="between"><h2>Advisory</h2><small>${clock(a.at)} EAT</small></div>
 ${number('R10 direction','<span class="up">Qualified</span>') }${number('R12 priority','<span class="gold">'+a.tier+'</span>')}
 <div class="highlight next">Spread <b>${a.spread} / ${a.atr} pts</b> · ${(100*a.spread/a.atr).toFixed(1)}% of prior M5 ATR. ${60-new Date(a.at*1000).getUTCMinutes()} min to the hour.<br>Priority requires a spread below 25% and more than 5 minutes left.</div>`:`<p class="next">${k==='gold'?'Independent Gold model.':'No R10 / R12 advisory recorded for this Watch.'}</p>`}`:`<div class="rule"></div><p class="next">${gaps(d).length?'Monitor unavailable. Alert coverage is incomplete.':'No Watch recorded for this instrument in the last 48 hours.'}</p>`);
 $('model').innerHTML=nativeKeys.includes(k)?nativePanel(d):`<div class="between"><h2>Entry model</h2>${d.state?'<span class="tag">'+[d.direction,d.state].filter(Boolean).join(' · ')+'</span>':''}</div><p class="next" style="margin:10px 0">${d.name}</p>
 ${d.order?number('EMA order',d.order):''}<p class="next">${gaps(d).length?'Check feed health before interpreting the model.':d.state==='WAIT'?'No qualified entry at this publication.':'Open the instrument record for entry criteria and outcomes.'} A Watch and an entry are assessed separately.</p>
 <div style="margin-top:12px"><a href="${live}history/${filename}.html" target="_blank" rel="noopener">Open full model ↗</a></div>`;
 $('journey').innerHTML=`<div class="pad between"><h2>${w?'Watch timeline':'Completed candles'}</h2><small>${w?date(w.at)+' · EAT':d.tf+' · Broker time'}</small></div>`+(w?events(w).map(e=>`<div class="stage"><time>${clock(e.at)}${date(w.at)!==date(e.at)?'<small>'+date(e.at)+'</small>':''}</time><i class="${cls(e)}"></i><div><b>${title(e,w)}</b>${e.tier?'<small class="gold">R12 · '+e.tier+'</small>':e.actual && k!=='gbpusd'?'<small>'+e.actual+' breakout</small>':''}</div><div class="num">${fmt(e.price)}</div></div>`).join('')+'<div class="foot">H1 results describe the breakout. Each event belongs to the selected Watch.</div>':`<div class="wide"><table class="data"><thead><tr><th>Open time</th><th>Open</th><th>High</th><th>Low</th><th>Close</th></tr></thead><tbody>${(d.rows||[]).slice(-4).reverse().map(r=>'<tr><td>'+broker(r[0])+'</td>'+r.slice(1,5).map(n=>'<td>'+fmt(n)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`);
 $('latest').innerHTML='<div class="pad between"><h2>Other alerts</h2><button data-tab="Alert log" class="gold">View all →</button></div>'+log.filter(v=>v.key!==k||v.j!==sel).slice(0,4).map(({key,j,e,w})=>`<button class="activity" data-market="${key}" data-watch="${j}"><div><b>${D[key].s}</b><span class="muted">${title(e,w)}</span></div><small>${full(e.at)} EAT</small></button>`).join('');
 chart();loadChart(k);
}
function table(){
 const alerts=tab==='Alert log',arr=alerts?log.filter(v=>listpick==='all'||v.key===listpick):keys;
 $('other').innerHTML=`<div class="panel"><div class="pageTitle between wrap"><div><h1>${tab}</h1><p>${alerts?arr.length+' recorded events · Includes stages grouped into one email. Select a symbol to open the matching Watch.':keys.length+' instruments · '+keys.filter(i=>!gaps(D[i]).length).length+' reporting without warnings'}</p></div>${alerts?'<select id="pickLog" aria-label="Filter events"><option value="all">All instruments</option>'+options(keys.filter(i=>D[i].m.watches.length),listpick)+'</select>':'<span class="tag">'+broker(revisionTime/1000+10800)+' EAT</span>'}</div>
 <div class="wide"><table class="data"><thead><tr>${(alerts?['Instrument','Event · EAT','Watch · EAT','Direction','Event','R12','Price']:['Instrument','Bars','Observed · EAT','Last completed open · Broker','Monitor · EAT','Coverage']).map(v=>'<th>'+v+'</th>').join('')}</tr></thead><tbody>
 ${arr.map(v=>{let {key,j,w,e}=alerts?v:{key:v,j:0},d=D[key],cells=alerts?[full(e.at),full(w.at),tag(w),title(e,w),e.tier||'—',fmt(e.price,d.s)]:[d.tf,eat(d.t),d.tail.length?broker(d.tail.at(-1).time):'—',d.m.checked?clock(d.m.checked):'—',gaps(d).length?'<span class="gold">' +gaps(d).join(' · ')+'</span>':'<span class="up">Reported</span>'];return `<tr><td><button data-market="${key}" data-watch="${j}">${d.s} ↗</button></td>${cells.map(c=>'<td>'+c+'</td>').join('')}</tr>`}).join('')}
 </tbody></table></div></div>`
}

function chart(){
 if(tab!=='Monitor'||!D[k]||showingLevels())return;
 if(!D[k].rows){
  const p=$('plot');
  p.onpointerdown=p.onpointermove=p.onpointerleave=p.onkeydown=null;
  for(const id of ['legend','periods','ohlc','chartnote'])$(id).replaceChildren();
  p.innerHTML='<div class="empty">'+(D[k].error||!D[k].valid||!D[k].count?'Chart unavailable. Check the publication.':'Loading completed candles…')+'</div>';
  return;
 }
 const d=D[k],r=d.rows.slice(-N),p=$('plot'),w=watch();
 const W=p.clientWidth,H=p.clientHeight;if(!W)return;
 const left=9,right=W-(d.s.includes('JPY')?66:71),top=w&&tog[3]?33:16,bottom=H-27,step=(right-left)/r.length;
 let levels=r.flatMap(a=>[a[2],a[3],...a.slice(5).filter((v,j)=>tog[j])]);
 const start=Number.isFinite(w?.broker)?r.findIndex(a=>a[0]+(d.tf==='M30'?1800:3600)>=w.broker):-1;
 if(w&&tog[3]&&start>=0)levels.push(w.low,w.high);
 let high=Math.max(...levels),low=Math.min(...levels),margin=(high-low)*.06||1;
 high+=margin;low-=margin;
 const x=i=>left+(i+.5)*step,y=v=>top+(high-v)/(high-low)*(bottom-top);
 const line=(a,b,c,e,color,dash='')=>`<path d="M${a},${b}L${c},${e}" stroke="${color}" fill="none" stroke-dasharray="${dash}"/>`;
 const txt=(a,b,str,fill='#91a4b8',anchor='start')=>`<text x="${a}" y="${b}" fill="${fill}" text-anchor="${anchor}">${str}</text>`;
 $('periods').innerHTML=[24,48,96].map(a=>`<button data-period="${a}" class="${N===a?'on':''}" aria-pressed="${N===a}">${a} bars</button>`).join('');
 $('legend').innerHTML=['EMA 10','EMA 20','EMA 50','Watch box'].map((s,j)=>(j===3&&(!w||start<0)||j<3&&!d.seed)?'':`<button data-toggle="${j}" class="${tog[j]?'':'hide'}" aria-pressed="${tog[j]}"><i style="--c:${col[j]||'#8cccbc'}"></i>${s}</button>`).join('');
 let svg=`<svg id="priceSvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${d.s} last ${N} completed ${d.tf} candles">`;
 const closeY=y(last(d)),cc=ink[last(d)>=r.at(-1)[1]?0:1];
 for(let j=0;j<6;j++){
  const value=high-(high-low)*j/5,pos=y(value);
  svg+=line(left,pos,right,pos,'#24303b');
  if(Math.abs(pos-closeY)>17)svg+=txt(right+8,pos+4,fmt(value));
 }
 const ticks=W<510?3:W<740?5:7;
 for(let j=0;j<ticks;j++){
  let i=Math.round((r.length-1)*j/(ticks-1)),day=broker(r[i][0]);
  svg+=line(x(i),top,x(i),bottom,'#1f2a35')+txt(x(i),H-7,day.slice(0,2)+' · '+day.slice(-5),'#91a4b8',j===0?'start':j===ticks-1?'end':'middle');
 }
 if(w&&tog[3]&&start>=0){
  let p0=Math.max(left,x(start)-step/2);
  svg+=`<rect x="${p0}" y="${y(w.high)}" width="${right-p0}" height="${y(w.low)-y(w.high)}" fill="#e3bd70" opacity=".13"/>`;
  for(const v of [w.low,w.high])svg+=line(p0,y(v),right,y(v),'#e6be77','4 3');
  svg+=line(x(start),20,x(start),bottom,'#d9b97977','2 4');
  svg+=txt(Math.max(8,Math.min(right-120,x(start)-55)),14,'Watch · '+full(w.at)+' EAT','#e7c684','start');
 }
 r.forEach((a,i)=>{
  const [t,o,h,l,c]=a,color=ink[c>=o?0:1],bw=Math.max(1.2,step*.63);
  svg+=line(x(i),y(h),x(i),y(l),color)+`<rect x="${x(i)-bw/2}" y="${Math.min(y(o),y(c))}" width="${bw}" height="${Math.max(1.2,Math.abs(y(o)-y(c)))}" fill="${color}" rx=".65"/>`
 });
 col.forEach((c,j)=>{if(tog[j]&&d.seed)svg+=`<polyline points="${r.map((v,i)=>x(i)+','+y(v[5+j])).join(' ')}" stroke="${c}" fill="none" stroke-width="1.6" stroke-linejoin="round"/>`});
 svg+=line(left,closeY,right,closeY,cc+'99','3 4')+`<rect x="${right+1}" width="${W-right-2}" height="20" rx="3" y="${closeY-10}" fill="${cc}"/>`+txt((right+W)/2,closeY+4,fmt(last(d)),'#0c1820','middle');
 p.innerHTML=svg+'<g id="cross"></g></svg>';
 const update=i=>{
  idx=i;const ix=i??r.length-1,v=r[ix];
  $('ohlc').innerHTML='<b>'+broker(v[0])+'</b>'+['O','H','L','C'].map((l,j)=>`<span>${l} <b>${fmt(v[j+1])}</b></span>`).join('');
  $('cross').innerHTML=i==null?'':line(x(ix),top,x(ix),bottom,'#d0dae5aa','3 3')+line(left,y(v[4]),right,y(v[4]),'#d0dae588','3 3')+`<circle cx="${x(ix)}" cy="${y(v[4])}" r="3.5" fill="white"/>`;
  $('chartnote').innerHTML=col.map((c,j)=>tog[j]&&d.seed?`<span style="color:${c}">EMA${[10,20,50][j]} ${fmt(v[j+5])}</span>`:'').filter(Boolean).join(' &nbsp; ');
 };

 p.onpointermove=p.onpointerdown=ev=>update(Math.min(r.length-1,Math.max(0,Math.floor((ev.clientX-p.getBoundingClientRect().left-left)/step))));
 p.onpointerleave=()=>update(null);
 p.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Escape'].includes(e.key)){e.preventDefault();update(e.key==='Escape'?null:Math.min(r.length-1,Math.max(0,(idx??r.length-1)+(e.key==='ArrowLeft'?-1:1))))}};
 update(null);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const z=b.dataset;
 if(z.tab)navigate(z.tab);
 if(z.market)go(z.market,Number(z.watch||0),z.watch!==undefined&&tab!=='Data health');
 if(z.filter){filter=z.filter;marketList()}
 if(z.period){N=+z.period;chart()}
 if(z.toggle!==undefined){tog[z.toggle]=!tog[z.toggle];chart()}
});
document.addEventListener('change',e=>{
 const v=e.target.value;
 if(e.target.id==='selectWatch'){sel=+v;render();setUrl()}
 if(e.target.id==='mob')go(v);
 if(e.target.id==='pickLog'){listpick=v;table()}
});
$('mobAll').onclick=()=>setMobileFilter(false);
$('mobWatches').onclick=()=>setMobileFilter(true);
$('find').oninput=marketList;
$('refresh').onclick=()=>refresh(true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){stamp();refresh()}});
setInterval(()=>refresh(),api.interval);
 // The market data is published several minutes after each M15 boundary.
 // When a level chart is visible, check for the next revision without reloading its chart unnecessarily.
 setInterval(()=>{
  if(!showingLevels()&&!(hasLevels(k)&&tab==='Monitor')||document.hidden||busy||!activeRef)return;
  if((!summaries[k]||Date.now()-summaries[k].at*1000>=900000)&&Date.now()-lastCheck>=59000)refresh(false,true);
 },60000);
setInterval(()=>{
 if(!document.hidden&&k==='nas100'&&D[k]&&$('nasProtection')){
   $('nasProtection').remove();protectionCard(D[k]);
 }
},30000);
setInterval(()=>{if(!document.hidden&&activeRef&&age(revisionTime))stamp()},60000);
let lastSession='';
function sessionTick(){
 if(hasLevels(k)&&!document.hidden&&activeRef&&tab==='Monitor')goldClosePanel();
 if(document.hidden)return;
 const signature=keys.map(i=>scopeSession(registry[i][0]).text).join('|');
 if(lastSession===signature)return;
 lastSession=signature;
 sessionPanel();
 if(D[k] && keys.every(i=>D[i]?.m)){marketList();mobileMarkets()}
}
sessionTick();
document.addEventListener('visibilitychange',sessionTick);
setInterval(sessionTick,15000);
refresh(true);
new ResizeObserver(()=>chart()).observe($('plot'));

})();
