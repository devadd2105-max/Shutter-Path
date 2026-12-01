// Finds which book pages discuss each curriculum topic. Usage: node build-coverage.mjs <folder of pdftotext output>
// The book text itself is copyrighted and is never stored in this repository: only page numbers are.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const dir = process.argv[2];
const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const levels = read('./topics.json'), books = read('./books.json'), files = read('./books.local.json'); // { bookId: text file name }, kept out of git
const missing = [];
const pages = books.map((b) => {
  const path = `${dir}/${files[b.id]}.txt`;
  const all = existsSync(path) ? readFileSync(path, 'utf8').split('\f') : [];
  if (all.join('').trim().length < 500) missing.push(b.id);
  return { ...b, pages: all };
});
// contents and index pages mention everything and teach nothing
const isListPage = (p) => { const l = p.split('\n').filter((x) => x.trim()); return l.length > 8 && l.filter((x) => /\d\s*$/.test(x)).length / l.length > 0.35; };
const coverage = levels.map((lv) => ({ level: lv.level, title: lv.title, topics: lv.topics.map(([id, name, pattern]) => {
  const re = new RegExp(pattern, 'gi');
  const sources = pages.map((b) => {
    const hits = b.pages.map((p, i) => ({ page: i + 1, n: isListPage(p) ? 0 : (p.match(re) || []).length })).filter((h) => h.n >= 1).sort((a, c) => c.n - a.n);
    return { book: b.id, mentions: hits.reduce((s, h) => s + h.n, 0), pages: hits.slice(0, 4).map((h) => h.page).sort((a, c) => a - c) };
  }).filter((s) => s.pages.length).sort((a, c) => c.mentions - a.mentions).slice(0, 4);
  return { id, name, sources };
}) }));
writeFileSync(new URL('./coverage.json', import.meta.url), JSON.stringify({ unreadable: missing, levels: coverage }, null, 1));
const flat = coverage.flatMap((l) => l.topics);
const thin = flat.filter((t) => t.sources.reduce((s, x) => s + x.mentions, 0) < 8);
const title = Object.fromEntries(books.map((b) => [b.id, b.title]));
let md = '# Where each topic is covered in the books\n\nPage numbers are PDF page numbers, not printed page numbers. They were found by keyword search, so a page can mention a topic without teaching it well. Each page is checked by reading it when its lesson is written.\n';
for (const l of coverage) {
  md += `\n## Level ${l.level}: ${l.title}\n\n| Topic | Where to read |\n|---|---|\n`;
  for (const t of l.topics) md += `| ${t.name} | ${t.sources.map((s) => `${s.book} p. ${s.pages.join(', ')}`).join('; ') || '**not found**'} |\n`;
}
md += `\n## Book keys\n\n${books.map((b) => `- \`${b.id}\`: ${title[b.id]}, ${b.author}`).join('\n')}\n`;
if (thin.length) md += `\n## Thin coverage (needs another source)\n\n${thin.map((t) => `- ${t.name}`).join('\n')}\n`;
writeFileSync(new URL('./COVERAGE.md', import.meta.url), md);
console.log({ topics: flat.length, none: flat.filter((t) => !t.sources.length).map((t) => t.name), thin: thin.map((t) => t.name), unreadable: missing });
