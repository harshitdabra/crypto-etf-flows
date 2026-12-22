"""Daily net flows of US spot Bitcoin and Ethereum ETFs.

A saved snapshot ships with the app, so it always has data to show. If
COINMICO_API_KEY is set (free key, https://docs.coinmico.com), newer days are
added on top of it. If that call fails, the snapshot is used as it is.
"""
import json
import os
import time
from pathlib import Path

import requests

LIVE_URL = 'https://api.coinmico.com/v1/etf-flows/{asset}'
LIVE_ASSET = {'bitcoin': 'btc', 'ethereum': 'eth'}
CACHE_SECONDS = 3600

SNAPSHOT = json.loads((Path(__file__).resolve().parent.parent / 'data' / 'flows_snapshot.json').read_text())
_cache = {}


def _fetch_live(coin):
    key = os.getenv('COINMICO_API_KEY')
    if not key:
        return {}
    try:
        res = requests.get(
            LIVE_URL.format(asset=LIVE_ASSET[coin]),
            headers={'x-api-key': key},
            timeout=8,
        )
        res.raise_for_status()
        return {d['day']: d['net'] for d in res.json()['days'] if d.get('net') is not None}
    except (requests.RequestException, KeyError, TypeError, ValueError) as err:
        print(f'[WARN] Live {coin} flows unavailable, using snapshot: {type(err).__name__}')
        return {}


def get_flows(coin):
    """Return ({'YYYY-MM-DD': net_flow_usd}, is_live) for 'bitcoin' or 'ethereum'."""
    hit = _cache.get(coin)
    if hit and time.time() - hit[0] < CACHE_SECONDS:
        return hit[1], hit[2]
    live = _fetch_live(coin)
    flows = {**SNAPSHOT[coin], **live}
    _cache[coin] = (time.time(), flows, bool(live))
    return flows, bool(live)
