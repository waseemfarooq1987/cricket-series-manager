# Cricket Series Manager – Mobile Web App (starter build)

## Included
- Mobile-first scoring screen for 10-over matches
- Starter roster from the match discussed in chat:
  - NKN Tigers: Guddu, Arsh, Aman, Sonu, Javed, Qasim, Tahir, Yohan, Shahrukh, Nasir, Farhn
  - Jaipur Superkings: Sahil, Sohail, Ayan, Nadeem, Aarav, TT Bhai, Mahir, Wasim, Ejaj, Dabba
  - Dummy 1 and Dummy 2 added as placeholder players for bowling/scoring
- One confirmed historical result is listed: NKN Tigers 107 all out (9.1 overs), Jaipur Superkings 78/8 (10 overs), NKN Tigers won by 29 runs.
- New match scoring, batter/bowler figures, over summaries, series leaderboard, local save and optional Google Sheets snapshot sync.

## Run on a phone
This is a Progressive Web App starter. It must be hosted on HTTPS for service-worker/offline caching and Home Screen installation.
1. Create a GitHub repository (or any HTTPS static hosting).
2. Upload `index.html`, `manifest.webmanifest`, and `sw.js`.
3. Enable GitHub Pages (Settings → Pages → Deploy from branch), or use another HTTPS host.
4. Open the HTTPS URL in Chrome on Android → menu → Add to Home screen / Install app.
5. Open once while online. The app shell is cached; scoring data is stored in this browser's local storage.

## Google Sheets sync setup
1. Create a new Google Sheet.
2. Open Extensions → Apps Script.
3. Replace the editor contents with `Code.gs` from this folder.
4. Deploy → New deployment → Web app.
5. Execute as: Me. Who has access: Anyone (or your preferred permitted audience).
6. Copy the Web App URL ending in `/exec`.
7. In the app: Setup → Google Sheets sync → paste URL → Save sync URL.
8. Tap Sync now, or let the app sync after each scored delivery when online.

The Apps Script stores the latest complete app snapshot as JSON in the `AppData` sheet. This avoids duplicate delivery rows on repeat sync. The app's local browser storage remains the immediate source during scoring.

## Important limitations in this starter version
- This is a functional starter, not a production-grade multi-device live scoring system.
- Sync is one-way snapshot upload from this phone to Sheets; it does not yet download/merge changes from another phone.
- For safe offline use, keep the app open during a match; the service worker caches the app shell after first online visit.
- After a wicket or over, verify/select striker, non-striker and bowler before continuing. The starter UI intentionally leaves manual confirmation available.
- Historical match player run totals are used as roster context only. The old match's full ball-by-ball delivery log was not captured, so historic balls/bowling figures are not fabricated.
- Dummy 1 and Dummy 2 are placeholders. Assign them to the appropriate bowling team when you configure a match.
- This starter uses local browser storage. Clearing browser site data can remove unsynced local data; sync to Google Sheets regularly.
