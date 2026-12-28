/* ---------- places ---------- */
const inRoom = (o, x, z) => x >= o.x - 0.01 && x <= o.x + o.w + 0.01 && z >= o.z - 0.01 && z <= o.z + o.d + 0.01;
const roomAt = (x, z, f) => [...plan().rooms.values()].find(r => r.floor === f && inRoom(r, x, z));
const slots = r => (r.rows || 0) * (r.cols || 0);
const rackName = r => (r.code ? r.code + ' · ' : '') + (r.name || tr(KINDS[r.kind]?.name || tr('Rack')));
const placed = i => {
  const r = i.rackId && S.racks.get(i.rackId);
  return r ? !!(i.row && i.col) : !!(i.roomId && S.rooms.get(i.roomId));
};
const cellKey = (r, c) => r + '-' + c;
const cellText = (rk, row, col) => {
  const own = rk.cells && rk.cells[cellKey(row, col)];
  const only = KINDS[rk.kind]?.only && tr(KINDS[rk.kind].only);
  const base =
    slots(rk) <= 1
      ? only || tr('Inside')
      : [rk.rows > 1 ? tr('Row {n}', { n: row }) : '', rk.cols > 1 ? tr('Column {n}', { n: col }) : ''].filter(Boolean).join(', ');
  return own ? own + ' (' + base + ')' : base;
};
const place = i => {
  const at = [...SPOTS, ...RSPOTS].find(s => s[0] === i.spot),
    spot = at && tr(at[1]);
  const rk = i.rackId && S.racks.get(i.rackId);
  if (rk) {
    const rm = roomAt(rk.x, rk.z, rk.floor);
    return {
      room: rm?.name || '',
      main: rackName(rk),
      detail: [
        i.row ? cellText(rk, i.row, i.col) : tr('Compartment not set'),
        spot,
        i.container && tr('inside {box}', { box: i.container }),
      ]
        .filter(Boolean)
        .join(', '),
    };
  }
  const rm = i.roomId && S.rooms.get(i.roomId);
  if (rm)
    return {
      room: rm.name,
      main: rm.name,
      detail: [spot || tr('Loose in the room'), i.container && tr('inside {box}', { box: i.container })].filter(Boolean).join(', '),
    };
  return null;
};
const placeLine = i => {
  const p = place(i);
  return p ? [p.main !== p.room && p.room, p.main, p.detail].filter(Boolean).join(' › ') : tr('Needs a place');
};
const itemsIn = (rid, row, col) => [...S.items.values()].filter(i => i.rackId === rid && (row == null || (i.row === row && i.col === col)));
const nextCode = () => {
  const used = new Set([...S.racks.values()].map(r => r.code));
  for (let n = 0; ; n++) if (!used.has(codeAt(n))) return codeAt(n);
};
const codeAt = n => (n > 25 ? String.fromCharCode(64 + Math.floor(n / 26)) : '') + String.fromCharCode(65 + (n % 26)); // A, B, … Z, AA
const daysTo = d => {
  const m = /^(\d+)-(\d+)-(\d+)$/.exec(d || '');
  if (!m) return null;
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return Math.round((new Date(+m[1], m[2] - 1, +m[3]) - t) / 864e5);
};
const expText = i => {
  const n = daysTo(i.expires);
  return n == null
    ? ''
    : n < 0
      ? tr('Expired')
      : n === 0
        ? tr('Expires today')
        : n <= 30
          ? tn(n, 'Expires tomorrow', 'Expires in {n} days')
          : '';
};

const categoryName = c => (CATS.includes(c) ? tr(c) : c || '');
const categoryKey = text =>
  CATS.find(
    c =>
      tr(c).toLowerCase() ===
      String(text || '')
        .trim()
        .toLowerCase(),
  ) || String(text || '').trim();

const search = () => {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  let list = [...S.items.values()];
  if (filter === '!sort') list = list.filter(i => !placed(i));
  else if (filter === '!exp') list = list.filter(i => expText(i));
  else if (filter) list = list.filter(i => i.category === filter);
  const scored = list
    .map(i => {
      const name = (i.name || '').toLowerCase(),
        rest = [i.category, categoryName(i.category), i.notes, i.container, placeLine(i)].join(' ').toLowerCase();
      let s = 0;
      for (const w of words) {
        if (name.startsWith(w)) s += 4;
        else if (name.includes(w)) s += 3;
        else if (rest.includes(w)) s += 1;
        else return null;
      }
      return { i, s };
    })
    .filter(Boolean);
  return scored.sort((a, b) => b.s - a.s || (b.i.updatedAt || 0) - (a.i.updatedAt || 0)).map(x => x.i);
};
