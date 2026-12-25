# Khata 🌾 کھاتہ

A simple, mobile-first **Crop Price Calculator** for popular crops in **Pakistan**.
Calculate a crop’s price by entering its **weight** and **rate**, and keep a running
**Khata (ledger)** of multiple crop sales — all in Pakistani Rupees (Rs).

## Features
- 🌾 **Calculator (حساب)** — pick a crop, enter weight and rate, get the total instantly.
  - Weight units: **Kg**, **Maund (40 kg / من)**, **Ton (1000 kg)**.
  - Rate units: **per Kg** or **per Maund**.
- 📒 **Khata (کھاتہ / ledger)** — add several crops as line items, see per-item
  amounts and a **grand total**. Saved automatically in your browser (localStorage).
- 🇵🇰 Pakistani-style number formatting (`1,23,456`) and PKR currency.
- ⚡ **Zero build step** — plain HTML/CSS/JS, deploys straight to Vercel as a static site.

## Popular crops included
Wheat (گندم), Rice (چاول), Sugarcane (گنّا), Cotton (کپاس), Maize (مکئی),
Potato (آلو), Onion (پیاز), Tomato (ٹماٹر), Gram/Chickpea (چنا), Barley (جو),
Mustard (سرسوں), Sunflower (سورج مکھی), Cabbage (بند گوبھی), Brinjal (بینگن), Carrot (گاجر).

> Default rates are **illustrative** market estimates. Edit the rate in the app to
> match today’s mandi/market price. `1 Maund = 40 kg`, `1 Ton = 1000 kg`.

## Run locally
```bash
# any static file server works, e.g.:
python3 -m http.server 3000
# then open http://localhost:3000
```

## Deploy
Push to the connected branch — Vercel auto-detects this as a static site.
A `vercel.json` is included to pin the framework to "Static".
