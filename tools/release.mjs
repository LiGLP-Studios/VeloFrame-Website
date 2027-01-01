// Puts the news of a VeloFrame release on the website: both docs pages, the version they cover, and the site itself.
//
//   node tools/release.mjs 1.2.0             preview: shows the news and what would change, writes nothing
//   node tools/release.mjs 1.2.0 --write     changes docs.html and en/docs.html and builds dist/
//   node tools/release.mjs 1.2.0 --publish   the same, then uploads dist/ and checks the live pages
//
// The news: releases/<version>.de.md and releases/<version>.en.md. First line "# Title", then paragraphs, "- " lists,
// **bold**, `code` and [links](#measurements). Running it again replaces the block of that version.
// --publish needs Wrangler, logged in to Cloudflare. WRANGLER_DIR: the folder it is installed in, if it is not global.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://veloframe.liglp.de';
const RELEASE = 'https://api.github.com/repos/LiGLP-Studios/VeloFrame/releases/tags/v';
const PROJECT = 'veloframe';
const PAGES = [
  { lang: 'de', file: 'docs.html', live: '/docs', covers: /(Diese Doku gilt für Version )\d+\.\d+\.\d+/, heading: '<h2>Neuerungen</h2>\n' },
  { lang: 'en', file: 'en/docs.html', live: '/en/docs', covers: /(These docs cover version )\d+\.\d+\.\d+/, heading: '<h2>What’s new</h2>\n' },
];

const fail = (text) => { console.error(text); process.exit(1); };
const [version, mode = '', ...rest] = process.argv.slice(2);
if (!/^\d+\.\d+\.\d+$/.test(version || '') || !['', '--write', '--publish'].includes(mode) || rest.length) {
  fail('Usage: node tools/release.mjs <version> [--write | --publish]');
}

// ------------------------------------------------------------------ Markdown (only what the news need)

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// "130 ms" must not break between number and unit.
const units = (s) => s.replace(/(\d) (ms|s|MB|GB|KB|%|px|fps|Mbit\/s)(?![A-Za-zÄÖÜäöü])/g, '$1&nbsp;$2');
function inline(text) {
  return escape(text).split(/(`[^`]+`)/).map((part) => part.startsWith('`')
    ? `<code>${part.slice(1, -1)}</code>`
    : units(part).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(((?:#|https:\/\/)[^)\s]+)\)/g, '<a href="$2">$1</a>')).join('');
}
function toHtml(markdown, file) {
  const [first, ...lines] = markdown.replace(/\r\n/g, '\n').trim().split('\n');
  if (!first.startsWith('# ')) fail(`${file}: the first line has to be "# Title"`);
  const out = [`<h3>Version ${version}: ${inline(first.slice(2).trim())}</h3>`];
  let list = false;
  for (const line of lines) {
    const item = line.startsWith('- ');
    if (item !== list) { out.push(item ? '<ul>' : '</ul>'); list = item; }
    if (item) out.push(`<li>${inline(line.slice(2))}</li>`);
    else if (line.trim()) out.push(`<p>${inline(line.trim())}</p>`);
  }
  if (list) out.push('</ul>');
  return out.join('\n') + '\n';
}

// ------------------------------------------------------------------ Pages

const start = `<!-- release ${version} -->\n`, end = `<!-- /release ${version} -->\n`;
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); const i = [0, 1, 2].find((n) => x[n] !== y[n]); return i !== undefined && x[i] > y[i]; };

function update(page) {
  const source = `releases/${version}.${page.lang}.md`;
  let markdown;
  try { markdown = readFileSync(join(ROOT, source), 'utf8'); } catch { fail(`Missing: ${source}`); }
  const block = start + toHtml(markdown, source) + end;
  const before = readFileSync(join(ROOT, page.file), 'utf8');
  const crlf = before.includes('\r\n');
  let html = before.replace(/\r\n/g, '\n');
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of block.matchAll(/href="#([^"]+)"/g)) if (!ids.has(id)) fail(`${source}: ${page.file} has no section #${id}`);
  const a = html.indexOf(start), b = html.indexOf(end);
  if (a >= 0 && b > a) html = html.slice(0, a) + block + html.slice(b + end.length);
  else if (html.split(page.heading).length === 2) html = html.replace(page.heading, () => page.heading + block);
  else fail(`${page.file}: the heading for the news is gone`);
  const covers = page.covers.exec(html);
  if (!covers) fail(`${page.file}: the sentence with the version is gone`);
  const old = covers[0].slice(covers[1].length);
  if (newer(version, old)) html = html.replace(page.covers, `$1${version}`);
  const after = crlf ? html.replace(/\n/g, '\r\n') : html;
  return { ...page, block, after, old, changed: after !== before };
}

function run(command, cwd = ROOT) {
  const done = spawnSync(command, { cwd, stdio: 'inherit', shell: true });
  if (done.status !== 0) fail(`Failed: ${command}`);
}

// ------------------------------------------------------------------ Go

const released = await fetch(RELEASE + version, { headers: { 'User-Agent': 'veloframe-website' } }).catch(() => null);
if (!released?.ok) {
  const why = released?.status === 404 ? `There is no release v${version} on GitHub yet.` : 'GitHub could not be asked for the release.';
  if (mode === '--publish') fail(why);
  console.warn(`Note: ${why}\n`);
}

const pages = PAGES.map(update);
for (const p of pages) {
  const text = p.block.replace(/<!--.*?-->\n/g, '').replace(/<li>/g, '  • ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\n{2,}/g, '\n');
  console.log(`── ${p.file} (${p.changed ? 'changes' : 'already up to date'}, covers ${p.old}${newer(version, p.old) ? ` → ${version}` : ''})\n${text}`);
}
if (!mode) { console.log('Preview only. --write changes the pages, --publish also puts them online.'); process.exit(); }

for (const p of pages) if (p.changed) writeFileSync(join(ROOT, p.file), p.after);
run('npx vite build');
if (mode === '--write') { console.log('\nWritten and built. Check it with: npm run preview'); process.exit(); }

run(`npx wrangler pages deploy "${join(ROOT, 'dist').replace(/\\/g, '/')}" --project-name ${PROJECT} --branch main --commit-dirty=true`, process.env.WRANGLER_DIR || ROOT);
for (const p of pages) {
  let ok = false;
  for (let i = 0; i < 15 && !ok; i++) {
    const res = await fetch(`${SITE}${p.live}?v=${Date.now()}`, { cache: 'no-store' }).catch(() => null);
    ok = Boolean(res?.ok) && (await res.text()).includes(`<h3>Version ${version}:`);
    if (!ok) await new Promise((r) => setTimeout(r, 2000));
  }
  if (!ok) fail(`${SITE}${p.live} does not show ${version} yet. Look at it in a few minutes.`);
  console.log(`Live: ${SITE}${p.live}`);
}
