// Turns scripts/pmms-weekly.txt into mortgage/then-and-now/rates.json (monthly averages plus the latest week).
// The last month may still be filling in: it needs four weeks before it gets an average, but its latest week is used at once.
import {readFileSync, writeFileSync} from 'node:fs';
export function parse(text) {
  const monthly = {}; let latest = null, previous = '', partial = null;
  for (const line of text.split('\n').filter(l => l && !l.startsWith('#'))) {
    const [key, ...rest] = line.trim().split(/\s+/);
    if (key === 'latest') { latest = {date: rest[0], rate: Number(rest[1])}; continue; }
    const rates = rest.map(Number);
    if (!/^\d{4}-\d{2}$/.test(key) || key <= previous || partial || rates.length < 1 || rates.length > 5 || rates.some(r => !(r > 1 && r < 20))) throw new Error('Bad row ' + line);
    if (previous) { const [y, m] = previous.split('-').map(Number); if (key !== (m === 12 ? y + 1 : y) + '-' + String(m % 12 + 1).padStart(2, '0')) throw new Error('Gap before ' + key); }
    previous = key;
    if (rates.length < 4) partial = key; else monthly[key] = Number((rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(4));
    if (latest && latest.date.startsWith(key) && rates.at(-1) !== latest.rate) throw new Error('Latest does not match ' + key);
  }
  if (!latest?.date.startsWith(previous)) throw new Error('Latest week is not in the last month');
  return {source: 'Freddie Mac Primary Mortgage Market Survey, 30-year fixed-rate average', source_url: 'https://www.freddiemac.com/pmms', latest, monthly};
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const at = f => new URL('../' + f, import.meta.url);
  writeFileSync(at('mortgage/then-and-now/rates.json'), JSON.stringify(parse(readFileSync(at('scripts/pmms-weekly.txt'), 'utf8')), null, 1) + '\n');
}
