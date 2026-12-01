// Draws the looks of testy-cool/agent-terminal-statuslines at one commit into the site.
//   node --experimental-strip-types scripts/sync-statuslines.mjs            # the pinned commit below
//   node --experimental-strip-types scripts/sync-statuslines.mjs <commit>   # try another one
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const COMMIT = process.argv[2] ?? "4e2e0be69f6cd26c211e31a87165af8c013f6f5b";
const REPO = "testy-cool/agent-terminal-statuslines";
const ORDER = ["panels", "context-week", "frame", "plain", "cockpit", "ribbon", "rail", "editorial", "minion-god", "starry-panels", "moonlit", "timeblock", "geddan"];
const CODE = ["statusline.mjs", "pi.ts", "player.ts"];
const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(web, "public/images/tools/agent-terminal-statuslines");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "statuslines-"));
const archive = path.join(tmp, "looks.tar.gz");
if (process.env.STATUSLINES_CLONE) {
  // A commit that is not on GitHub yet, for a draft.
  execFileSync("git", ["-C", process.env.STATUSLINES_CLONE, "archive", "--format=tar.gz", "--prefix=looks/", "-o", archive, COMMIT]);
} else {
  const res = await fetch(`https://codeload.github.com/${REPO}/tar.gz/${COMMIT}`);
  if (!res.ok) throw new Error(`${REPO} at ${COMMIT}: ${res.status}`);
  fs.writeFileSync(archive, Buffer.from(await res.arrayBuffer()));
}
execFileSync("tar", ["xzf", "looks.tar.gz", "--strip-components=1"], { cwd: tmp });

const found = fs.readdirSync(path.join(tmp, "looks"));
for (const slug of found) if (!ORDER.includes(slug)) throw new Error(`${slug}: not in ORDER`);

const START = 1796040000000;
const FG = "#c8c8c8";
const session = fs.readFileSync(path.join(tmp, "sample-session.json"), "utf8");
const toHex = (c) => `#${c.map((v) => Number(v).toString(16).padStart(2, "0")).join("")}`;

// One line of colored text as [text, color, bold, background] pieces.
function pieces(line) {
  let fg = FG, bg = null, bold = 0;
  const out = [];
  for (const part of line.split(/(\x1b\[[0-9;]*m)/)) {
    const m = part.match(/^\x1b\[([0-9;]*)m$/);
    if (!m) {
      const last = out.at(-1);
      if (!part) continue;
      if (last && (part.trim() === "" && !bg && !last[3] || (last[1] === fg && last[2] === bold && last[3] === bg))) last[0] += part;
      else out.push([part, fg, bold, bg]);
      continue;
    }
    const c = m[1].split(";");
    if (Number(c[0] || 0) === 0) [fg, bg, bold] = [FG, null, 0];
    else if (c[0] === "1") bold = 1;
    else if (c[0] === "38") fg = toHex(c.slice(2, 5));
    else if (c[0] === "48") bg = toHex(c.slice(2, 5));
    else throw new Error(`unknown color code ${m[1]}`);
  }
  return out.map((p) => (p[3] ? p : p[2] ? p.slice(0, 3) : p.slice(0, 2)));
}

// Frames share their equal rows.
function view(texts, columns, interval) {
  const rows = [], index = new Map();
  const frames = texts.map((text) => text.replace(/\n$/, "").split("\n").map((line) => {
    if (!index.has(line)) { index.set(line, rows.length); rows.push(pieces(line)); }
    return index.get(line);
  }));
  return { columns, interval, rows, frames };
}

function claude(slug, columns, count = 1) {
  return view(Array.from({ length: count }, (_, i) => execFileSync(process.execPath, [path.join(tmp, "looks", slug, "statusline.mjs")], {
    input: session, encoding: "utf8", env: { TZ: "UTC", HOME: tmp, COLUMNS: String(columns), STATUSLINE_NOW: String(START + i * 1000) },
  })), columns, count > 1 ? 1000 : 0);
}

async function geddan(dir) {
  const { draw } = await import(path.join(dir, "pi.ts"));
  const usage = { tokens: 97400, contextWindow: 200000, percent: 48.7 };
  return view(Array.from({ length: 20 }, (_, i) => draw(usage, 60, i, { working: true }, ["Model high 200K", "Input 12K output 3K", "~/projects/storefront"]).join("\n")), 84, 350);
}

const FRAMES = { "minion-god": 28, "starry-panels": 28, moonlit: 28, timeblock: 20 };
const WIDE = ["panels", "frame", "context-week", "starry-panels"];
const looks = [];
for (const slug of ORDER) {
  const dir = path.join(tmp, "looks", slug);
  const has = (file) => fs.existsSync(path.join(dir, file));
  for (const file of ["README.md", "preview.png"]) if (!has(file)) throw new Error(`${slug}: ${file} is missing`);
  const code = CODE.filter(has);
  if (!code.length) throw new Error(`${slug}: no code file`);
  const readme = fs.readFileSync(path.join(dir, "README.md"), "utf8");
  const pi = !has("statusline.mjs");
  looks.push({
    slug,
    name: readme.match(/^# (.+)$/m)[1],
    summary: readme.split("\n").find((l) => l && !/^[#!]/.test(l)),
    agents: [has("statusline.mjs") && "Claude Code", has("pi.ts") && "Pi"].filter(Boolean),
    dancer: pi,
    view: pi ? await geddan(dir) : claude(slug, WIDE.includes(slug) ? 124 : slug === "plain" ? 100 : 84, FRAMES[slug]),
    code: code.map((file) => ({ file, text: fs.readFileSync(path.join(dir, file), "utf8") })),
  });
}

// The share pictures in this folder come from scripts/shoot-statuslines.sh.
fs.mkdirSync(path.join(target, "geddan"), { recursive: true });
execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "12", "-start_number", "312", "-i", path.join(tmp, "looks/geddan/frames/tool/frame_%04d.png"),
  "-frames:v", "72", "-loop", "0", "-quality", "80", path.join(target, "geddan/dancer.webp")]);
fs.copyFileSync(path.join(tmp, "looks/geddan/frames/tool/frame_0312.png"), path.join(target, "geddan/dancer.png"));
fs.writeFileSync(path.join(web, "data/statuslines.json"), `${JSON.stringify({ repo: REPO, commit: COMMIT, looks })}\n`);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${looks.length} looks from ${COMMIT.slice(0, 7)}`);
