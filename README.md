# Dan's AI Lab

Live site: https://dans-ai-lab.pages.dev

- `public/` – the website exactly as visitors get it
- `build/` – the scripts that make it (`python3 build/build.py`, then `python3 build/images.py` for pictures)
- `public/slideshows/gaz-the-plumber.html` – Dan's finished comic file, kept as supplied apart from small fixes Dan asked for (never regenerated)

## How the sites are served
**https://dansailab.org** is the Cloudflare Worker `dans-ai-lab`. It is connected to this repository:
every commit to `main` publishes `public/` automatically (settings in `wrangler.jsonc`).

**https://dans-ai-lab.pages.dev** is the older Cloudflare Pages project, kept running for links already shared.
It does not update itself. To change it, redeploy `build/pages-worker.js` with `__SHA__` replaced by the new commit,
as `_worker.js` in a Pages deployment (multipart form: `manifest` = `{}`, `branch` = `main`).
