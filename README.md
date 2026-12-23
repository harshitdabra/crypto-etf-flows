# Crypto ETF Tracker

Daily net flows of US spot Bitcoin and Ethereum ETFs. Flask API with a plain JavaScript front end that draws its own SVG charts, deployed on Vercel.

## Data

* `backend/data/flows_snapshot.json` holds daily totals from 1 December 2025 to 22 December 2026. The app works with this alone.
* An optional API key adds newer days automatically. `backend/api/etf_client.py` shows the variable name.

Every page shows the last trading day it has data for. Periods such as "Last 7 Days" end on that day.

## Run it

```
pip install -r requirements.txt
python backend/app.py
```

Open http://localhost:5000

## Deploy

Push to GitHub. To use the optional key, add it in Vercel under Settings, Environment Variables, then redeploy.
