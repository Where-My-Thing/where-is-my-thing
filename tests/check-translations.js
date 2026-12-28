// Run with: node tests/check-translations.js
// Lists texts that a language file does not translate yet, and entries that the app no longer uses.
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const js = fs.readdirSync(path.join(root, 'js')).map(f => [f, read('js/' + f)]);
const box = vm.createContext({});
vm.runInContext(
  read('js/i18n.js').split('const pickLanguage')[0] +
    read('js/data.js') +
    read('js/guide.js').split('let guide')[0] +
    ';this.out={LANGS,KINDS,COLORS,FLOORS,CATS,SPOTS,RSPOTS,HINTS,LAYOUTS,ROOM_TYPES,NOUNS}',
  box,
);
const d = box.out,
  used = new Set();
for (const [, src] of js) {
  for (const m of src.matchAll(/\btr\(\s*'((?:[^'\\]|\\.)*)'/g)) used.add(m[1]);
  for (const m of src.matchAll(/\btn\(\s*\w+,\s*'[^']*',\s*'([^']*)'/g)) used.add(m[1]);
}
for (const m of read('js/checks.js').matchAll(/'(\{a\}[^']*\.)'/g)) used.add(m[1]);
for (const a of ['blocked', 'tight'])
  for (const b of ['{b}.', 'the wall.']) used.add(`{a} is ${a}: {gap} free in front of it, because of ${b}`);
for (const m of read('index.html').matchAll(/data-t(?:-label)?="([^"]*)"/g)) used.add(m[1]);
for (const n of Object.values(d.NOUNS)) used.add(n[1]);
for (const k of Object.values(d.KINDS)) {
  used.add(k.name);
  if (k.only) used.add(k.only);
}
for (const l of [
  Object.keys(d.COLORS),
  Object.keys(d.FLOORS),
  d.CATS,
  [...d.SPOTS, ...d.RSPOTS].map(s => s[1]),
  Object.values(d.HINTS),
  Object.keys(d.LAYOUTS),
  Object.values(d.ROOM_TYPES).map(r => r.name),
])
  l.forEach(x => used.add(x));
for (const l of Object.values(d.LAYOUTS)) for (const o of [...l.rooms, ...l.racks]) if (o.name) used.add(o.name);
used.delete('');
let bad = 0;
for (const f of fs.readdirSync(path.join(root, 'lang')).filter(f => f.endsWith('.js'))) {
  vm.runInContext(read('lang/' + f), box);
  const have = d.LANGS[f.slice(0, -3)].text,
    missing = [...used].filter(k => !(k in have)),
    extra = Object.keys(have).filter(k => !used.has(k));
  console.log(f + ': ' + (used.size - missing.length) + ' of ' + used.size + ' texts translated');
  missing.forEach(k => console.log('  missing: ' + k));
  extra.forEach(k => console.log('  not used: ' + k));
  bad += missing.length;
}
process.exit(bad ? 1 : 0);
