const SHA = "__SHA__";
const BASE = "https://raw.githubusercontent.com/danlewis1967/dans-ai-lab/" + SHA + "/public";
const TYPES = {html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",svg:"image/svg+xml",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",woff2:"font/woff2",webmanifest:"application/manifest+json",json:"application/json",txt:"text/plain; charset=utf-8",ico:"image/x-icon",mp4:"video/mp4"};
async function grab(path) {
  const r = await fetch(BASE + path, { cf: { cacheTtl: 604800, cacheEverything: true } });
  return r.ok ? r : null;
}
function respond(r, path, status) {
  const ext = (path.split(".").pop() || "").toLowerCase();
  const h = new Headers();
  h.set("content-type", TYPES[ext] || "application/octet-stream");
  h.set("cache-control", ext === "html" ? "public, max-age=300" : "public, max-age=86400");
  h.set("x-content-type-options", "nosniff");
  h.set("referrer-policy", "strict-origin-when-cross-origin");
  h.set("x-frame-options", "SAMEORIGIN");
  return new Response(r.body, { status: status || 200, headers: h });
}
// "We've moved" note. Lab pages only, never on the apps, so nobody is pushed away from records saved here.
function withNote(res, path) {
  const to = "https://dansailab.org" + (path === "/index.html" ? "/" : path.slice(0, -5));
  const note = `<div style="background:#ffd84d;color:#1d1633;padding:12px 16px;text-align:center;font:600 15px system-ui,sans-serif">Dan's AI Lab has moved to <a href="${to}" style="color:#1d1633">dansailab.org</a>. Please update your bookmark.</div>`;
  return new HTMLRewriter().on("body", { element(e) { e.prepend(note, { html: true }); } }).transform(res);
}
export default {
  async fetch(request) {
    const url = new URL(request.url);
    let p = decodeURIComponent(url.pathname);
    if (p.includes("..")) return new Response("Bad request", { status: 400 });
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    if (p.endsWith(".html")) {
      const clean = p === "/index.html" ? "/" : p.slice(0, -5);
      return Response.redirect(url.origin + clean + url.search, 301);
    }
    if (p.length > 1 && p.endsWith("/")) return Response.redirect(url.origin + p.slice(0, -1) + url.search, 301);
    let file = p === "/" ? "/index.html" : (p.split("/").pop().includes(".") ? p : p + ".html");
    let r = await grab(file);
    if (r) {
      const res = respond(r, file);
      const labPage = file.endsWith(".html") && file.lastIndexOf("/") === 0 && file !== "/match-day.html";
      return labPage ? withNote(res, file) : res;
    }
    const nf = await grab("/404.html");
    return nf ? respond(nf, "/404.html", 404) : new Response("Not found", { status: 404 });
  }
};
