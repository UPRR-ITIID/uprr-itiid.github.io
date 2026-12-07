# UPRR App Store — storefront

Static frontend served by GitHub Pages (org site: `https://uprr-itiid.github.io`).
The FastAPI + SQLite backend runs on Fly.io: `https://uprr-appstore.fly.dev`.

`config.js` holds the API base URL (`window.__API__`). To repoint the frontend at a
different backend, edit that one file and push — no rebuild needed.

Source of truth for this build: `/mnt/Data/Projects/GitHub/Work/Uni/appstore/static/`.
