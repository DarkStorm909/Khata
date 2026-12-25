# Khata 🌾 کھاتا

A simple, mobile-first **Crop Price Calculator** for popular crops in **Pakistan**.
**Khata (کھاتا)** is the home view: it shows every saved calculation and its grand total.
Tap **Add Khata / کھاتا شامل کریں** to open the existing **Calculation / حساب** form and
add another record — all in Pakistani Rupees (Rs).

## Features
- 🌐 **English and Urdu sections** — use the buttons at the top to switch between a
  full English interface and a full Urdu interface. Urdu is right-to-left.
- ⚙️ **Settings / ترتیبات** — fix a rate for every crop in **per Kg** or **per Maund**.
  Choosing a crop uses its saved rate. Rates are stored locally on the device under
  `khata.crop-rates.v1`; existing Khata entries and their totals never change.
- 📋 **Custom selectors** — large, touch-friendly crop and unit pickers use crop icons,
  clear selected indicators, keyboard navigation, and a right-to-left Urdu layout instead
  of the phone's basic dropdown menu.
- 📒 **Khata / کھاتا home** — the default view shows all saved Khata details, per-item
  amounts, and the grand total. **Add Khata / کھاتا شامل کریں** opens **Calculation / حساب**.
- 🎤 **Optional voice notes** — record a calculation before saving, or add audio to an
  existing Khata entry. Large **Play Voice** and **Stop** buttons let you listen without
  replacing the recording; the old rerecording action and native audio menus are removed.
  Removing an unsaved recording asks for confirmation. Recordings are optional; Save Khata
  works without them. Audio is stored in the browser
  with its Khata record (IndexedDB), while the record details remain in localStorage.
  Microphone permission is requested only when recording.
- 🗑 **Confirmed, reversible deletion** — every deletion asks for confirmation first.
  Deleted calculations move into **Deleted Calculations** inside Khata (not a third main
  section), where they can be restored. They are kept for up to **30 days**; expired
  records and their audio are then permanently removed. Delete all uses the same flow.
- 🌾 **Calculation (حساب)** — pick a crop, enter weight and rate, get the total instantly.
  - Weight units: **Kg**, **Maund (40 kg / من)**, **Ton (1000 kg)**.
  - Rate units: **per Kg** or **per Maund**.
- ✂️ **Cut (کاٹ)** — enter a rupee deduction **per kg, per Maund, or per Ton** in the same
  Calculation. It uses the same **Weight** and **Rate**; see **Total Amount**, **Cut Amount**, and
  **Net Amount**. Leave the Cut rate blank for no deduction.
- 📒 **Khata ledger** — add several crops as line items, see per-item amounts and a
  **grand total**. Entries with Cut use the **Net Price**. Saved automatically in your
  browser and shared between both language sections. Soft-deleted entries and their audio
  remain available for restoration during the 30-day retention period.
- 🇵🇰 Pakistani-style number formatting (`1,23,456`) and PKR currency.
- ⚡ **Zero build step** — plain HTML/CSS/JS, deploys straight to Vercel as a static site.

## Popular crops included
Wheat (گندم), Rice (چاول), Sugarcane (گنّا), Cotton (کپاس), Maize (مکئی),
Barley (جو), Mustard (سرسوں), and Sunflower (سورج مکھی).

> Default rates are **illustrative** market estimates. Use **Settings / ترتیبات** to fix
> each crop’s rate, or edit the rate in an individual calculation. `1 Maund = 40 kg`,
> `1 Ton = 1000 kg`.

## Run locally
```bash
# any static file server works, e.g.:
python3 -m http.server 3000
# then open http://localhost:3000
```

## Android APK
The repository includes a Capacitor Android wrapper and a GitHub Actions build.
The workflow copies the same `index.html`, `app.js`, `crops.js`, `styles.css`, and
`assets/icon-only.svg` into the APK, so the Android app does not maintain a separate
copy of the web app. It also configures the microphone permissions required by voice
recording and keeps the Android version synchronized with `package.json`.

The launcher artwork is tracked in `assets/icon-only.svg`. The Android build generates
all launcher densities, adaptive-icon layers, and splash screens from that source;
Android's generated `android/` directory is intentionally not committed.

To build locally, install Node.js 22, Java 21, and the Android SDK, then run:
```bash
npm ci
npm run prepare:android
npx cap add android   # once per clean checkout
npm run android:build
```
The `android:build` script regenerates the launcher assets before compiling the APK.
The installable debug-signed APK is written to
`android/app/build/outputs/apk/debug/app-debug.apk`.
The GitHub Actions workflow uploads it as the `Khata-APK` artifact. The published
APK uses Android's debug signer; it is intended for direct installation, not as a
Play Store release-signed build.

## Deploy
Push to the connected branch — Vercel auto-detects this as a static site.
A `vercel.json` is included for static-site URL and caching settings.
