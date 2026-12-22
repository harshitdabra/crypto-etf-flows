from datetime import date, timedelta


def _window(flows, days, end):
    """Days inside the window that ends on the last trading day we have."""
    start = (date.fromisoformat(end) - timedelta(days=days)).isoformat()
    return {d: v for d, v in sorted(flows.items()) if start < d <= end}


def _date_range(dates):
    return f'{dates[0]} to {dates[-1]}'


def process_etf_flows(flows, coin, days):
    end = max(flows)
    window = _window(flows, days, end)
    return {
        'success': True,
        'coin': coin,
        'total_flow': sum(window.values()),
        'last_week': sum(_window(flows, 7, end).values()),
        'last_month': sum(_window(flows, 30, end).values()),
        'last_3_months': sum(_window(flows, 90, end).values()),
        'chart_data': [{'date': d, 'flow': v} for d, v in window.items()],
        'data_points': len(window),
        'date_range': _date_range(list(window)),
        'as_of': end,
    }


def process_combined_flows(btc, eth, days):
    # Stop at the last day both have, so one side never looks like a zero
    end = min(max(btc), max(eth))
    btc_window = _window(btc, days, end)
    eth_window = _window(eth, days, end)
    dates = sorted(set(btc_window) | set(eth_window))
    total_btc = sum(btc_window.values())
    total_eth = sum(eth_window.values())
    return {
        'success': True,
        'total_btc_flow': total_btc,
        'total_eth_flow': total_eth,
        'total_combined_flow': total_btc + total_eth,
        'chart_data': [
            {'date': d, 'btc_flow': btc_window.get(d, 0), 'eth_flow': eth_window.get(d, 0)}
            for d in dates
        ],
        'data_points': len(dates),
        'date_range': _date_range(dates),
        'as_of': end,
    }
