// Live preview for the workshop READMEs.
// Usage: bun preview.js   (PORT env var overrides the default 4321)
// Renders any .md (folders render their README.md), serves images next to it,
// and pushes a reload over SSE whenever a file in the repo changes.
// Changed blocks are briefly highlighted after each reload.
// Presenting: press P (or the Present button) to hide the top bar; add ?present to a URL to start hidden.

import { watch, existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve, sep, basename } from "node:path";

const root = resolve(import.meta.dir);
const port = Number(process.env.PORT) || 4321;
const clients = new Set();
const encoder = new TextEncoder();

function send(controller, text) {
  try {
    controller.enqueue(encoder.encode(text));
  } catch {
    clients.delete(controller);
  }
}

let timer;
watch(root, { recursive: true }, (_event, file) => {
  if (!file || file.startsWith(".git") || file.includes(`${sep}.git`)) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    console.log(`changed: ${file}`);
    for (const c of clients) send(c, `data: ${JSON.stringify({ file })}\n\n`);
  }, 80);
});
setInterval(() => {
  for (const c of clients) send(c, ": ping\n\n");
}, 15000);

function workshops() {
  return readdirSync(root)
    .filter((d) => !d.startsWith(".") && statSync(join(root, d)).isDirectory())
    .filter((d) => existsSync(join(root, d, "README.md")))
    .sort();
}

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
}

function page({ title, body, current }) {
  const nav = workshops()
    .map((d) => `<a href="/${d}/"${d === current ? ' aria-current="page"' : ""}>${escapeHtml(d)}</a>`)
    .join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<script>
  if (new URLSearchParams(location.search).has("present") || sessionStorage.getItem("present")) {
    document.documentElement.classList.add("present");
  }
</script>
<style>
  :root {
    --bg: #fbfaf8; --fg: #1d1c1a; --muted: #6b6862; --line: #e4e1dc;
    --accent: #2f5fd0; --flash: rgba(255, 196, 0, 0.28); --code: #f1efeb;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #161615; --fg: #e9e7e3; --muted: #9a968f; --line: #2e2d2a;
      --accent: #8fb0ff; --flash: rgba(255, 196, 0, 0.18); --code: #23221f;
    }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--fg);
    font: 17px/1.6 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
  header { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: 20px;
    padding: 10px 24px; background: color-mix(in srgb, var(--bg) 92%, transparent);
    backdrop-filter: blur(6px); border-bottom: 1px solid var(--line); font-size: 14px; }
  header .home { font-weight: 600; color: var(--fg); text-decoration: none; }
  header nav { display: flex; gap: 14px; }
  header nav a { color: var(--muted); text-decoration: none; padding: 2px 0; }
  header nav a[aria-current] { color: var(--fg); border-bottom: 2px solid var(--accent); }
  #present { margin-left: auto; font: inherit; color: var(--muted); background: none; cursor: pointer;
    border: 1px solid var(--line); border-radius: 4px; padding: 2px 10px; }
  #present:hover { color: var(--fg); border-color: var(--muted); }
  html.present header { display: none; }
  html.present main { padding-top: 48px; }
  #status { display: flex; align-items: center; gap: 6px; color: var(--muted); }
  #status::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #c0392b; }
  #status.live::before { background: #2e9d5b; }
  main { max-width: 820px; margin: 0 auto; padding: 32px 24px 120px; }
  h1, h2, h3 { line-height: 1.25; text-wrap: balance; scroll-margin-top: 64px; }
  h1 { font-size: 1.9em; margin: 2.2em 0 0.6em; padding-top: 0.6em; border-top: 1px solid var(--line); }
  main > h1:first-child, main > p:first-child + h1 { border-top: 0; margin-top: 0.8em; }
  h2 { font-size: 1.35em; margin: 1.6em 0 0.5em; }
  a { color: var(--accent); }
  img { display: block; max-width: 100%; height: auto; margin: 12px 0; border: 1px solid var(--line); }
  code { background: var(--code); padding: 0.1em 0.35em; border-radius: 4px; font-size: 0.9em; }
  pre { background: var(--code); padding: 14px 16px; overflow-x: auto; border-radius: 6px; }
  pre code { background: none; padding: 0; }
  table { border-collapse: collapse; width: 100%; font-size: 0.95em; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line); }
  li.task-list-item { list-style: none; }
  ul:has(> li.task-list-item) { padding-left: 0; }
  li ul:has(> li.task-list-item) { padding-left: 1.6em; }
  .task-list-item-checkbox { margin: 0 0.5em 0 0; }
  blockquote { margin: 1em 0; padding-left: 16px; border-left: 3px solid var(--line); color: var(--muted); }
  .changed { animation: flash 2.4s ease-out; }
  @keyframes flash { from { background: var(--flash); box-shadow: 0 0 0 8px var(--flash); }
    to { background: transparent; box-shadow: 0 0 0 8px transparent; } }
  @media (prefers-reduced-motion: reduce) { .changed { animation: none; outline: 2px solid var(--flash); } }
</style>
</head>
<body>
<header>
  <a class="home" href="/">RouteVN Workshops</a>
  <nav>${nav}</nav>
  <button id="present" type="button" title="Hide this bar for presenting. Press P to toggle.">Present (P)</button>
  <span id="status">connecting</span>
</header>
<main id="content">${body}</main>
<script>
  const main = document.getElementById("content");
  const status = document.getElementById("status");

  // Presentation mode: hides the top bar. P toggles it; it stays on for this tab.
  function setPresent(on) {
    document.documentElement.classList.toggle("present", on);
    if (on) sessionStorage.setItem("present", "1");
    else sessionStorage.removeItem("present");
  }
  document.getElementById("present").addEventListener("click", () => setPresent(true));
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea, [contenteditable]")) return;
    if (e.key === "p" || e.key === "P") setPresent(!document.documentElement.classList.contains("present"));
  });
  // Raw server HTML of each top-level block, used to spot what changed.
  let lastBlocks = new Set([...main.children].map((n) => n.outerHTML));
  async function refresh(changedFile) {
    const res = await fetch(location.pathname + "?partial=1", { cache: "no-store" });
    if (!res.ok) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = await res.text();
    const fresh = [...tmp.children];
    const raw = fresh.map((n) => n.outerHTML);
    const changedName = (changedFile || "").split(/[\\\\/]/).pop();
    const v = Date.now();
    fresh.forEach((n, i) => {
      let changed = !lastBlocks.has(raw[i]);
      for (const img of n.querySelectorAll("img")) {
        const src = img.getAttribute("src");
        if (!src || /^https?:/.test(src)) continue;
        if (changedName && src.split("/").pop() === changedName) changed = true;
        img.setAttribute("src", src + "?v=" + v);
      }
      if (changed) n.classList.add("changed");
    });
    lastBlocks = new Set(raw);
    main.replaceChildren(...fresh);
    document.title = main.querySelector("h1")?.textContent || document.title;
  }
  function connect() {
    const es = new EventSource("/__events");
    let dropped = false;
    es.onopen = () => {
      // Back after a server restart (e.g. preview.js changed): reload to pick up the new page template.
      if (dropped) return location.reload();
      status.textContent = "live";
      status.classList.add("live");
    };
    es.onmessage = (e) => refresh(JSON.parse(e.data).file);
    es.onerror = () => { dropped = true; status.textContent = "reconnecting"; status.classList.remove("live"); };
  }
  connect();
</script>
</body>
</html>`;
}

// Give headings GitHub-style ids so in-page links like [Intro](#1-intro) work in both places.
function addHeadingIds(html) {
  const seen = new Map();
  return html.replace(/<h([1-6])>(.*?)<\/h\1>/g, (_m, level, inner) => {
    const text = inner
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&#0*39;/g, "'");
    const base = text.toLowerCase().trim().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "").replace(/ /g, "-");
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    const id = count ? `${base}-${count}` : base;
    return `<h${level} id="${id}">${inner}</h${level}>`;
  });
}

function resolveMarkdown(pathname) {
  const rel = decodeURIComponent(pathname).replace(/^\/+/, "");
  const abs = resolve(root, rel);
  if (abs !== root && !abs.startsWith(root + sep)) return { forbidden: true };
  if (existsSync(abs) && statSync(abs).isDirectory()) {
    if (!pathname.endsWith("/")) return { redirect: pathname + "/" };
    const readme = join(abs, "README.md");
    return existsSync(readme) ? { md: readme, current: rel.replace(/\/$/, "") } : { notFound: true };
  }
  if (abs.endsWith(".md") && existsSync(abs)) return { md: abs, current: rel.split("/")[0] };
  return { file: abs };
}

Bun.serve({
  port,
  idleTimeout: 0,
  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === "/__events") {
      let ctrl;
      const stream = new ReadableStream({
        start(controller) {
          ctrl = controller;
          clients.add(controller);
          send(controller, ": connected\n\n");
        },
        cancel() {
          clients.delete(ctrl);
        },
      });
      return new Response(stream, {
        headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" },
      });
    }

    const target = resolveMarkdown(url.pathname);
    if (target.forbidden) return new Response("Forbidden", { status: 403 });
    if (target.redirect) return Response.redirect(target.redirect, 302);
    if (target.notFound) return new Response("Not found", { status: 404 });

    if (target.md) {
      const html = addHeadingIds(Bun.markdown.html(await Bun.file(target.md).text()));
      if (url.searchParams.has("partial")) {
        return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
      }
      const title = (html.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1] || basename(target.md)).replace(/<[^>]+>/g, "");
      return new Response(page({ title, body: html, current: target.current }), {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    const file = Bun.file(target.file);
    if (!(await file.exists())) return new Response("Not found", { status: 404 });
    return new Response(file, { headers: { "Cache-Control": "no-cache" } });
  },
});

console.log(`Workshop preview: http://localhost:${port}/  (watching ${root})`);
