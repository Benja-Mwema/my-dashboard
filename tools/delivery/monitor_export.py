"""Compact monitor projection. Reads only existing published records and candles."""
import json
from pathlib import Path


def seed(rows):
    """Display EMA state immediately before the latest 96 closed candles."""
    if len(rows) < 346:
        return None
    state = [rows[0]['close']] * 3
    for bar in rows[1:-96]:
        for i, n in enumerate((10,20,50)):
            state[i] += 2/(n+1)*(bar['close']-state[i])
    return state


def project(files, ctx, published, root, updates):
    board = {}
    for asset in published:
        symbol = asset['symbol']
        key = 'gold' if symbol == 'XAUUSD.pro' else symbol.split('.')[0].lower()
        path = 'live/'+key+'.json'
        r = json.loads(files[path])
        m = r['meta']
        if m['symbol'] != symbol:
            raise ValueError('Wrong market')
        rows = ctx['assets'][key].get('completed', [])
        if rows[-2:] != r['tail']:
            raise ValueError('Different candle revisions')
        sig = r.get('signals') or dict(symbol=symbol.split('.')[0],watches=[],missing=['Alerts'])
        if sig['symbol']+'.pro' != symbol:
            raise ValueError('Wrong alert source')
        current = {}
        try:
            name = asset['snapshot']
            raw = updates[name] if name in updates else (Path(root)/name).read_bytes()
            current = json.loads(raw).get('current') or {}
            if not isinstance(current,dict):
                current = {}
        except (ValueError,TypeError,OSError,KeyError,AttributeError):
            pass
        board[key] = dict(
            s=sig['symbol'], tf=m.get('timeframe') or asset['timeframe'],
            b=m.get('bid'), a=m.get('ask'), t=r['observed'], tick=m.get('tick_label'),
            valid=m.get('state')=='VERIFIED_NATIVE_CONTEXT', delay=bool(r.get('delay') or m.get('source_warning')),
            prices=[x['close'] for x in rows[-20:]], seed=seed(rows),
            recent=r['recent'], recentHash=r['recentHash'], tail=r['tail'],count=r['count'],
            m={k:v for k,v in sig.items() if k!='overview'},
            state=current.get('state'), order=current.get('ema_order'), direction=current.get('direction'))
        if key in ('xagusd','audjpy','sp500','uk100','aex25','esp35','esx50','hsi50','smi20'):
            board[key]['structure'] = m.get('structure')
    # Reuse the root instrument manifest. No extra scheduled file or network poll.
    primary = json.loads(files['live/gold.json'])
    primary['monitor'] = dict(version=1, markets=board)
    files['live/gold.json'] = json.dumps(primary,separators=(',',':'),allow_nan=False).encode()
