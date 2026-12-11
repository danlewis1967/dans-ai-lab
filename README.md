# Dan's AI Lab

Live site: https://dans-ai-lab.pages.dev

- `public/` – the website exactly as visitors get it
- `build/` – the scripts that make it (`python3 build/build.py`, then `python3 build/images.py` for pictures)
- `public/slideshows/gaz-the-plumber.html` – Dan's finished comic file, kept as supplied apart from small fixes Dan asked for (never regenerated)

## How the live site is served
Cloudflare Pages project `dans-ai-lab` runs a small `_worker.js` that serves the files in `public/`
straight from this repository at one pinned commit (raw.githubusercontent.com, cached by Cloudflare).

To publish a change:
1. Edit, run `python3 build/build.py` (and `build/images.py` if pictures changed), commit and push to `main`.
2. Redeploy the worker with the new commit SHA: `build/pages-worker.js` holds the worker code;
   replace `__SHA__` and upload it as `_worker.js` in a Pages deployment (multipart form: `manifest` = `{}`, `branch` = `main`).
