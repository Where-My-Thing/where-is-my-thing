/* ---------- layout check: what would not work in the real room ---------- */
const COMFORT = 0.6; // metres to walk past or open a door
const TIGHT = 0.3;
const STORAGE = ['shelf', 'cabinet', 'wardrobe', 'drawers', 'counter', 'wall', 'fridge'];
const isOpening = r => r.kind === 'door' || r.kind === 'window';
const FRONT = { 0: [0, 1], 90: [1, 0], 180: [0, -1], 270: [-1, 0] }; // which way the front points

const footprint = r => {
  const side = (r.rot || 0) % 180 !== 0,
    w = (side ? r.d : r.w) / 2,
    d = (side ? r.w : r.d) / 2;
  const y = KINDS[r.kind]?.y || 0;
  return { x0: r.x - w, x1: r.x + w, z0: r.z - d, z1: r.z + d, y0: y, y1: y + r.h };
};
const grown = (b, by) => ({ ...b, x0: b.x0 - by, x1: b.x1 + by, z0: b.z0 - by, z1: b.z1 + by });
const shared = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
const hits = (a, b, by = 0) =>
  shared(a.x0, a.x1, b.x0, b.x1) > by && shared(a.z0, a.z1, b.z0, b.z1) > by && shared(a.y0, a.y1, b.y0, b.y1) > 0.02;
/* the free strip that a piece needs in front of it */
const frontZone = (r, depth) => {
  const b = footprint(r),
    [fx, fz] = FRONT[r.rot || 0] || FRONT[0],
    z = { ...b };
  if (fx > 0) {
    z.x0 = b.x1;
    z.x1 = b.x1 + depth;
  } else if (fx < 0) {
    z.x1 = b.x0;
    z.x0 = b.x0 - depth;
  }
  if (fz > 0) {
    z.z0 = b.z1;
    z.z1 = b.z1 + depth;
  } else if (fz < 0) {
    z.z1 = b.z0;
    z.z0 = b.z0 - depth;
  }
  return z;
};
const doorZone = (r, depth = COMFORT) => {
  const b = footprint(r),
    side = (r.rot || 0) % 180 !== 0,
    in_ = 0.06;
  return side
    ? { ...b, x0: r.x - depth, x1: r.x + depth, z0: b.z0 + in_, z1: b.z1 - in_ }
    : { ...b, z0: r.z - depth, z1: r.z + depth, x0: b.x0 + in_, x1: b.x1 - in_ };
};
const under = (low, high) => (high.kind === 'table' || high.kind === 'bed') && low.h <= high.h - 0.04 && low.kind !== high.kind;

/* distance from the front of a piece to the wall, or to the nearest other piece */
const gapInFront = (r, room, others) => {
  const [fx, fz] = FRONT[r.rot || 0] || FRONT[0],
    b = footprint(r);
  const wall = fx > 0 ? room.x + room.w - b.x1 : fx < 0 ? b.x0 - room.x : fz > 0 ? room.z + room.d - b.z1 : b.z0 - room.z;
  let gap = wall,
    by = null;
  for (const o of others) {
    const c = footprint(o);
    if (shared(b.y0, b.y1, c.y0, c.y1) < 0.02 || hits(b, c, 0.02)) continue;
    const wide = fx ? shared(b.z0, b.z1, c.z0, c.z1) : shared(b.x0, b.x1, c.x0, c.x1);
    if (wide < 0.12) continue;
    const g = fx > 0 ? c.x0 - b.x1 : fx < 0 ? b.x0 - c.x1 : fz > 0 ? c.z0 - b.z1 : b.z0 - c.z1;
    if (g > -0.02 && g < gap) {
      gap = g;
      by = o;
    }
  }
  return { gap: Math.max(0, gap), by, wall };
};

/* returns [{key, ids, level: 'bad'|'tight', text, turn}] for one floor, or for every floor */
const layoutProblems = (data, onFloor) => {
  const out = [],
    rooms = [...data.rooms.values()],
    racks = [...data.racks.values()].filter(r => !onFloor || r.floor === onFloor);
  const add = (type, level, list, text, values, more) =>
    out.push({
      key: [type, ...list.map(o => o.id).sort()].join(':'),
      ids: list.map(o => o.id),
      floor: list[0].floor,
      level,
      text: tr(text, values),
      ...more,
    });
  const solid = racks.filter(r => !isOpening(r)),
    doors = racks.filter(r => r.kind === 'door');
  const roomOf = r => rooms.find(m => m.floor === r.floor && inRoom(m, r.x, r.z));

  rooms.forEach((a, i) =>
    rooms.slice(i + 1).forEach(b => {
      if ((onFloor && a.floor !== onFloor) || a.floor !== b.floor) return;
      if (shared(a.x, a.x + a.w, b.x, b.x + b.w) > 0.12 && shared(a.z, a.z + a.d, b.z, b.z + b.d) > 0.12)
        add('rooms', 'bad', [a, b], '{a} and {b} overlap.', { a: a.name, b: b.name });
    }),
  );
  solid.forEach((r, i) => {
    const b = footprint(r),
      room = roomOf(r),
      a = rackName(r),
      near = solid.filter(o => o !== r && o.floor === r.floor);
    for (const o of solid.slice(i + 1))
      if (o.floor === r.floor && hits(b, footprint(o), 0.05) && !under(r, o) && !under(o, r))
        add('overlap', 'bad', [r, o], '{a} and {b} overlap.', { a, b: rackName(o) });
    for (const d of doors)
      if (d.floor === r.floor && b.y0 < 1 && hits(b, doorZone(d), 0.03))
        add('door', 'bad', [r, d], '{a} stands in front of {b}.', { a, b: rackName(d) });
    if (!room) {
      if (rooms.some(m => m.floor === r.floor)) add('outside', 'bad', [r], '{a} stands outside every room.', { a });
      return;
    }
    if (b.x0 < room.x - 0.1 || b.x1 > room.x + room.w + 0.1 || b.z0 < room.z - 0.1 || b.z1 > room.z + room.d + 0.1)
      add('wall', 'bad', [r], '{a} goes through a wall.', { a });
    if (!STORAGE.includes(r.kind)) return;
    const front = gapInFront(r, room, near);
    if (front.gap >= COMFORT) return;
    const turned = { ...r, rot: ((r.rot || 0) + 180) % 360 },
      back = gapInFront(turned, room, near);
    if (front.wall < 0.25 && back.gap > front.gap + 0.2)
      return add('facing', 'bad', [r], '{a} faces the wall. Its front should point into the room.', { a }, { turn: turned.rot });
    const why = front.by ? 'of {b}.' : 'of the wall.',
      level = front.gap < TIGHT ? 'bad' : 'tight';
    const text =
      level === 'bad' ? '{a} is blocked: {gap} free in front of it, because ' : '{a} is tight: {gap} free in front of it, because ';
    add('front', level, front.by ? [r, front.by] : [r], text + why, { a, gap: centimeters(front.gap), b: front.by && rackName(front.by) });
  });
  return out.sort((a, b) => (a.level === 'bad' ? 0 : 1) - (b.level === 'bad' ? 0 : 1));
};
const ignored = () => S.home.get('main')?.ignored || [];
const openProblems = () => (isNew() ? [] : layoutProblems(S).filter(p => !ignored().includes(p.key)));
