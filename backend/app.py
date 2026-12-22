import os
import sys

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BASE_DIR)
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from backend.api.data_processor import process_combined_flows, process_etf_flows
from backend.api.etf_client import get_flows

app = Flask(__name__, static_folder=os.path.join(PROJECT_ROOT, 'frontend'), static_url_path='')
CORS(app)


def _days(default):
    return min(max(request.args.get('days', default, type=int), 1), 365)


def _respond(payload, live):
    payload['source'] = 'Coinmico' if live else 'Farside Investors'
    response = jsonify(payload)
    # Vercel's CDN keeps the answer for an hour, and serves it while refreshing
    response.headers['Cache-Control'] = 'public, s-maxage=3600, stale-while-revalidate=86400'
    return response


@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')


@app.route('/bitcoin-etf')
def bitcoin_etf():
    return send_from_directory(app.static_folder, 'bitcoin-etf.html')


@app.route('/ethereum-etf')
def ethereum_etf():
    return send_from_directory(app.static_folder, 'ethereum-etf.html')


@app.route('/api/etf/combined')
def combined_flows():
    btc, btc_live = get_flows('bitcoin')
    eth, eth_live = get_flows('ethereum')
    return _respond(process_combined_flows(btc, eth, _days(7)), btc_live and eth_live)


@app.route('/api/etf/bitcoin/flows')
def bitcoin_flows():
    flows, live = get_flows('bitcoin')
    return _respond(process_etf_flows(flows, 'Bitcoin', _days(30)), live)


@app.route('/api/etf/ethereum/flows')
def ethereum_flows():
    flows, live = get_flows('ethereum')
    return _respond(process_etf_flows(flows, 'Ethereum', _days(30)), live)


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.getenv('PORT', 5000)))
