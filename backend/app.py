import os
import sys

from flask import Flask, jsonify, redirect, request, send_from_directory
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


def _respond(payload):
    response = jsonify(payload)
    # Vercel's CDN keeps the answer for an hour, and serves it while refreshing
    response.headers['Cache-Control'] = 'public, s-maxage=3600, stale-while-revalidate=86400'
    return response


@app.route('/')
@app.route('/bitcoin-etf')
@app.route('/ethereum-etf')
def index():
    # One page serves all three: it reads the path to pick the funds
    return send_from_directory(app.static_folder, 'index.html')


@app.route('/<any("bitcoin-etf", "ethereum-etf"):page>.html')
@app.route('/<any("bitcoin-etf", "ethereum-etf"):page>/')
def old_address(page):
    return redirect(f'/{page}', code=301)


@app.route('/api/etf/combined')
def combined_flows():
    btc, _ = get_flows('bitcoin')
    eth, _ = get_flows('ethereum')
    return _respond(process_combined_flows(btc, eth, _days(7)))


@app.route('/api/etf/bitcoin/flows')
def bitcoin_flows():
    flows, _ = get_flows('bitcoin')
    return _respond(process_etf_flows(flows, 'Bitcoin', _days(30)))


@app.route('/api/etf/ethereum/flows')
def ethereum_flows():
    flows, _ = get_flows('ethereum')
    return _respond(process_etf_flows(flows, 'Ethereum', _days(30)))


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.getenv('PORT', 5000)))
