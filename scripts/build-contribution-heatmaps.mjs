/**
 * Generate repository-specific GitHub-style commit heatmaps for LinguaFlow.
 * Count unique commit SHAs reachable from all origin branches, grouped by author.
 * Dates are based on the author's recorded commit timestamp in Asia/Ho_Chi_Minh.
 * Usage: node scripts/build-contribution-heatmaps.mjs [output-directory]
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PEOPLE = [
  { id: 'sv1', code: 'SV1', name: 'Nguyễn Hoà Đông', handle: 'dong1729',
    aliases: ['dong1729', 'nguyen hoa dong'] },
  { id: 'sv2', code: 'SV2', name: 'Phạm Xuân Phú', handle: 'luuphamxuanphu-dotcom',
    aliases: ['luuphamxuanphu-dotcom', 'pham xuan phu'] },
  { id: 'sv3', code: 'SV3', name: 'Nguyễn Anh Dương', handle: 'duongdatvn8-cmd',
    aliases: ['duongdatvn8-cmd', 'nguyen anh duong'] },
];
const DAY_MS = 86_400_000;
const WEEKS = 53;
const COLORS = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'];
const MONTHS = ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'];
const outputDirectory = process.argv[2] || 'assets/readme/contributions';

function normalize(text) {
  return String(text || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
}
function dateInVietnam(iso) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(iso));
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return value.year + '-' + value.month + '-' + value.day;
}
function dateMillis(date) {
  return Date.parse(date + 'T00:00:00Z');
}
function dayKey(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}
function xml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
function identity(name, email) {
  const n = normalize(name);
  const e = normalize(email);
  const account = (e.match(/(?:^|[+])([a-z0-9-]+)@users\.noreply\.github\.com$/) || [])[1];
  return PEOPLE.find(person => person.aliases.some(alias => n === alias || account === alias));
}
function level(value) {
  return value === 0 ? 0 : value === 1 ? 1 : value <= 3 ? 2 : value <= 7 ? 3 : 4;
}
function makeSvg(person, history, nowDate) {
  const today = dateMillis(nowDate);
  const lastSunday = today - new Date(today).getUTCDay() * DAY_MS;
  const firstSunday = lastSunday - (WEEKS - 1) * 7 * DAY_MS;
  const dates = Object.entries(history).filter(([date]) => {
    const day = dateMillis(date);
    return day >= firstSunday && day <= today;
  });
  const sum = dates.reduce((total, [, count]) => total + count, 0);
  const active = dates.length;
  const parts = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="930" height="246" viewBox="0 0 930 246" role="img" aria-label="' +
      xml(person.name + ': ' + sum + ' commits in the last 53 weeks') + '">',
    '<rect x="1" y="1" width="928" height="244" rx="15" fill="#0d1117" stroke="#30363d"/>',
    '<text x="23" y="32" font-size="18" font-family="Arial, sans-serif" font-weight="700" fill="#f0f6fc">' +
      xml(person.name) + '</text>',
    '<text x="23" y="54" font-size="12" font-family="Arial, sans-serif" fill="#8b949e">' +
      xml(person.code + ' · @' + person.handle) + '</text>',
    '<text x="904" y="31" text-anchor="end" font-size="15" font-family="Arial, sans-serif" font-weight="700" fill="#3fb950">' +
      sum + ' commits</text>',
    '<text x="904" y="51" text-anchor="end" font-size="12" font-family="Arial, sans-serif" fill="#8b949e">' +
      active + ' ngày hoạt động · đến ' + xml(nowDate) + '</text>',
  ];
  for (const [index, label] of [[1, 'T2'], [3, 'T4'], [5, 'T6']]) {
    parts.push('<text x="25" y="' + (100 + index * 15) +
      '" font-size="11" font-family="Arial, sans-serif" fill="#8b949e">' + label + '</text>');
  }
  let previousMonth = null;
  for (let column = 0; column < WEEKS; column++) {
    const sunday = new Date(firstSunday + column * 7 * DAY_MS);
    const month = sunday.getUTCMonth();
    if (month !== previousMonth) {
      parts.push('<text x="' + (60 + column * 15) +
        '" y="86" font-size="11" font-family="Arial, sans-serif" fill="#8b949e">' +
        MONTHS[month] + '</text>');
      previousMonth = month;
    }
    for (let row = 0; row < 7; row++) {
      const time = firstSunday + (column * 7 + row) * DAY_MS;
      if (time > today) continue;
      const date = dayKey(time);
      const count = history[date] || 0;
      parts.push('<rect x="' + (60 + column * 15) + '" y="' + (95 + row * 15) +
        '" width="11" height="11" rx="2.5" fill="' + COLORS[level(count)] + '">' +
        '<title>' + xml(date + ': ' + count + ' commit') + '</title></rect>');
    }
  }
  parts.push('<text x="23" y="228" font-size="11" font-family="Arial, sans-serif" fill="#8b949e">' +
    'Tất cả nhánh · SHA duy nhất · giờ Việt Nam</text>');
  parts.push('<text x="731" y="228" font-size="11" font-family="Arial, sans-serif" fill="#8b949e">Ít</text>');
  for (let i = 0; i < COLORS.length; i++) {
    parts.push('<rect x="' + (759 + i * 18) + '" y="216" width="12" height="12" rx="2" fill="' + COLORS[i] + '"/>');
  }
  parts.push('<text x="856" y="228" font-size="11" font-family="Arial, sans-serif" fill="#8b949e">Nhiều</text>');
  parts.push('</svg>');
  return parts.join('\n') + '\n';
}

const nowDate = dateInVietnam(new Date().toISOString());
let logs;
try {
  logs = execFileSync('git', ['log', '--remotes=origin', '--format=%H%x09%aI%x09%an%x09%ae'],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
} catch (error) {
  console.error('Failed to read Git history. Fetch all origin branches first.', error);
  process.exit(1);
}

const byPerson = Object.fromEntries(PEOPLE.map(person => [person.id, {}]));
const seen = new Set();
for (const line of logs.split(/\r?\n/)) {
  if (!line) continue;
  const [sha, authorDate, authorName, authorEmail] = line.split('\t');
  if (!sha || seen.has(sha)) continue;
  seen.add(sha);
  const person = identity(authorName, authorEmail);
  if (!person) continue;
  const date = dateInVietnam(authorDate);
  if (Number.isNaN(dateMillis(date))) continue;
  const counts = byPerson[person.id];
  counts[date] = (counts[date] || 0) + 1;
}

mkdirSync(outputDirectory, { recursive: true });
for (const person of PEOPLE) {
  const file = join(outputDirectory, person.id + '.svg');
  const history = byPerson[person.id];
  writeFileSync(file, makeSvg(person, history, nowDate), 'utf8');
  console.log(file + ': ' + Object.values(history).reduce((a, b) => a + b, 0) +
    ' unique commits (' + Object.keys(history).length + ' days)');
}
