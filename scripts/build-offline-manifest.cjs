"use strict";

const { createHash } = require("node:crypto");
const { readFileSync, readdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const chapter = /^lecture-0[1-8]$/;
const allowed = /\.(?:js|css|json|jpg|png|webp|svg|pdf|cpp)$/i;

function assets(directory) {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap(entry => {
    const path = directory + "/" + entry.name;
    if (entry.isDirectory()) return assets(path);
    return allowed.test(entry.name) && path !== "assets/offline-manifest.json" ? [path] : [];
  });
}

function bundle(paths) {
  const files = paths.sort().map(path => {
    const raw = readFileSync(join(root, path));
    // GitHub Pages serves text from Git, which may use LF even on a CRLF checkout.
    const buffer = /\.(?:js|css|json|html|cpp|svg)$/i.test(path) ? Buffer.from(raw.toString("utf8").replace(/\r\n/g, "\n"), "utf8") : raw;
    return [path, buffer.length, createHash("sha256").update(buffer).digest("hex").slice(0, 20)];
  });
  return {
    version: createHash("sha256").update(JSON.stringify(files)).digest("hex").slice(0, 20),
    bytes: files.reduce((total, [, bytes]) => total + bytes, 0),
    files
  };
}

const chapters = {};
for (const dir of readdirSync(join(root, "assets"))) {
  if (chapter.test(dir)) chapters[dir] = bundle(assets("assets/" + dir));
}
const shell = bundle(["index.html", ...assets("assets").filter(path => !/^assets\/lecture-/.test(path))]);
const json = JSON.stringify({ shell, chapters });
const file = join(root, "assets/offline-manifest.json");
if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8").trim() !== json) {
    console.error("離線下載清單需更新。執行 node scripts/build-offline-manifest.cjs。");
    process.exitCode = 1;
  }
} else writeFileSync(file, json + "\n");
