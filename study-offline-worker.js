"use strict";

const prefix = "ntou-cs-study-offline-v1-";
const metaName = prefix + "index";
const scope = new URL(self.registration.scope);
const manifestUrl = new URL("assets/offline-manifest.json", scope).href;
const jobs = new Map();
const text = (value) => new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json" } });
const chapterId = id => /^lecture-0[1-8]$/.test(id);
const versionId = id => /^[0-9a-f]{20}$/.test(id);
const indexUrl = id => new URL(".__offline__/" + id, scope).href;
const assetUrl = path => new URL(path, scope).href;
const cacheName = (id, version) => prefix + id + "-" + version;

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

async function readMeta(id) {
  const meta = await caches.open(metaName);
  try { return await (await meta.match(indexUrl(id)))?.json(); } catch { return undefined; }
}

async function localResponse(path) {
  const section = path.match(/^assets\/(lecture-0[1-8])\//)?.[1] ?? "shell";
  const entry = await readMeta(section);
  if (!entry || !versionId(entry.version)) return undefined;
  return (await caches.open(cacheName(section, entry.version))).match(assetUrl(path));
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const path = url.pathname.slice(scope.pathname.length);
  if (event.request.mode === "navigate" && (path === "" || path === "index.html")) {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        if (response.ok) return response;
        return await localResponse("index.html") ?? response;
      } catch {
        return await localResponse("index.html") ?? new Response("此裝置還沒有下載可離線使用的章節。恢復網路後，請在網站下載需要的教材。", {
          status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    })());
    return;
  }
  if (!path.startsWith("assets/") || url.href === manifestUrl || path === "assets/offline-manifest.json") return;
  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (response.ok || response.status === 206) return response;
      return await localResponse(path) ?? response;
    } catch {
      return await localResponse(path) ?? Response.error();
    }
  })());
});

async function prepare(id, part, signal, progress) {
  if (!part || !versionId(part.version) || !Array.isArray(part.files) || part.files.length > 400) throw Error("下載清單格式無效。");
  for (const [path, size, digest] of part.files) {
    const chapterPath = path.startsWith("assets/" + id + "/");
    const shellPath = path === "index.html" || /^assets\/(?!lecture-)[a-z0-9/_-]+\.[a-z0-9]+$/i.test(path);
    if ((id==="shell"?!shellPath:!chapterPath) || !/^[a-z0-9/_.-]+$/i.test(path) ||
      path.includes("..") || !Number.isInteger(size) || size < 0 || !versionId(digest)) throw Error("下載清單含有無效檔案。");
  }
  const previous = await readMeta(id);
  if (previous?.version === part.version) {
    for (const [, bytes] of part.files) progress(bytes, false);
    return;
  }
  const nextName = cacheName(id, part.version), next = await caches.open(nextName);
  const old = previous && await caches.open(cacheName(id, previous.version));
  const oldHash = new Map(previous?.files.map(([path, , digest]) => [path, digest]));
  let index = 0, failure;
  async function pull() {
    try {
      while (index < part.files.length && !failure) {
        signal.throwIfAborted();
        const [path, bytes, digest] = part.files[index++];
        const url = assetUrl(path);
        const reused = old && oldHash.get(path) === digest && await old.match(url);
        if (reused) await next.put(url, reused);
        else {
          const response = await fetch(url, { signal, cache: "reload" });
          if (!response.ok) throw Error("有教材檔案暫時無法下載。請稍後再試。");
          const raw = await response.clone().arrayBuffer();
          const body = /\.(?:js|css|json|html|cpp|svg)$/i.test(path)
            ? new TextEncoder().encode(new TextDecoder("utf-8", { ignoreBOM: true }).decode(raw).replace(/\r\n/g, "\n")) : raw;
          const sha = new Uint8Array(await crypto.subtle.digest("SHA-256", body));
          const actual = Array.from(sha.slice(0, 10), n => n.toString(16).padStart(2, "0")).join("");
          if (actual !== digest) throw Error("網站正在更新或快取尚未更新。請稍後再試。");
          await next.put(url, response);
        }
        progress(bytes, !reused);
      }
    } catch (error) { failure ??= error; }
  }
  try {
    await Promise.all(Array.from({ length: 4 }, pull));
    if (failure) throw failure;
    signal.throwIfAborted();
    const meta = await caches.open(metaName);
    await meta.put(indexUrl(id), text({ ...part, saved: Date.now() }));
  } catch (error) {
    await caches.delete(nextName);
    throw error;
  }
  if (previous?.version) await caches.delete(cacheName(id, previous.version)).catch(() => {});
}

async function status() {
  const entries = await Promise.all(["shell", ...Array.from({ length: 8 }, (_, index) => "lecture-0" + (index + 1))]
    .map(async id => {
      const entry = await readMeta(id);
      return entry && [id, { version: entry.version, bytes: entry.bytes, saved: entry.saved }];
    }));
  return Object.fromEntries(entries.filter(Boolean));
}

async function messages(event) {
  const { type, id } = event.data ?? {};
  const port = event.ports[0];
  if (!port || !event.source?.url?.startsWith(scope.href)) return;
  const send = value => port.postMessage(value);
  if (type === "status") { send({ ok: true, chapters: await status() }); return; }
  if (!chapterId(id)) { send({ error: "找不到這個章節。" }); return; }
  if (type === "cancel") {
    jobs.get(id)?.abort();
    send({ ok: true });
    return;
  }
  if (jobs.size) { send({ error: "已經在處理一個章節。請完成或取消後再繼續。" }); return; }
  if (type === "remove") {
    const lock = new AbortController(); jobs.set(id, lock);
    try {
      const current = await readMeta(id);
      const meta = await caches.open(metaName);
      await meta.delete(indexUrl(id));
      if (current) await caches.delete(cacheName(id, current.version));
      send({ ok: true, chapters: await status() });
    } finally { jobs.delete(id); }
    return;
  }
  if (type !== "download") { send({ error: "無法識別下載操作。" }); return; }
  const controller = new AbortController();
  jobs.set(id, controller);
  try {
    const response = await fetch(manifestUrl, { cache: "no-store", signal: controller.signal });
    if (!response.ok) throw Error("無法更新下載清單。");
    const manifest = await response.json();
    const chapter = manifest.chapters?.[id];
    if (!Number.isFinite(chapter?.bytes) || !Number.isFinite(manifest.shell?.bytes)) throw Error("尚無這一章的離線檔案。");
    let done = 0, transferred = 0;
    const total = manifest.shell.bytes + chapter.bytes;
    const progress = (size, fetched) => {
      done += size;
      if (fetched) transferred += size;
      send({ progress: true, done, total, transferred });
    };
    await prepare("shell", manifest.shell, controller.signal, progress);
    await prepare(id, chapter, controller.signal, progress);
    send({ ok: true, chapters: await status() });
  } catch (error) {
    send({ error: controller.signal.aborted ? "已取消。先前下載完成的版本可以繼續使用。" :
      error.name === "QuotaExceededError" ? "裝置空間不足。可以先移除不需要的下載。" : error.message || "下載失敗。請確認網路連線。" });
  } finally { jobs.delete(id); }
}

self.addEventListener("message", event => {
  event.waitUntil(messages(event).catch(() => event.ports[0]?.postMessage({ error: "離線儲存空間目前無法使用。" })));
});
