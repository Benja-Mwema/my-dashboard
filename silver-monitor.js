// Only imported while XAGUSD levels are visible. All price data comes from
// the immutable revision chosen by the main dashboard's publication reader.
export function mountSilver(host,openH1,refreshLatest){
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
:host{display:block;container:gold / inline-size;min-width:0;--bg:#0a0f16;--panel:#111923;--tile:#182330;--line:#25313d;--soft:#202b37;--ink:#edf2f7;--muted:#98a8bc;--faint:#8395aa;--gold:#c1dbf6;--amber:#e7af5a;--up:#42d3b1;--dn:#ff817d;--blue:#83b8ff;--purple:#b09aff;--mono:Plex,monospace;font:14px Inter,system-ui,sans-serif;color:var(--ink);background:var(--bg);font-variant-numeric:tabular-nums}
*{box-sizing:border-box}h2,h3,p{margin:0}button,input,select{font:inherit;color:inherit;accent-color:var(--gold)}button,select,a{cursor:pointer}button{padding:0;background:none;border:none}a{color:inherit;text-decoration:none}button:hover,a:hover{color:var(--gold)}button:disabled{cursor:default;color:#5c697b}button:focus-visible,a:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--gold);outline-offset:1px}svg:not(#chart,.spark,.baricon,.brand svg){width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
header{background:#0e151e;border-bottom:1px solid var(--line)}.shell{width:96%;max-width:1680px;margin:auto}.top,.brand,nav,.righttop,.snap,.linkbtn,.dateline,.dateline>span,.instrument,.quote,.ticker,.mini,.heading,h2,.ico,.seg,.tail,.textbtn,.plain,.toolbar,#frames,.indicators,.charttools,.row,.label,.footchart,.controls,#days,footer,.stat,.split,.valuepair,.checks,.filterline{display:flex;align-items:center}
.top{height:66px;gap:4.4vw}.brand{font-size:18px;font-weight:700;letter-spacing:3.8px;gap:10px;color:#f7daa4}.brand>svg{width:32px}nav{height:100%;gap:clamp(18px,2.4vw,43px);color:#a3b1c2}nav button{font-size:13px;font-weight:550;height:100%;position:relative}.navactive{color:var(--gold)}.navactive:after{content:"";height:2px;position:absolute;bottom:0;left:0;right:0;background:var(--gold)}.righttop{margin-left:auto;gap:20px}.snap{font-size:12px;gap:8px;color:#b2becf}.snap span{width:7px;height:7px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 4px #ebbc7120}.linkbtn{gap:7px;font-weight:550;font-size:12px;border:1px solid #364456;border-radius:7px;padding:8px 12px;background:#17212d}.dateline,.heading,.tail,.footchart,footer,.split,.valuepair{justify-content:space-between}.dateline{font-size:12px;color:var(--muted);padding:22px 0 14px}.dateline>span{gap:7px}.quote{padding:5px 0 24px;gap:3vw}.instrument{gap:12px}.instrument strong{font-size:23px;letter-spacing:-.8px}.instrument small,.ticker small{display:block;margin-top:4px}.baricon{width:46px;height:46px}.ticker{gap:16px}.price{font-size:clamp(30px,2.6vw,41px);font-weight:620;letter-spacing:-1.8px;white-space:nowrap}.change{font-size:14px;font-weight:580;white-space:nowrap}.quote .mini{flex:1;justify-content:flex-end}.kpi{min-width:100px;padding:0 clamp(14px,2vw,40px);border-left:1px solid var(--line)}.kpi:last-child{padding-right:0}.kpi>span{display:block;margin-bottom:5px;white-space:nowrap;color:var(--muted);font-size:12px}.kpi b,.mono,td.numeric,.numeric,.lprice{font-family:var(--mono);font-weight:500}.kpi b{font-size:15px}
small,.muted{color:var(--muted)}small{font-size:12px;font-weight:440}.subtext,p{font-size:13px;line-height:1.55;color:var(--muted)}.up{color:var(--up)!important}.dn{color:var(--dn)!important}.gold{color:var(--gold)!important}.sky{color:var(--blue)!important}
.desk{display:grid;grid-template-columns:clamp(245px,19vw,316px) minmax(0,1fr) clamp(277px,22vw,356px);gap:14px;align-items:stretch}.panel{border:1px solid var(--line);border-radius:13px;background:var(--panel);min-width:0;overflow:hidden}.ladder,.center,.decision,#journal{display:flex;flex-direction:column}.heading{padding:0 17px;height:53px;flex:none;border-bottom:1px solid var(--soft)}h2{font-size:15px;font-weight:610;gap:9px;letter-spacing:-.3px}h2 svg,.label svg{color:var(--gold)}.ico{border-radius:5px;color:var(--muted);width:28px;height:28px;justify-content:center}.ico:hover,.ico.on{background:var(--tile);color:var(--gold)}.seg{background:#0b121b;border:1px solid var(--soft);border-radius:8px;margin:13px 13px 8px;padding:3px;gap:1px}.seg button{flex:1;font-size:11.5px;white-space:nowrap;border-radius:5px;color:var(--muted);padding:7px 4px;font-weight:550}.seg button.on{color:#f6f8fa;background:#233040;box-shadow:0 1px 3px #0004}
.stack{padding:0 10px 8px;flex:1;display:flex;flex-direction:column;justify-content:center}.lr,.bidmark{display:flex;width:100%;align-items:center;gap:10px;padding:8px 10px;border-radius:7px;text-align:left;border:1px solid transparent}.lr{min-height:47px;flex:1;max-height:64px}.lr:hover{background:#192432}.lr.chosen{background:#d3a05513;border-color:#ac894757}.lr .source{display:block;line-height:1.25;color:var(--muted);font-size:10.8px;margin-top:3px;white-space:nowrap}.lprice{font-size:14px;line-height:1.1;display:block;color:#eef2fa}.chosen .lprice{color:var(--gold)}.distance{font:11px var(--mono);margin-left:auto;color:#a3b1c1}.code{min-width:34px;font-size:11px;font-weight:650;color:var(--c);background:color-mix(in srgb,var(--c) 10%,transparent);border:1px solid color-mix(in srgb,var(--c) 16%,transparent);padding:6px 2px;border-radius:6px;text-align:center}.bidmark{font-size:11px;font-weight:600;color:var(--blue);padding:6px 10px}.bidmark:after{content:"";flex:1;border-bottom:1px dashed #5375a2}.bidmark span:last-child{order:2;font-size:12px}.tail{border-top:1px solid var(--line);height:46px;flex:none;padding:0 16px}.plain,.textbtn{font-size:12px;gap:6px;font-weight:500}.plain{color:var(--muted)}.textbtn{color:var(--gold)}.textbtn:hover{text-decoration:underline}
.toolbar{height:53px;justify-content:space-between;padding:0 14px;border-bottom:1px solid var(--soft)}#frames{gap:3px}#frames button,.footchart button,#days button{font-size:12px;color:var(--muted);padding:7px 10px;border-radius:6px;font-weight:530}#frames .on{color:var(--gold);background:#eabd6a1a}#frames button:hover,.footchart button:hover,#days button:not(:disabled):hover{background:#1b2736;color:#eceff2}.charttools{gap:5px}.indicators{gap:16px;padding:14px 17px 0;flex-wrap:wrap}.indicators button{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:11.5px}.indicators button i{width:15px;height:2px;background:var(--c)}.indicators b{font:11.5px var(--mono);color:var(--c)}.indicators button.off{opacity:.48;text-decoration:line-through}.ohlc{padding:9px 17px 0;line-height:16px;font:11px var(--mono);min-height:26px;color:var(--muted);display:flex;flex-wrap:wrap;gap:4px 11px}.ohlc b{color:#d3dce6;font-weight:500}#plot{position:relative;margin:7px 6px 0;min-height:312px;flex:1;isolation:isolate;touch-action:pan-y}#chart,#cursor{position:absolute;inset:0;width:100%;height:100%}#chart{cursor:crosshair}#cursor{display:none;pointer-events:none}#cursor span{position:absolute;padding:4px 7px;background:#354559;color:#fff;border-radius:3px;font:11px var(--mono)}#cursor i{position:absolute;opacity:.62;display:block}#chartBadge{position:absolute;pointer-events:none;left:12px;bottom:29px;font-size:10px;color:#8394ac;background:#111923ee;border-radius:5px;padding:3px 6px}#chartBadge:empty{display:none}.footchart{padding:2px 15px 7px 10px;font-size:11px;color:var(--muted)}.footchart button.ico{font-size:18px}.controls{gap:1px}.timebar{padding:11px 16px 13px;border-top:1px solid var(--line);background:#0e161f}.timebar .row{gap:10px}.label{font-size:12px;gap:7px;font-weight:600}.timebar .mono{font-size:11.5px;color:var(--muted)}#reset{margin-left:auto;color:var(--gold);font-weight:550;font-size:12px}.timebar .play{gap:5px;margin:5px 0 3px}.play .ico{width:26px;flex:none}.play .ico svg{width:14px!important}#play{background:var(--gold);color:#302517;border-radius:50%;width:25px;height:25px}.play input{min-width:30px;flex:1;cursor:pointer;margin-left:7px;height:4px;border-radius:3px;appearance:none;background:#344355}.play input::-webkit-slider-thumb{appearance:none;background:var(--gold);width:12px;height:12px;border-radius:50%}#days{justify-content:space-between;gap:4px}#days button{font-size:11px;padding:4px 7px;flex:1;border:1px solid transparent}#days .on{background:#ffffff0b;border-color:#ffffff10;color:#e9edf2}#days button:disabled{color:#586679}
#assessment{padding:15px 17px;flex:1;display:flex;flex-direction:column;gap:13px}.tag{font-size:10.5px;font-weight:650;border-radius:5px;padding:4px 7px;background:#243140;color:#abbbcd;white-space:nowrap;letter-spacing:.03em}.tag.gold{background:#eac07115}.tag.up{background:#3cd5ad14}.tag.dn{background:#ff817d15}.eyebrow{text-transform:uppercase;color:var(--faint);font-size:10px;letter-spacing:1.2px;font-weight:650}.focusprice{font-size:26px;font-weight:610;letter-spacing:-.8px;margin:5px 0 3px}.focusprice span{font:11.5px var(--mono);letter-spacing:0;margin-left:8px}.decision p{font-size:12.5px;line-height:1.52}.infoBox{background:#172331;border:1px solid #293948;border-radius:8px;padding:12px}.infoBox h3{font-size:13px;font-weight:620;margin-bottom:5px}.infoBox p{color:#b3c1d2;font-size:12px}.checklist{display:grid;gap:10px}.checks{justify-content:space-between;gap:5px;font-size:12px;color:var(--muted)}.checks b{font-size:12px;font-weight:540;color:#e4edf7;text-align:right}.hr{height:1px;background:var(--line)}.room{display:grid;gap:7px}.room .meter{height:4px;border-radius:3px;background:#283645}.meter i{display:block;height:100%;background:var(--gold);border-radius:3px}.cta{padding:10px;display:flex;align-items:center;justify-content:center;color:var(--gold);border:1px solid #c6964a55;font-weight:550;font-size:12px;background:#e5ae4510;border-radius:7px;gap:8px;width:100%;margin-top:auto}.cta:hover{background:#f1b74c24}
.tfpanel,.lower{margin-top:14px}.tfpanel .heading{border-bottom:none;height:48px}#strip{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));border-top:1px solid var(--soft)}.tf{padding:13px 16px 14px;display:block;text-align:left;border-right:1px solid var(--line)}.tf:last-child{border:none}.tf:hover{background:#172331}.tf b{font-weight:610}.tf .split{font-size:13px;gap:5px}.spark{display:block;width:100%;height:36px;margin:7px 0}.tf small{font-size:11px}
.lower{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(310px,1fr);gap:14px}select{font-size:12px;background:#182331;border:1px solid #304054;border-radius:6px;padding:6px 10px}#records{padding:12px 17px 4px;font-size:12px}#log{overflow:auto;max-height:430px;flex:1;min-height:112px}table{width:100%;border-collapse:collapse;font-size:12px;white-space:nowrap;text-align:left}th,td{padding:11px 12px;border-bottom:1px solid var(--soft)}td:first-child,th:first-child{padding-left:17px}th{font-size:11px;color:var(--muted);font-weight:500;background:var(--panel);position:sticky;top:0}tr:last-child td{border-bottom:none}tbody tr:hover td{background:#192331}td button{color:var(--gold);font-size:12px}#originalBody{padding:17px;display:grid;gap:14px}.valuepair{font-size:13px;font-weight:560}.action{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}.action a{color:var(--gold);font-size:12px}footer{font-size:11px;color:var(--faint);padding:20px 0 32px}dialog{background:#111b26;border:1px solid #364351;border-radius:14px;width:min(750px,94%);max-height:87vh;padding:0;color:var(--ink);box-shadow:0 30px 100px #0006}dialog::backdrop{background:#030811b8;backdrop-filter:blur(4px)}dialog .heading{background:#151f2a;position:sticky;top:0;z-index:1}#mBody{padding:20px;line-height:1.54}#mBody h3{margin:17px 0 5px;font-size:15px}#mBody p{margin:7px 0 11px}#mBody .checks{font-size:13px;border-bottom:1px solid var(--line);padding:8px 0}#mBody .checks b{font-size:13px}.filterline{gap:9px;flex-wrap:wrap;margin-bottom:12px}.scroll{overflow:auto;max-height:54vh}.option{display:flex;gap:10px;padding:10px 0}.expanded{position:fixed;inset:12px;z-index:10;background:#101922;box-shadow:0 0 0 20px #080e13;overflow:auto}.desk:has(.expanded) .decision{grid-column:3}
@container gold (min-width:1580px){#plot{min-height:375px}.lr{max-height:61px}.lprice{font-size:15px}.checks,.checks b{font-size:13px}#assessment{gap:16px}}
@container gold (max-width:1260px){.desk{grid-template-columns:226px minmax(0,1fr) 259px;gap:10px}.kpi{padding:0 15px}#assessment{padding:13px}#frames button{padding:7px 8px}.indicators{gap:10px}.top{gap:28px}.tf{padding:12px}.quote{gap:2vw}.kpi:first-child{display:none}.lr{padding:7px;gap:7px}.stack{padding-inline:8px}.tail{padding:0 12px}.lr .source{font-size:10px}}
@container gold (max-width:1090px){.desk{grid-template-columns:minmax(215px,29%) minmax(0,1fr)}.decision,.desk:has(.expanded) .decision{grid-column:1/-1}#assessment{display:grid;grid-template-columns:1fr 1fr;gap:16px 26px;padding:16px}#assessment>.hr{display:none}#assessment>.cta{margin-top:4px;grid-column:1/-1}.timebar{padding-top:12px}.kpi:nth-child(2){display:none}.top{gap:22px}.snap{display:none}nav{gap:20px}#strip{grid-template-columns:repeat(3,minmax(0,1fr))}.tf{border-bottom:1px solid var(--line)}.lower{grid-template-columns:1fr}.kpi{min-width:86px}.instrument strong{font-size:20px}.ticker{gap:10px}.ticker .price{font-size:29px}}
@container gold (max-width:830px){.top{height:auto;flex-wrap:wrap;padding-top:11px;gap:8px}.top nav{order:3;width:100%;height:39px;gap:0;justify-content:space-between;max-width:520px}.top nav button{font-size:12px}.brand{font-size:16px}.brand svg{width:27px}.quote{flex-wrap:wrap;justify-content:space-between;gap:15px}.quote .mini{flex-basis:100%;justify-content:space-between}.kpi{border:none;min-width:auto;padding:0}.kpi:first-child,.kpi:nth-child(2){display:block}.desk{grid-template-columns:1fr 1fr}.center{grid-area:1 / 1 / 2 / 3}.decision,.desk:has(.expanded) .decision{grid-column:auto}#assessment{display:flex;gap:12px}#assessment>.hr{display:block}.instrument strong{font-size:20px}#plot{min-height:320px}.dateline{padding-top:16px}.shell{width:95%}#stack .source{font-size:11px}#days button{padding:4px 1px}.lower{gap:10px}}
@container gold (max-width:600px){.desk{display:flex;flex-direction:column}.center{order:-2}.decision{order:-1}#plot{min-height:280px}.toolbar{height:45px;padding:0 7px}#frames button{padding:7px 5px;font-size:11px}.charttools{gap:0}.indicators{gap:8px;padding:11px 10px 0}.indicators button,.indicators b{font-size:10px}.indicators button{gap:3px}.indicators button i{width:8px}.ohlc{padding:8px 10px 0;font-size:10px;gap:3px 8px}.timebar{padding:10px}.quote{padding-bottom:15px;gap:12px 5px}.instrument{gap:7px}.instrument strong{font-size:17px}.instrument small{font-size:10px}.baricon{width:33px;height:33px}.ticker{display:block;text-align:right}.ticker small{display:inline;font-size:10px;margin-left:5px}.change{font-size:11px}.ticker .price{font-size:26px}.dateline{font-size:10px;padding-bottom:7px;flex-wrap:wrap;gap:6px}.dateline>span{gap:4px}.dateline svg{display:none}.kpi span{font-size:10px;margin-bottom:3px}.kpi b{font-size:12px}.kpi:first-child{display:none}.tfpanel .heading{height:58px;align-items:flex-start;justify-content:center;gap:3px;flex-direction:column}.tfpanel .heading small{font-size:11px}#strip{grid-template-columns:repeat(2,minmax(0,1fr))}.tf .split{font-size:12px}.tf small{font-size:10px}.heading{padding:0 13px}.shell{width:94%}.timebar .mono{font-size:10px}.label{font-size:11px}#days button{font-size:10.5px}.linkbtn{font-size:11px;padding:7px 9px}.top nav button{font-size:11px}footer{flex-wrap:wrap;gap:10px}#mBody{padding:13px}.expanded{inset:4px}.footchart{font-size:10px}}
#prod{font-size:11px;border:1px solid #d3a4593d;padding:6px 8px;font-weight:550;letter-spacing:.01em}#prod:hover{background:#e1ae6225}
@container gold (max-width:1150px){.snap{display:none}}
@container gold (max-width:600px){#prod{font-size:10px;padding:5px}.righttop{gap:8px}.brand{letter-spacing:2px;gap:6px}.linkbtn{font-size:10px}.dateline{font-size:10.5px}.tag{letter-spacing:0}}
@container gold (max-width:375px){#prod{display:none}.indicators b{font-size:9px}.indicators{gap:5px;padding-inline:6px}.indicator i{display:none}.instrument strong{font-size:15px}.ticker .price{font-size:24px}}

[hidden]{display:none!important} #livebar{overflow-wrap:anywhere}
.shell{width:100%;max-width:none}.dateline{padding:0 1px 10px}.quote{margin-bottom:12px}
:host{font-family:"Segoe UI",Arial,sans-serif}
#loading button{margin-left:8px;color:#efc27b;border:1px solid #544936;padding:6px 12px;border-radius:7px}
#livebar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
#resultLine{flex:1 1 255px}#prod{display:block;white-space:nowrap}
#panelChart.expanded{z-index:999}
.action button{font-size:13px;color:var(--gold)}
@container gold (max-width:650px){#livebar{gap:6px;font-size:12px}#prod{display:none}.dateline{font-size:11px;flex-wrap:wrap}}
@container gold (max-width:359px){.dateline{font-size:10px;gap:5px}.label{font-size:10px}.indicators{font-size:10px}#frames button{font-size:10px;padding:6px 4px}.toolbar{gap:4px}.charttools{gap:2px}.timebar{padding-inline:8px}}
</style>
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute"><defs>
<symbol id="ico-arrow" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></symbol>
<symbol id="ico-link" viewBox="0 0 24 24"><path d="M6 18 18 6M8 6h10v10"/></symbol>
<symbol id="ico-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/></symbol>
<symbol id="ico-cal" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18"/></symbol>
<symbol id="ico-layers" viewBox="0 0 24 24"><path d="m2 7 10-5 10 5-10 5L2 7Zm1 5 9 5 9-5M3 17l9 5 9-5"/></symbol>
<symbol id="ico-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></symbol>
<symbol id="ico-wave" viewBox="0 0 24 24"><path d="M2 13h5l3-9 4 16 3-11 2 4h3"/></symbol>
<symbol id="ico-mail" viewBox="0 0 24 24"><rect x="2" y="4" rx="3" width="20" height="16"/><path d="m3 6 9 7 9-7"/></symbol>
<symbol id="ico-expand" viewBox="0 0 24 24"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4"/></symbol>
<symbol id="ico-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
<symbol id="ico-play" viewBox="0 0 24 24"><path d="m6 4 13 8-13 8Z" fill="currentColor"/></symbol>
<symbol id="ico-pause" viewBox="0 0 24 24"><path stroke-width="4" d="M8 5v14M16 5v14"/></symbol>
<symbol id="ico-next" viewBox="0 0 24 24"><path d="M6 5l9 7-9 7m12-14v14"/></symbol>
<symbol id="ico-step" viewBox="0 0 24 24"><path d="m18 5-9 7 9 7M6 5v14"/></symbol>
<symbol id="ico-opts" viewBox="0 0 24 24"><path d="M3 6h6m4 0h8M3 18h9m4 0h5M9 3v6m7 6v6M3 12h12m4 0h2"/></symbol>
<symbol id="ico-down" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
<symbol id="ico-i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7v.5"/></symbol>
</defs></svg>
<div id="loading" role="status" style="padding:18px;text-align:center;color:#efc27b">Loading the latest gold publication…</div><div class="shell" id="silverShell" hidden>
<div class="dateline"><span><svg><use href="#ico-cal"/></svg><span id="weekRange"></span></span><span id="when"></span></div>
<div class="quote" id="quote"></div><section id="livebar" class="panel" role="status" style="color:var(--gold);padding:12px 16px;margin:12px 0;line-height:1.55"><span id="resultLine"></span><button id="prod" class="tag gold" data-cmd="jump"></button></section>
<div class="desk" id="desk">
<section class="panel ladder"><div class="heading"><h2><svg><use href="#ico-layers"/></svg>Weekly levels</h2><button class="ico" data-cmd="openMap" title="Open full weekly map" aria-label="Open full weekly map"><svg><use href="#ico-expand"/></svg></button></div>
<div class="seg" id="types"></div><div class="stack" id="stack"></div><div class="tail"><button class="textbtn" data-cmd="openMap">Explore all levels <svg><use href="#ico-arrow"/></svg></button><button class="plain" id="groupBtn" data-cmd="switchSpan" title="Switch between $0.025 and $0.050 grouping"></button></div>
</section>
<section class="panel center" id="panelChart">
<div class="toolbar"><div id="frames"></div><div class="charttools"><button id="over" class="ico" title="Chart overlays" aria-label="Chart overlays" data-cmd="layers"><svg><use href="#ico-layers"/></svg></button><button class="ico" id="full" data-cmd="maximize" title="Expand chart" aria-label="Expand chart"><svg><use href="#ico-expand"/></svg></button></div></div>
<div class="indicators" id="ema"></div>
<div class="ohlc" id="ohlc"></div>
<div id="plot"><svg id="chart" role="img" aria-label="Silver candlesticks and selected levels"></svg><div id="cursor"></div><div id="chartBadge"></div></div>
<div class="footchart"><div class="controls"><button class="ico" data-cmd="out" title="Zoom out" aria-label="Zoom out">−</button><button class="ico" data-cmd="in" title="Zoom in" aria-label="Zoom in">+</button><button class="plain" data-cmd="fit">Fit week</button></div><div id="bars"></div></div>
<div class="timebar">
<div class="row"><div class="label"><svg><use href="#ico-clock"/></svg>M15 replay</div><span class="mono" id="clockline"></span><button data-cmd="resetReplay" id="reset">Latest</button></div>
<div class="row play"><button class="ico" id="prev" data-cmd="prev" aria-label="Previous M15"><svg><use href="#ico-step"/></svg></button><button class="ico" data-cmd="play" id="play" aria-label="Play or pause"><svg><use href="#ico-play"/></svg></button><button class="ico" id="nextStep" data-cmd="next" aria-label="Next M15"><svg><use href="#ico-next"/></svg></button><input type="range" id="slider" aria-label="M15 replay position" min="0"></div>
<div id="days"></div></div>
</section>
<section class="panel decision"><div class="heading"><h2><svg><use href="#ico-target"/></svg>Level monitor</h2><button class="ico" title="How signals work" aria-label="How signals work" data-cmd="guide"><svg><use href="#ico-i"/></svg></button></div><div id="assessment"></div></section>
</div>
<section class="panel tfpanel"><div class="heading"><h2><svg><use href="#ico-wave"/></svg>Timeframe alignment</h2><small>EMA 10 / 20 / 50 &nbsp;·&nbsp; Completed bars</small></div><div id="strip"></div></section>
<div class="lower"><section id="journal" class="panel"><div class="heading"><h2><svg><use href="#ico-clock"/></svg>Signal history</h2><select id="eventFilter" aria-label="Signal history filter"><option value="all">All encounters</option><option value="qual">Aligned only</option><option value="pivot">Pivots</option><option value="hard">Historical</option><option value="focus">Selected level</option></select></div>
<div class="subtext" id="records"></div><div id="log"></div><div class="tail"><button class="textbtn" data-cmd="moreLog" id="more">View all encounters</button><small>Times in EAT</small></div></section>
<section id="original" class="panel"><div class="heading"><h2><svg><use href="#ico-mail"/></svg>M15 advisories</h2><span id="version" class="tag">$0.050 production</span></div>
<div id="originalBody"></div></section></div>
<footer><span>SCFMLimited-Live2 &nbsp; · &nbsp; XAGUSD.pro &nbsp; · &nbsp; USD per troy ounce</span><button class="plain" data-cmd="guide">Data, rules &amp; limitations <svg><use href="#ico-i"/></svg></button></footer>
</div>
<dialog id="dialog"><div class="heading"><h2 id="mTitle"></h2><button class="ico" data-cmd="close" aria-label="Close dialog"><svg><use href="#ico-close"/></svg></button></div><div id="mBody"></div></dialog>
`;

const stats=[["BUY","Daily","P",3,1,0.954],["BUY","Daily","R1",1,1,1.324],["BUY","Daily","R2",1,0,0.971],["BUY","Daily","S1",3,3,1.448],["BUY","Daily","S2",1,1,1.071],["BUY","Daily + weekly","R1",3,2,1.167],["BUY","Multiple daily + weekly","P",6,2,0.968],["BUY","Multiple daily + weekly","R1",7,3,0.907],["BUY","Multiple daily + weekly","R2",1,1,2.168],["BUY","Multiple daily + weekly","S1",3,1,0.621],["BUY","Weekly","P",2,1,1.13],["BUY","Weekly","R1",3,1,0.919],["BUY","Weekly","R2",1,0,0.242],["SELL","Daily","P",3,2,1.178],["SELL","Daily","S1",3,2,1.568],["SELL","Daily","S2",2,0,0.579],["SELL","Daily + weekly","P",2,1,1.008],["SELL","Multiple daily + weekly","P",9,6,1.024],["SELL","Multiple daily + weekly","R1",1,0,0.0],["SELL","Multiple daily + weekly","S1",5,2,0.0],["SELL","Weekly","P",2,1,0.96],["SELL","Weekly","R1",1,0,0.391],["SELL","Weekly","S1",1,0,0.397],["SELL","Weekly","S2",2,1,2.258]];
let DATA=null,C=[],end=-1,frames=[],pos=-1;
let lastPin='',ready=false,active=false,inFlight=null,latestRequest=0,failedLoad=false;
function showError(){
 failedLoad=true;if(ready)original();tip('Silver levels could not refresh. Check the last close or use the H1 monitor.');
 const button=document.createElement('button');
 button.textContent='Retry';button.onclick=refreshLatest;$('loading').append(button);
}

const tip=s=>{root.getElementById('loading').textContent=s;root.getElementById('loading').hidden=!s};
async function fetchSilver(pin,summary,failed){
 active=true;
 if(failed){showError();return}
 if(!summary||summary.symbol!=='XAGUSD.pro'||summary.version!=='silver-m15-v1'||!Number.isInteger(summary.at)){
  showError();return;
 }
 if(lastPin===pin&&DATA&&summary.at===DATA.at){failedLoad=false;health();requestAnimationFrame(draw);return}
 if(inFlight&&inFlight.pin===pin&&inFlight.at===summary.at)return inFlight.promise;
 const seq=++latestRequest;
 const job=loadSilver(pin,summary,seq);
 inFlight={pin,at:summary.at,promise:job};
 try{await job}finally{if(seq===latestRequest)inFlight=null}
}
async function loadSilver(pin,summary,seq){
 try{
 const response=await liveGet('live/silver-levels.json',Math.floor(Date.now()/60000),null,pin);
 const d=await response.json();
 if(seq!==latestRequest)return;
 if(d.at!==summary.at||d.n!==summary.n||d.ts.M15.at(-1)[5]!==summary.close||d.tick!==summary.tick)throw Error('M15 publication mismatch');
 if(d.version!=='silver-m15-v1'||d.symbol!=='XAGUSD.pro'||![7200,10800].includes(d.offset)||!Number.isInteger(d.n)||d.n<1||d.n>500||d.ts.M15.at(-1)[1]*60-d.offset!==d.at||d.at%900!==0||d.tick<d.at||DATA&&d.at<DATA.at)throw Error('Silver snapshot mismatch');
 if(!['M15','M30','H1','H4','D1','W1','MN1'].every(k=>Array.isArray(d.ts[k])&&d.ts[k].length>25&&d.ts[k].every(r=>r.length===13&&r.every(Number.isFinite)&&r[1]*60<=d.at+d.offset)))throw Error('Candle check');
 if(/[<>&"']/g.test(JSON.stringify(d).replaceAll('"',''))||JSON.stringify(d).includes('\\"'))throw Error('Unexpected data');
 const oldTime=DATA&&pos!==end?stamp():null;
 const changed=DATA&&d.week!==DATA.week;
 if(ready)halt();
 DATA=d;DATA.stats=stats;C=DATA.ts.M15.slice(-d.n);frames=Object.keys(DATA.ts);end=C.length-1;
 pos=oldTime&&!changed?C.findIndex(z=>z[1]===oldTime):end;if(pos<0)pos=end;
 if(changed){selectEvent=null;span=2;modal.close()}
 if(!ready||changed||!find(focus)||pos===end&&selectEvent===null&&!modal.open&&!userFocus){
  const v=events().find(e=>e.pass&&e.t===stamp()||e.state==='EMA pending');
  focus=(v?.r||map().slice().sort((a,b)=>Math.abs(a.p-d.bid)-Math.abs(b.p-d.bid))[0]).id;
 }
 const save=[span,pos];span=2;pos=end;
 const seen=events();
 const distinct=new Set(seen.filter(x=>x.pass).map(x=>x.t+':'+x.dir));
 const pending=seen.filter(x=>x.state==='EMA pending').map(x=>x.id).sort();
 const fresh=seen.filter(x=>x.pass&&x.t===stamp()).map(x=>x.id).sort();
 [span,pos]=save;
 if(distinct.size!==summary.count||pending.join()!==summary.pending.map(x=>x.id).sort().join()||fresh.join()!==(summary.new?.refs||[]).map(x=>x.id).sort().join())throw Error('Silver advisory mismatch');
 $('weekRange').textContent=weekTitle();
 $('silverShell').hidden=false;
 render();ready=true;lastPin=pin;failedLoad=false;health();
 }catch(err){if(seq===latestRequest){showError();console.error(err)}}
}
function weekTitle(){return dt(DATA.week,'date')+' – '+dt(DATA.week+5760,'date')+' '+new Date((DATA.week+5760)*60000).getUTCFullYear()}
function health(){
 if(!DATA||failedLoad)return;
 const age=Date.now()/1000-DATA.at;
 tip(age>1500||age< -60?'Delayed or market closed · last M15 close '+dt(C[end][1])+' EAT. Historical readings only.':'');
 if(ready)original();
}
'use strict';
const $=id=>root.getElementById(id),modal=$('dialog'),svg=id=>'<svg aria-hidden="true"><use href="#ico-'+id+'"/></svg>',num=(x,n=3)=>Number(x).toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n}),usd=x=>'$'+num(x),sn=(x,n=2)=>(x>=0?'+':'−')+num(Math.abs(x),n),tone=x=>x>0?'up':x<0?'dn':'muted',tag=(a,c='')=>'<span class="tag '+c+'">'+a+'</span>',check=(a,b,c='')=>'<div class="checks"><span>'+a+'</span><b class="'+c+'">'+b+'</b></div>',day=t=>new Date((t+180-DATA.offset/60)*60000),dt=(t,style='full')=>{let d=day(t),h=d.toISOString().slice(11,16),label=d.toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short'});return style=='hm'?h:style=='date'?label:label+' '+h},dateB=t=>Math.floor(t/1440),charts=['M15','M30','H1','H4','D1','W1','MN1'];
const label=f=>f=='MN1'?'MN':f,latest=()=>pos===end,stamp=()=>C[pos][1],series=f=>DATA.ts[f].filter(k=>k[1]<=stamp()),last=f=>series(f).at(-1),bid=()=>latest()?DATA.bid:C[pos][5],map=()=>DATA.levels[span],find=id=>map().find(v=>v.id===id),rad=r=>r.k==='hard'?.030:.005;
let userFocus=false,tf='M15',focus=null,span=2,group='Near',count=76,showAll=false,timer=null,selectEvent=null,zoomFit=false;
const layersOn={day:true,hard:true,pivot:true,marks:true},visible=[true,true,true],eClr=['#efb55f','#6ea8ff','#af91ec'],clr=['#37ccaa','#f37c78'];
const order=s=>s===1?'Bullish':s===-1?'Bearish':'Mixed',ordClass=s=>s===1?'up':s===-1?'dn':'gold';
function source(r){return r.k=='hard'?'Historical '+r.role.toLowerCase():r.k=='pivot'?'Weekly pivot':r.nd&&r.nw?(r.nd+r.nw>2?'Mixed D1 + W1':'D1 + W1'):r.nd?(r.nd>1?r.nd+' daily levels':'Daily '+r.src[0][2]):r.nw>1?r.nw+' weekly levels':'Weekly '+r.src[0][2]}
const code=r=>r.pv||(r.k=='hard'?'H1':r.nd&&r.nw?'D/W':r.nd?'D1':'W1');
const title=r=>r.pv?(r.k=='map'?source(r)+' + '+r.pv:({P:'Central pivot'}[r.pv]||'Weekly '+(r.pv[0]=='S'?'support ':'resistance ')+r.pv[1])):source(r);
const caption=r=>r.pv&&r.k==='map'?r.pv+' · '+source(r):source(r);
const showPrice=r=>r.pp??r.p;
function cohort(r){if(r.k!=='map'||r.nd>2&&!r.nw||!r.nd&&r.nw>1)return '';return !r.nw?'Daily':!r.nd?'Weekly':r.nd+r.nw===2?'Daily + weekly':'Multiple daily + weekly'}
function priority(r){
 if(!r.pv||!cohort(r)||span!==2)return '';
 const n=stats.filter(x=>x[1]===cohort(r)&&x[2]===r.pv).reduce((sum,x)=>sum+x[3],0);
 return n?n+' prior '+(n===1?'case':'cases'):'No prior cases'
}
function assess(e){
 let r=find(e.id),a=C[e.i],b=C[e.i+1],bar=b&&pos>e.i&&dateB(a[0])==dateB(b[0]),gap=rad(r),k=x=>x[5]>r.p+gap+.00001?1:x[5]<r.p-gap-.00001?-1:0,d1=k(a),d2=bar?k(b):0,dir=d1==d2?d1:0;
 let x=bar?b:a,depth=Math.abs(x[5]-r.p)/e.atr,depthOK=depth>=.5-1e-7,aligned=dir&&x[10]==dir,pass=!!(bar&&dir&&depthOK&&aligned),type=dir?(dir==e.side?'Rejection':'Breakout'):'Split closes',state=!bar?(pos===e.i?'First close':'Session ended'):!dir?'No pair':!depthOK?'Shallow':!aligned?'EMA pending':(dir>0?'BUY':'SELL')+' · '+type;
 let wait=null,lost=false;
 if(bar&&dir&&depthOK&&!aligned){
  for(let h=e.i+2;h<=pos&&dateB(C[h][0])===dateB(a[0]);h++){
   if(k(C[h])!==dir){lost=true;break}
   if(C[h][10]===dir){wait=C[h];break}
  }
 }
 let pre=DATA.ts.M15[DATA.ts.M15.length-DATA.n+e.i-1],cross=(pre[5]-pre[6])*e.side<=0&&(x[5]-x[6])*e.side>0,shrink=Math.abs(x[6]-x[7])<Math.abs(pre[6]-pre[7]),early=shrink&&cross&&pre[10]==-e.side;
 const pending=state==='EMA pending';
 const label=wait?(dir>0?'BUY':'SELL')+' · Delayed '+type.toLowerCase():pending&&lost?'Edge lost':pending&&dateB(C[pos][1])!==dateB(a[0])?'Expired':state;
 return {...e,r,a,x,bar,dir,pass:!!(pass||wait),depth,depthOK,type,state:label,aligned,wait,early,shrink,pre,t:(wait||x)[1]};
}
const events=()=>DATA.events[span].filter(e=>e.i<=pos).map(assess).reverse();
const selected=()=>events().find(e=>e.id==focus&&(selectEvent===null||e.i===selectEvent));
function quote(){
 const b=bid(),rows=C.slice(0,pos+1),close=DATA.prev[2],ch=b-close;
 $('when').innerHTML=svg('clock')+(latest()?dt((DATA.tick+DATA.offset)/60)+' EAT · M15 snapshot':dt(stamp())+' EAT · Replay');
 $('quote').innerHTML='<div class="instrument"><svg class="baricon" viewBox="0 0 48 48"><defs><linearGradient id="metal"><stop stop-color="#f3f9ff"/><stop offset="1" stop-color="#819eb9"/></linearGradient></defs><rect x="1" y="1" width="46" height="46" rx="13" fill="#192635" stroke="#59718b"/><path fill="url(#metal)" d="M19 13h10l4 9H15zM10 25h11l2 9H7zm17 0h11l3 9H25z"/></svg><div><strong>XAGUSD</strong><small>Silver / US Dollar</small></div></div><div class="ticker"><span class="price">'+num(b)+'</span><div><div class="change '+tone(ch)+'">'+sn(ch)+' &nbsp; '+sn(100*ch/close,2)+'%</div><small>Since Friday close</small></div></div><div class="mini">'+[[latest()?'Ask':'M15 open',latest()?DATA.ask:C[pos][2]],['Week high',Math.max(...rows.map(v=>v[3]))],['Week low',Math.min(...rows.map(v=>v[4]))],['Weekly P',DATA.piv.P],['H1 ATR',last('H1')[9]]].map(z=>'<div class="kpi"><span>'+z[0]+'</span><b>'+num(z[1])+'</b></div>').join('')+'</div>';
}
function typePick(x){group=x;ladder()}
function ladder(){
 $('types').innerHTML=['Near','Pivots','History','Focus'].map(g=>'<button class="'+(g===group?'on':'')+'" data-cmd="pick" data-arg="'+g+'">'+g+'</button>').join('');
 const x=bid();let levels=map().slice().sort((a,b)=>showPrice(b)-showPrice(a));
 if(group==='Near'){levels=[...levels.filter(r=>showPrice(r)>=x).slice(-4),...levels.filter(r=>showPrice(r)<x).slice(0,4)]}
 if(group==='Pivots')levels=levels.filter(r=>r.pv);
 if(group==='History')levels=levels.filter(r=>r.k=='hard');
 if(group==='Focus')levels=levels.filter(r=>r.pv&&r.k==='map');
 let mark=false,spot='<div class="bidmark"><span>'+(latest()?'BID':'M15')+'</span><span class="mono">'+num(x)+'</span></div>';
 $('stack').innerHTML=levels.map(r=>{let sep='';if(!mark&&showPrice(r)<x){sep=spot;mark=true}
 let co=r.pv&&r.k=='map'?'var(--gold)':r.pv?'var(--blue)':r.k=='hard'?'var(--purple)':r.p>x?'var(--dn)':'var(--up)';
 return sep+'<button class="lr '+(r.id===focus?'chosen':'')+'" data-cmd="level" data-arg="'+r.id+'" title="Inspect '+title(r)+'"><span class="code" style="--c:'+co+'">'+code(r)+'</span><span><span class="lprice">'+num(showPrice(r))+'</span><span class="source">'+(group=='History'?r.held+' / '+r.tests+' held':r.k=='pivot'?title(r):source(r))+'</span></span><span class="distance">'+sn(showPrice(r)-x)+'</span></button>'}).join('')+(!mark?spot:'')+(group=='Focus'?'<div class="subtext" style="padding:15px 10px">These are all the weekly pivots with a matching historical source in the $'+(.025*span).toFixed(3)+' map. Inspect a level for its study results.</div>':'');
 $('groupBtn').textContent='$'+(.025*span).toFixed(3)+' span';
}
function selectLevel(id){userFocus=true;focus=id;selectEvent=null;showAll=false;render();if(host.clientWidth<=600)root.querySelector('.decision').scrollIntoView({block:'nearest'})}
function switchSpan(){let old=find(focus);span=3-span;focus=(map().find(x=>x.pv&&x.pv===old.pv)||map().slice().sort((a,b)=>Math.abs(old.p-a.p)-Math.abs(old.p-b.p))[0]).id;selectEvent=null;render()}
function decision(){
 let r=find(focus),q=showPrice(r),a=bid(),e=selected(),f=last('M15'),h=last('H1'),delta=a-q,done=e&&e.t===stamp(),ve=Math.abs(f[6]-f[7])-Math.abs(series('M15').at(-2)[6]-series('M15').at(-2)[7]),both=delta*(f[5]-q)<0;
 let text=done&&e.pass?'Aligned':both?'Unconfirmed':Math.abs(delta)<=rad(r)?'At level':done&&!e.bar?'First close':e&&e.state=='EMA pending'?'Wait for EMA':'Monitor',co=done&&e.pass?tone(e.dir):'gold';
 let desc=e?.state==='EMA pending'?'The price test passed. Waiting for full M15 '+(e.dir===1?'BUY':'SELL')+' EMA order while closes hold the edge.':e?.wait&&done?'M15 alignment arrived after the second candle. The closing price held the same edge throughout the wait.':both?'The bid moved '+(delta<0?'below':'above')+' '+code(r)+'. The last M15 close was still '+(delta<0?'above':'below')+' at '+num(f[5])+'. Wait for completed candles.':done?(e.pass?'Two closes and aligned averages met the M15 rule. Check room to the next level.':!e.bar?'The first contact candle has closed. A second close is still needed.':e.state==='EMA pending'?'Two closes met the distance test. EMA order did not agree at the second close.':e.state==='Shallow'?'The second close did not reach half the pre-contact H1 ATR.':'The two closes did not finish outside the same edge.'):e?'The latest test at '+dt(e.t)+' ended with '+e.state.toLowerCase()+'. The level remains on the weekly map.':'No eligible contact by this time. Monitor a first touch after an approach from at least one H1 ATR away.';
 let side=done&&e.pass?e.dir:delta>0?1:-1;
 let next=map().filter(v=>v.id!==r.id&&(showPrice(v)-a)*side>.0050001).sort((u,v)=>Math.abs(showPrice(u)-a)-Math.abs(showPrice(v)-a))[0],room=next?Math.abs(showPrice(next)-a):null;
 const ref=priority(r),stateLabel=r.k=='pivot'?'Standalone pivot':r.k==='hard'?'Historical zone':source(r);
 const lastHit=e?(e.pass?e.state:e.state==='EMA pending'&&e.wait?'Later alignment':e.state):'No test';
 const heading=r.pv?code(r)+' · '+(r.k==='pivot'?'Weekly pivot':source(r)):caption(r);
 $('assessment').innerHTML='<div><div class="split"><span class="eyebrow">'+heading+'</span>'+tag(text,co)+'</div><div class="focusprice">'+num(q)+'<span class="'+tone(delta)+'">'+sn(delta)+' USD</span></div><p>'+stateLabel+(ref?' · '+ref:r.k=='hard'?' · '+r.held+'/'+r.tests+' held':r.k=='pivot'?' · No D1 / W1 match':' · '+(r.src?.length||0)+(r.src?.length===1?' reference':' references'))+'</p></div><div class="infoBox"><h3>'+((done&&e.pass)?e.state:both?'Price crossed between closes':Math.abs(delta)<=rad(r)?'Testing the area':(latest()?'Bid ':'Close ')+(delta>0?'above ':'below ')+num(q))+'</h3><p>'+desc+'</p></div><div class="checklist"><div class="eyebrow">Latest closed candles</div>'+check('M15 order',order(f[10])+' · '+f[11]+' bars',ordClass(f[10]))+check('EMA 10 / 20 gap',num(Math.abs(f[6]-f[7]))+' '+(ve>0?'↑ Wider':'↓ Tighter'))+check('M30 fast pair',last('M30')[6]>last('M30')[7]?'10 above 20':'10 below 20')+check('H1 / H4',order(h[10])+' / '+order(last('H4')[10]))+check('Last test',lastHit,e&&e.pass?tone(e.dir):'gold')+'</div><div class="hr"></div><div class="room"><div class="split"><span class="eyebrow">'+(side>0?'Next level above':'Next level below')+'</span><b class="mono">'+(next?num(showPrice(next)):'—')+'</b></div><div class="meter"><i style="width:'+(next?Math.min(100,room/h[9]*50):0)+'%"></i></div>'+check('Room from '+(latest()?'bid':'close'),next?usd(room)+' · '+num(room/h[9],2)+' ATR':'Outside map')+'</div><button class="cta" data-cmd="inspect">Level details '+svg('arrow')+'</button>';
}
function strip(){
 $('strip').innerHTML=['W1','D1','H4','H1','M30','M15'].map(f=>{const a=series(f).slice(-26),u=a.at(-1),seq=a.map(v=>v[5]),lo=Math.min(...seq),hi=Math.max(...seq),pts=seq.map((y,i)=>[i*180/(seq.length-1),32-28*(y-lo)/(hi-lo||1)].join(',')).join(' '),co=u[10]==1?clr[0]:u[10]==-1?clr[1]:'#d6b375',g=Math.abs(u[6]-u[7])>Math.abs(a.at(-2)[6]-a.at(-2)[7]);
 return '<button class="tf" data-cmd="chart" data-arg="'+f+'"><div class="split"><b>'+f+'</b><span class="'+ordClass(u[10])+'">'+order(u[10])+'</span></div><svg class="spark" viewBox="0 0 180 36" preserveAspectRatio="none"><defs><linearGradient id="s'+f+'" x2="0" y2="1"><stop stop-color="'+co+'" stop-opacity=".22"/><stop offset="1" stop-color="'+co+'" stop-opacity=".01"/></linearGradient></defs><polygon points="0,36 '+pts+' 180,36" fill="url(#s'+f+')"/><polyline points="'+pts+'" stroke="'+co+'" stroke-width="1.6" fill="none" vector-effect="non-scaling-stroke"/></svg><small>'+u[11]+' bars · Gap '+(g?'widening':'narrowing')+'</small></button>'}).join('')
}
function original(){
 const hits=events().filter(e=>e.pass).sort((a,b)=>b.t-a.t);
 const fresh=hits.filter(v=>v.t===stamp()),pending=events().filter(e=>e.state==='EMA pending');
 const latestHit=hits[0],delayed=failedLoad||Date.now()/1000-DATA.at>1500||Date.now()/1000<DATA.at-60;
 const status=!latest()?'Replay':delayed?'Stale':span===1?'Study only':fresh.length?(fresh[0].dir>0?'BUY':'SELL'):pending.length?'EMA pending':'No new signal';
 $('prod').textContent='M15 · '+status;
 $('version').textContent=span===2?'$0.050 production':'$0.025 study';
 $('resultLine').textContent=(!latest()?'Replay · ':delayed?'Stale data · ':span===1?'Study only · ':'')+dt(stamp())+' EAT   /   '+(fresh.length?fresh.map(v=>v.state+' at '+num(v.r.p)).join(' · '):pending.length?'Waiting for M15 alignment   '+pending.map(v=>(v.dir===1?'BUY ':'SELL ')+num(v.r.p)).join(' / '):'No new M15 level signal');
 let line='<div class="valuepair"><span>At selected close</span>'+tag(status,'gold')+'</div>';
 if(latestHit){
  const a=latestHit,x=a.wait||a.x,when=a.t*60-DATA.offset,results=DATA.delivery||{};
  const note=span!==2?'Study only':!DATA.since||when<=DATA.since?'Before activation':results[when]==='accepted'?'SMTP accepted':results[when]==='review'?'Delivery under review':'No delivery recorded';
  const match=hits.filter(e=>e.t===a.t&&e.dir===a.dir);
  line+='<div class="infoBox"><h3>Last M15 signal · '+(a.dir>0?'BUY':'SELL')+' '+num(x[5])+'</h3><p>'+dt(a.t)+' EAT · '+(match.some(v=>v.wait)?'Delayed alignment':'Second close')+'</p></div>'+check('Levels',match.map(v=>num(v.r.p)).join(' / '))+check('Email',note);
  let i=C.findIndex(z=>z[1]===a.t),f=C.slice(i+1,Math.min(pos+1,i+13)).filter(z=>dateB(z[0])===dateB(x[0]));
  if(f.length){
   const best=Math.max(0,...f.map(v=>a.dir>0?v[3]-x[5]:x[5]-v[4])),worst=Math.min(0,...f.map(v=>a.dir>0?v[4]-x[5]:x[5]-v[3]));
   line+=check('After '+f.length+' / 12 closes',sn(a.dir*(f.at(-1)[5]-x[5])))+check('Best / worst',sn(best)+' / '+sn(worst));
  }
 }else line+='<p>No aligned signals in this week’s replay so far.</p>';
 $('originalBody').innerHTML=line+'<div class="hr"></div><p>Alerts use the $0.050 map. A single email covers levels that qualify together. Historical tests are shown for comparison. The H1 model is separate.</p><div class="action"><button data-cmd="h1">Show H1 monitor</button></div>';
}
function chooseTF(f){tf=f;count=f==='M15'?76:f==='MN1'?42:62;zoomFit=false;draw()}
function zoom(way){zoomFit=false;count=Math.max(18,Math.min(Math.round(count*(way>0?1.32:.75)),series(tf).length));draw()}
function fit(){tf='M15';count=Math.max(30,pos+3);zoomFit=true;draw()}
function maximize(){host.toggleAttribute('data-expanded',$('panelChart').classList.toggle('expanded'));requestAnimationFrame(draw)}
function toggleEMA(i){visible[i]=!visible[i];draw()}
function bartext(r){$('ohlc').innerHTML='<span>'+dt(r[0],['MN1','W1','D1'].includes(tf)?'date':'full')+'</span>'+['O','H','L','C'].map((l,i)=>'<span>'+l+' <b class="'+(i===3?tone(r[5]-r[2]):'')+'">'+num(r[2+i])+'</b></span>').join('')}
function draw(){
 $('cursor').style.display='none';let area=$('chart'),W=area.clientWidth,H=area.clientHeight;if(!W||!H)return;
 $('frames').innerHTML=frames.map(x=>'<button class="'+(x==tf?'on':'')+'" data-cmd="tf" data-arg="'+x+'">'+label(x)+'</button>').join('');
 let all=series(tf);const R=all.slice(-(zoomFit?Math.max(30,pos+3):count)),n=R.length,cur=R.at(-1);
 $('ema').innerHTML=[10,20,50].map((p,i)=>'<button title="Toggle EMA'+p+'" class="'+(visible[i]?'':'off')+'" data-cmd="ema" data-arg="'+i+'" style="--c:'+eClr[i]+'"><i></i>EMA'+p+' <b>'+num(cur[6+i])+'</b></button>').join('');
 bartext(cur);$('bars').textContent=n+' bars · '+(tf==='W1'||tf==='MN1'||tf==='D1'?'Broker dates':'EAT');
 const left=8,top=15,right=W-78,bottom=H-28,step=(right-left)/(n+2.5),barw=Math.max(1.3,Math.min(step*.66,13)),x=i=>left+(i+.6)*step;
 let mx=Math.max(...R.map(v=>v[3]),bid()),mn=Math.min(...R.map(v=>v[4]),bid());
 const r=find(focus),f=showPrice(r),span0=mx-mn||1,far=f>mx+.35*span0||f<mn-.35*span0;
 if(!far){mx=Math.max(mx,f);mn=Math.min(mn,f)}
 let extra=.09*(mx-mn);mx+=extra;mn-=extra;
 const y=q=>top+(mx-q)/(mx-mn)*(bottom-top),fmt=t=>+t.toFixed(2),font='Plex, monospace';
 const ln=(x,y,X,Y,co,w=1,dash='')=>'<line x1="'+fmt(x)+'" y1="'+fmt(y)+'" x2="'+fmt(X)+'" y2="'+fmt(Y)+'" stroke="'+co+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>',tx=(x,y,t,co='#8395ac',anchor='start',size=10.5)=>'<text x="'+fmt(x)+'" y="'+fmt(y)+'" fill="'+co+'" text-anchor="'+anchor+'" font-size="'+size+'" font-family="'+font+'">'+t+'</text>',rect=(x,y,w,h,c,r=0)=>'<rect x="'+fmt(x)+'" y="'+fmt(y)+'" width="'+fmt(w)+'" height="'+fmt(h)+'" rx="'+r+'" fill="'+c+'"/>';
 let grid='',levels='',marks='',candle='',ma='',axis='',notes='';
 const interval=[.001,.002,.005,.01,.02,.025,.05,.1,.2,.25,.5,1,2,2.5,5,10,20,25,40,50,100,150,200,300,400,500,750,1000].find(v=>v>=(mx-mn)/7.8)||1000;
 const lastY=y(bid()),ys=[lastY];
 let lines=map().filter(l=>l.id===focus||(l.pv?layersOn.pivot:l.k==='hard'?layersOn.hard:layersOn.day)).filter(l=>showPrice(l)>mn&&showPrice(l)<mx).sort((a,b)=>Number(b.id===focus)-Number(a.id===focus)||Number(!!b.pv)-Number(!!a.pv)||Number(b.k==='hard')-Number(a.k==='hard')||Math.abs(showPrice(a)-bid())-Math.abs(showPrice(b)-bid()));
 let used=[];
 for(let l of lines){
  const p=showPrice(l),h=y(p),sel=l.id===focus,co=sel?'#edc379':l.pv?'#84baff':l.k==='hard'?'#ac95ea':p>bid()?'#e77c7f':'#40c6aa';
  if(used.length>=(W<520?3:5)||used.some(v=>Math.abs(v-h)<34)||(!sel&&Math.abs(lastY-h)<17))continue;
  used.push(h);
  let ya=y(l.b+.005),yb=y(l.a-.005);
  levels+=rect(left,ya,right-left,Math.max(yb-ya,3),co+(sel?'20':'10'))+ln(left,h,right,h,co+(sel?'df':'96'),sel?1.15:.9,sel?'6 3':'3 5');
  let txt=code(l)+'  '+num(p);
  let py=Math.max(12,Math.min(bottom-10,h));
  notes+=rect(left+1,py-9,txt.length*6.45+13,18,sel?'#493c27':'#1b2835',3)+tx(left+7,py+3.5,txt,co,'start',10.5);
  ys.push(h)
 }
 for(let j=Math.ceil(mn/interval);j<=Math.floor(mx/interval);j++){
  let h=y(j*interval);grid+=ln(left,h,right,h,'#24303c',.8);
  if(!ys.some(z=>Math.abs(h-z)<13))axis+=tx(right+9,h+3.5,num(j*interval))
 }
 const every=Math.max(2,Math.ceil(n/(W<480?3:6)));
 for(let j=0;j<n;j++){
  let [t,,o,hi,lo,c]=R[j],X=x(j),co=c>=o?clr[0]:clr[1],newDay=j>0&&dateB(t)!==dateB(R[j-1][0])&&tf[0]!=='D'&&tf!=='W1'&&tf!=='MN1';
  if((n-j-1)%every===0&&X>34&&X<right-15){
   const stamp=dt(t,['D1','W1','MN1'].includes(tf)||n>132||tf==='H4'?'date':'hm');
   let ttxt=tf==='MN1'?new Date(t*60000).toISOString().slice(0,7):['M15','M30','H1','H4'].includes(tf)&&(n>132||tf==='H4'||tf==='H1'&&n>=50)?(tf==='H4'&&n>=80?stamp:dt(t).replace(/ [A-Za-z]{3} /,' ')):stamp;
   grid+=ln(X,top,X,bottom,'#202b36',.8);axis+=tx(X,bottom+19,ttxt,undefined,'middle',10)
  }
  if(newDay&&tf!=='H4'&&n<160)grid+=ln(X-step/2,top,X-step/2,bottom,'#425163',1,'3 4');
  candle+=ln(X,y(hi),X,y(lo),co,Math.min(1.3,barw))+rect(X-barw/2,Math.min(y(o),y(c)),barw,Math.max(1,Math.abs(y(c)-y(o))),co,.45);
 }
 if(layersOn.marks&&tf==='M15'){
  let usedIndices=new Set();
  for(const ev of events().filter(e=>e.pass||e.id===focus)){
   let j=R.findIndex(k=>k[1]===ev.t);if(j<0||usedIndices.has(j))continue;usedIndices.add(j);
   let X=x(j),Y=ev.pass&&ev.dir<0?y(R[j][3])-9:y(R[j][4])+9;
   if(ev.pass)marks+='<path transform="translate('+X+','+Y+') scale(1,'+ev.dir+')" d="M0 -5l5 8H-5Z" fill="'+(ev.dir>0?clr[0]:clr[1])+'" stroke="#111923"/>';
   else marks+='<circle cx="'+X+'" cy="'+Y+'" r="3.4" fill="#111923" stroke="#f3c06c" stroke-width="1.5"/>';
  }
 }
 for(let i=2;i>=0;i--)if(visible[i]){
  ma+='<polyline fill="none" stroke="'+eClr[i]+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6" points="'+R.map((z,j)=>fmt(x(j))+','+fmt(y(z[6+i]))).join(' ')+'"/>';
 }
 const bg=bid()>=cur[2]?clr[0]:clr[1];
 axis+=ln(left,lastY,right,lastY,bg,.9,'2 4')+rect(right+1,lastY-11,75,22,bg,4)+tx(right+38,lastY+4,num(bid()),'#101821','middle',11.5);
 area.setAttribute('viewBox','0 0 '+W+' '+H);area.innerHTML='<defs><clipPath id="plotclip">'+rect(left,top-5,right-left,bottom-top+10,'white')+'</clipPath></defs>'+grid+ln(left,bottom,right,bottom,'#2e3d50')+'<g clip-path="url(#plotclip)">'+levels+candle+ma+marks+'</g>'+axis+notes;
 $('chartBadge').textContent=far?(f>mx?'↑ ':'↓ ')+code(r)+' '+num(f)+' outside chart':'';
 area.onpointermove=ev=>{
  let box=area.getBoundingClientRect(),j=Math.min(n-1,Math.max(0,Math.round((ev.clientX-box.left-left)/step-.6))),xx=x(j),yy=ev.clientY-box.top;
  if(yy>bottom||yy<top){area.onpointerleave();return}
  let q=mx-(yy-top)/(bottom-top)*(mx-mn);bartext(R[j]);
  $('cursor').style.display='block';$('cursor').innerHTML='<i style="height:'+(bottom-top)+'px;top:'+top+'px;left:'+xx+'px;border-left:1px dashed #b2c1d5"></i><i style="top:'+yy+'px;left:8px;width:'+(right-8)+'px;border-top:1px dashed #b2c1d5"></i><span style="top:'+(yy-11)+'px;right:1px">'+num(q)+'</span><span style="left:'+Math.min(right-101,Math.max(0,xx-46))+'px;bottom:1px">'+dt(R[j][0])+'</span>';
 };area.onpointerleave=()=>{$('cursor').style.display='none';bartext(cur)};area.onpointerleave();
}
function journal(){
 let type=$('eventFilter').value,ev=events(),pass=ev.filter(e=>e.pass),filtered=ev.filter(e=>type==='all'||type==='qual'&&e.pass||type==='pivot'&&!!e.r.pv||type==='hard'&&e.r.k==='hard'||type==='focus'&&e.id===focus);
 $('records').textContent=ev.length+' tests · '+pass.length+' aligned level signals at '+new Set(pass.map(e=>e.t)).size+' distinct M15 times';
 $('log').innerHTML=filtered.length?'<table><thead><tr><th>Decision</th><th>Level</th><th>Approach</th><th>Depth</th><th>Result</th><th>Review</th></tr></thead><tbody>'+filtered.slice(0,showAll?undefined:5).map(e=>'<tr><td>'+dt(e.t)+'</td><td class="numeric">'+code(e.r)+' '+num(e.r.p)+'</td><td>'+(e.side>0?'From above':'From below')+'</td><td class="numeric">'+num(e.depth)+'×</td><td class="'+(e.pass?tone(e.dir):'muted')+'">'+e.state+'</td><td><button data-cmd="review" data-arg="' + e.id + '" data-index="'+e.i+'">Replay ↗</button></td></tr>').join('')+'</tbody></table>':'<p style="padding:20px">No matching tests by this time.</p>';
 $('more').textContent=showAll?'Show fewer':'Show all '+filtered.length+' tests';$('more').disabled=filtered.length<=5;
}
function moreLog(){showAll=!showAll;journal()}
function review(id,i){
 let e=events().find(e=>e.id===id&&e.i===i);if(!e)return;
 modal.close();focus=id;selectEvent=i;tf='M15';count=55;zoomFit=false;group='Near';go(e.wait?C.indexOf(e.wait):e.i+(e.bar?1:0));jump('panelChart')
}
function jump(id){$(id).scrollIntoView({behavior:'smooth',block:'start'})}
function halt(){clearInterval(timer);timer=null;$('play').innerHTML=svg('play')}
function go(i,keep=false){if(!keep)halt();pos=Math.max(0,Math.min(i,end));if(selectEvent!==null&&selectEvent>pos)selectEvent=null;render()}
function step(n){go(pos+n)}
function play(){if(timer){halt();return}if(latest())go(0);$('play').innerHTML=svg('pause');timer=setInterval(()=>{go(pos+1,true);if(latest())halt()},600)}
function resetReplay(){selectEvent=null;go(end)}
function home(){if($('panelChart').classList.contains('expanded'))maximize();window.scrollTo({top:0,behavior:'smooth'});span=2;focus=map().find(r=>r.pv==='S1').id;tf='M15';group='Near';count=76;showAll=false;zoomFit=false;$('eventFilter').value='all';resetReplay()}
function timeline(){
 $('slider').max=end;$('slider').value=pos;$('slider').style.background='linear-gradient(to right,var(--gold) '+100*pos/Math.max(1,end)+'%,#344355 '+100*pos/Math.max(1,end)+'%)';$('clockline').textContent=dt(stamp())+' EAT';$('prev').disabled=!pos;$('nextStep').disabled=pos===end;
 $('days').innerHTML=['Mon','Tue','Wed','Thu','Fri'].map((n,i)=>{let d=DATA.week+i*1440,j=C.findLastIndex(c=>dateB(c[0])===dateB(d));return '<button '+(j<0?'disabled':'data-cmd="day" data-arg="'+j+'"')+' class="'+(dateB(C[pos][0])===dateB(d)?'on':'')+'">'+n+' '+new Date(d*60000).getUTCDate()+'</button>'}).join('')
}
function render(){quote();timeline();ladder();decision();strip();journal();original();draw()}
function popup(title,body){halt();$('mTitle').textContent=title;$('mBody').innerHTML=body;if(!modal.open)modal.showModal();modal.scrollTop=0}
modal.addEventListener('click',ev=>{if(ev.target===modal){let b=modal.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)modal.close()}});
function layers(){
 popup("Chart overlays",'<p>Choose which levels to draw. The selected reference stays visible when it falls within range.</p>'+Object.entries({day:'Previous daily and weekly prices',hard:'Historical rejection zones',pivot:'Weekly pivot lines',marks:'M15 test markers'}).map(([k,v])=>'<label class="option"><input type="checkbox" '+(layersOn[k]?'checked':'')+' data-layer="'+k+'">'+v+'</label>').join('')+'<p>A gold ring marks a selected test. An up or down triangle marks an aligned M15 signal. Click an EMA in the chart legend to hide or show it.</p><button class="cta" data-cmd="close">Done</button>')
}
function openMap(){popup('Weekly map · '+weekTitle(),'<div class="filterline"><select id="maptype"><option value="all">All references</option><option value="pivot">Weekly pivots</option><option value="combo">Converging pivots</option><option value="history">Historical zones</option><option value="day">Daily sources</option><option value="week">Weekly sources</option></select><button class="textbtn" id="widthbtn" data-cmd="width"></button></div><div id="mapgrid"></div>');fillMap()}
function fillMap(){
 let key=$('maptype').value,x=bid(),a=map().filter(r=>key=='all'||key=='pivot'&&r.pv||key=='combo'&&r.pv&&r.k=='map'||key=='history'&&r.k=='hard'||key=='day'&&r.nd||key=='week'&&r.nw);
 $('widthbtn').textContent='$'+(.025*span).toFixed(3)+' grouping · Switch to $'+(.025*(3-span)).toFixed(3);
 $('mapgrid').innerHTML='<p>'+a.length+' references · Prior week close '+usd(DATA.prev[2])+'. The prior trading-day close is '+usd(last('D1')[5])+'. This daily update is shown separately from the frozen map.</p><div class="scroll"><table><thead><tr><th>Price</th><th>Source</th><th>Range</th><th>Study</th><th>Tests</th></tr></thead><tbody>'+a.map(r=>'<tr><td><button data-cmd="inspectLevel" data-arg="'+r.id+'">'+num(showPrice(r))+' ↗</button></td><td>'+caption(r)+'</td><td>'+(r.b-r.a>.0005?num(r.a)+' – '+num(r.b):'Single price')+'</td><td>'+(priority(r)||'—')+'</td><td>'+events().filter(e=>e.id==r.id).length+'</td></tr>').join('')+'</tbody></table></div><p>Tap a price for its source candles and evidence. Counts refer to Silver breakouts in the 250-week study. Standalone pivots have no combined sample.</p>'
}
function inspect(){
 let r=find(focus),z=events().filter(e=>e.id===focus),p=showPrice(r),s=cohort(r),body='<p>'+title(r)+' · '+usd(p)+'</p>'+check('Reference for candle tests',usd(r.p))+check('Contact band',num(r.p-rad(r))+' – '+num(r.p+rad(r)))+check('Full source range',num(r.a)+' – '+num(r.b))+check('Current grouping','$'+(.025*span).toFixed(3)+' maximum span')+check('Distance from '+(latest()?'bid':'replay close'),sn(bid()-p)+' USD');
 if(r.src)body+='<h3>Source candles</h3>'+r.src.map(o=>check((o[0]=='D'?'Daily · ':'Weekly · ')+o[1]+' '+o[2],num(o[3]))).join('');
 if(r.k=='hard')body+='<h3>Original '+r.role.toLowerCase()+' evidence</h3>'+check('H1 holds',r.held+' / '+r.tests+' · '+num(100*r.held/r.tests,1)+'%')+check('Direct encounters',r.dh+' / '+r.direct)+check('Retests',r.rh+' / '+r.ret)+'<p>Provisional zone based on the original side before the week opened. Opposite-side tests can behave differently.</p>';
 if(r.pv){
  body+='<h3>Weekly pivot '+r.pv+'</h3>'+check('Pivot price',num(r.pp))+'<p>Prior high '+num(DATA.prev[0])+' · low '+num(DATA.prev[1])+' · close '+num(DATA.prev[2])+'</p>';
  if(s&&span===2){
   body+='<h3>250-week breakout research</h3>';
   for(let dir of ['BUY','SELL']){let x=DATA.stats.find(q=>q[0]===dir&&q[1]===s&&q[2]===r.pv);
    body+=check(dir+' · '+s,x?x[4]+'/'+x[3]+' first · '+num(x[5])+' ATR peak':'No complete cases')}
   body+='<p>First means reaching +1 ATR before −1 ATR in twelve M15 closes. Peak is the median best close. Samples are small. These results do not establish an entry edge.</p>'
  }else body+='<p>'+(r.k==='pivot'?'This pivot stands alone. No matching candle-based level fell within the grouping rule.':span===1?'The $0.025 grouping is exploratory. The earlier $0.050 results are kept separate.':'This group was outside the original combination study.')+'</p>';
 }
 body+='<h3>Eligible tests this week</h3>';
 if(!z.length)body+='<p>No eligible first contact at this point in the replay.</p>';
 for(let e of z){
  let pivot=e.r.p,back=e.side===1?'above':'below',side=e.dir==1?'BUY':'SELL';
  body+='<div class="infoBox" style="margin:10px 0"><div class="split"><b>'+dt(e.t)+' EAT</b>'+tag(e.state,e.pass?tone(e.dir):'gold')+'</div>'+check('Approach','From '+back)+check('First close',num(e.a[5]))+check('Second close',e.bar?num(e.x[5]):'Unavailable')+check('Depth vs 0.50 ATR',num(e.depth)+' ATR',e.depthOK?'up':'')+check('Frozen H1 ATR',num(e.atr))+check('EMA order',order(e.x[10]))+check('10 / 20 gap',e.shrink?'Contracting':'Flat or wider')+check('Reversal pattern',e.early?'EMA10 reclaimed':'Absent')+(e.wait?check('Later aligned close',dt(e.wait[1])+' · '+num(e.wait[5])):'');
  let entry=e.wait||e.x,begin=C.indexOf(entry)+1,extra=C.slice(begin,Math.min(begin+12,pos+1)).filter(v=>dateB(v[0])==dateB(e.a[0]));
  if(e.pass&&extra.length){let fwd=extra.map(v=>e.dir*(v[5]-entry[5])/e.atr),first=fwd.find(x=>Math.abs(x)>=1);
   body+=check('Subsequent closes',extra.length+' / 12')+check('Favourable peak',num(Math.max(0,...fwd))+' ATR')+check('First ±1 ATR',first===undefined?(extra.length===12?'Neither':'Pending'):first>0?'Favourable':'Adverse')+check('Change to last in window',sn(fwd.at(-1))+' ATR')}
  body+='<button class="textbtn" style="margin-top:10px" data-cmd="review" data-arg="' + r.id + '" data-index="'+e.i+'">Replay this test '+svg('arrow')+'</button></div>'
 }
 body+='<p>Later alignment is tracked while closes stay beyond the same edge. The first later aligned close is eligible if it is in the same session.</p><button class="cta" data-cmd="openMap">View full weekly map</button>';popup('Level details · '+code(r),body)
}
function guide(){popup('How to read Silver levels',`<p>MT5 XAGUSD.pro · AURUM M15 advisory · $0.050 production map. The $0.025 view is for exploration. Only the workstation sends alerts, once per eligible close. Silver H1 Watches are separate. The 050 and P12 studies remain record-only. No orders are placed.</p>
<h3>Prices and timing</h3><p>Quotes are from the indicated snapshot. Price bars use opening times. Replay and alert times correspond to completed candles in EAT with the verified broker offset. The weekly map uses the broker week. This page checks for updated publications automatically.</p>
<h3>Weekly map</h3><p>Before Monday, freeze 26 W1 candles and three calendar weeks of D1 candles. Include open, high, low, close and high-low midpoint. Assign shared W1 and D1 prices to D1. Group from low to high by total span. Each pivot may match one fitting group. The nearest observed price to the group midpoint before adding a pivot is the test reference, choosing the lower on a tie. The ladder displays the pivot price when present. $0.050 matches the backtest and $0.025 is an exploratory display. The map limits reference prices to $4.500 either side of Friday’s close plus all pivots.</p>
<p>Weekly P = (high + low + close) / 3. R1 = 2P − low and S1 = 2P − high. R2 and S2 add and subtract the prior range from P. R3 adds the range to R1 and S3 subtracts it from S1. Linked historical pivots form combination 5 only for the eligible source classes.</p>
<p>History marks H1 zones with at least ten prior tests and 60% holds on the original side, selected within $2.500 of Friday's close with $0.250 spacing. From December 2006, the first test per level and broker day requires the previous H1 close to be at least one prior ATR outside the zone. A hold closes back beyond the same edge. A retest follows a prior break from the other side. The historical H1 evidence is frozen through 18 December 2026. Relevant zones are selected again each week. Samples below 30 tests are provisional. No claim of current support or resistance is inferred from the earlier hold rate.</p>
<h3>Level monitor</h3><p>Allow $0.005 on either side of the representative price or beyond the $0.025 half-width of historical zones. A prior H1 close at least one H1 ATR outside an edge arms the first contact per level per broker day. A rejected approach ends on the original side. A breakout ends across the far edge. Both M15 closes must clear the same edge, and the second must finish at least 0.5 pre-contact H1 ATR from the reference. Require EMA10 &gt; EMA20 &gt; EMA50 for BUY or the reverse for SELL. Use only completed bars. A changing bid does not qualify a signal.</p>
<p>EMA10 reclaim is a separate clue when full incoming order was present, the absolute EMA10/20 gap contracts and price changes sides of EMA10. A later alignment is shown in level details until the close loses the edge. Several nearby levels may qualify at the same timestamp. The log counts them individually. The room meter looks from bid or replay close to the next mapped price more than $0.005 away on the displayed side, scaled to two current H1 ATR. ATR14 is a simple average of fourteen true ranges.</p>
<h3>Reading the chart</h3><p>The timeframe strip counts consecutive bars with the same EMA order, including mixed order. The gap compares the latest absolute 10/20 distance with the preceding one. Sparklines use 26 closes on independent scales. The selected level is gold. Use Layers to edit overlays and click an EMA to hide it. Use Fit week to inspect M15 action since Monday, and the replay slider to walk forward without displaying future candles. The daily close update is shown separately in the weekly map.</p>
<h3>Research limits</h3><p>The Silver replay covered 250 weeks from 28 February 2022 through 11 December 2026. Silver widths use 2.5% of the Gold distances, based on the median ratio of paired H1 ATRs. Results are descriptive. The combined pivot breakdown has 66 full breakout windows. In the wider sample with full three-hour windows and a next mapped level, 548 of 747 BUYs and 524 of 688 SELLs touched that level. The median change in the signal direction after three hours was +$0.010 for BUYs and −$0.018 for SELLs before costs. Touches can follow adverse moves. Room and maximum movement are underlying price distances without fees, execution or stops. The H1 model is independent.</p>`)}
const commands={
 openMap,guide,inspect,fit,play,moreLog,resetReplay,layers,maximize,switchSpan,home,
 close:()=>modal.close(),h1:openH1,update:()=>refreshLatest(),
 prev:()=>step(-1),next:()=>step(1),out:()=>zoom(1),in:()=>zoom(-1),
 width:()=>{switchSpan();fillMap()},jump:()=>jump('original'),
 journal:()=>jump('journal'),map:openMap,
 pick:x=>typePick(x),level:x=>selectLevel(x),tf:x=>chooseTF(x),
 inspectLevel:x=>{modal.close();selectLevel(x);inspect()},
 chart:x=>{chooseTF(x);jump('panelChart')},ema:x=>toggleEMA(Number(x)),
 day:x=>go(Number(x)),review:(x,j)=>review(x,Number(j))
};
root.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-cmd]');
 if(!b||b.disabled)return;
 const {cmd,arg,index}=b.dataset;
 if(Object.hasOwn(commands,cmd))commands[cmd](arg,index);
});
root.addEventListener('change',ev=>{
 const b=ev.target;
 if(b.id==='eventFilter')journal();
 if(b.id==='maptype')fillMap();
 if(b.dataset.layer&&Object.hasOwn(layersOn,b.dataset.layer)){
  layersOn[b.dataset.layer]=b.checked;draw();
 }
});
$('slider').addEventListener('input',ev=>go(Number(ev.target.value)));
window.addEventListener('keydown',e=>{
 if(!active||!ready||modal.open||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='Escape'&&$('panelChart').classList.contains('expanded')){maximize();return}
 if(!['INPUT','SELECT','BUTTON','TEXTAREA','A'].includes(e.composedPath()[0]?.tagName)&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();step(e.key==='ArrowRight'?1:-1);
 }
});
new ResizeObserver(()=>{if(active&&ready)draw()}).observe($('plot'));
setInterval(()=>{if(active&&ready&&!document.hidden)health()},60000);
function pause(){
 active=false;halt();modal.close();
 if($('panelChart').classList.contains('expanded'))maximize();
}
return {
 update:fetchSilver,pause,redraw:()=>{if(active&&ready)requestAnimationFrame(draw)},
 ready:()=>ready,action:x=>{if(active&&ready&&['map','journal','guide'].includes(x))commands[x]()}
};
}
