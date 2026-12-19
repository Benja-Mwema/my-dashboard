"""Generate static market data independently of application deploys."""
import hashlib, json, statistics, struct
from pathlib import Path

if __package__:
    from .delivery.scope import assert_eligible
else:
    from delivery.scope import assert_eligible

def digest(rows):
    if any(set(r) != {'time','open','high','low','close'} for r in rows):
        return None
    return hashlib.sha256(b''.join(struct.pack('>5d',*(r[k] for k in
        ('time','open','high','low','close'))) for r in rows)).hexdigest()

def encode(obj):
    return json.dumps(obj,separators=(',',':'),allow_nan=False).encode()

def generate(ctx,root,updates):
    files={}
    assets=ctx['assets']
    registry=json.loads((root/'assets.json').read_bytes())
    assert_eligible(root, registry)
    published=[a for a in registry['assets'] if a['status']=='published']
    if len(published)!=22: raise ValueError('Review market registry')
    ticks=[v['tick_native'] for v in assets.values() if v.get('tick_native')]
    reference=statistics.median(ticks) if ticks else 0
    for a in published:
        symbol=a['symbol']
        k='gold' if symbol=='XAUUSD.pro' else symbol.split('.')[0].lower()
        c=assets[k]
        if c['symbol']!=symbol: raise ValueError(k)
        rows=c.get('completed',[])
        preview={f:c.get(f) for f in ['symbol','timeframe','state','reason','source_warning']}
        preview['timeframe']=c.get('timeframe',a['timeframe'])
        preview['candles']=rows[-96:]
        rev=dict(meta={f:v for f,v in c.items() if f!='completed'},observed=c.get('observed_at_utc'),
                 count=len(rows),tail=rows[-2:],recentHash=digest(rows[-96:]),contextHash=digest(rows))
        if c.get('tick_native') and reference-c['tick_native']>=180:
            rev['delay']='Quote behind other markets. Last broker tick '+c['tick_label']+'. Check session and feed.'
        for kind,obj in [('recent',preview),('context',c)]:
            b=encode(obj)
            files[f'live/{k}-{kind}.json']=b
            rev[kind]=k+'-'+kind+'-'+hashlib.sha256(b).hexdigest()[:24]+'.json'
        files[f'live/{k}.json']=encode(rev)
        names=([a['snapshot']] if a.get('snapshot') else [])+[p.name for p in root.glob(k+'-*replay*.json')]
        if k=='gold': names.append('cluster-saved.json')
        if k=='ws30': names.append('ws30-intrabar.json')
        files[f'live/{k}-history.json']=encode({n:hashlib.sha256(updates[n] if n in updates else (root/n).read_bytes()).hexdigest() for n in names if (root/n).is_file()})
    return files

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    (root/'live').mkdir(exist_ok=True)
    for n,b in generate(json.loads((root/'market-context.json').read_bytes()),root,{}).items():
        (root/n).write_bytes(b)
