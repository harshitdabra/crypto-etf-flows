# Crypto ETF Tracker

Daily net flows of US spot Bitcoin and Ethereum ETFs. Flask API with a plain JavaScript front end that draws its own SVG charts, deployed on Vercel.

## Data

* `backend/data/flows_snapshot.json` holds daily totals from 1 December 2025 to 22 December 2026. Source: [Farside Investors](https://farside.co.uk). The app works with this alone.
* Set `COINMICO_API_KEY` to add newer days automatically. The key is free: https://docs.coinmico.com

Every page shows the last trading day it has data for. Periods such as "Last 7 Days" end on that day.

## Run it

```
pip install -r requirements.txt
python backend/app.py
```

Open http://localhost:5000

## Deploy

Push to GitHub. In Vercel, add `COINMICO_API_KEY` under Settings, Environment Variables, then redeploy.
