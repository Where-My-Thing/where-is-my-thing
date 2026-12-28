/* ---------- guided start: rooms and sizes in, a first plan out ---------- */
const ROOM_TYPES = {
  living: { name: 'Living room', w: 5, d: 4, color: 'wood', has: { sofa: 1, shelf: 1, table: 1 } },
  kitchen: { name: 'Kitchen', w: 3.5, d: 3, color: 'tile', has: { counter: 1, wall: 1, fridge: 1 } },
  bedroom: { name: 'Bedroom', w: 4, d: 3.5, color: 'rose', has: { bed: 1, wardrobe: 1 } },
  bath: { name: 'Bathroom', w: 2.5, d: 2, color: 'mint', has: { cabinet: 1 } },
  hall: { name: 'Hallway', w: 4, d: 1.5, color: 'plain', has: { cabinet: 1 } },
  kids: { name: 'Kids room', w: 3.5, d: 3.5, color: 'wood', has: { bed: 1, drawers: 1 } },
  office: { name: 'Office', w: 3, d: 3, color: 'plain', has: { table: 1, shelf: 1 } },
  store: { name: 'Store room', w: 2, d: 1.8, color: 'plain', has: { shelf: 1 } },
  other: { name: 'Other room', w: 3, d: 3, color: 'plain', has: {} },
};
const FURNITURE = ['bed', 'wardrobe', 'counter', 'fridge', 'wall', 'sofa', 'shelf', 'cabinet', 'drawers', 'table', 'box']; // placed in this order
let guide = null; // {step, rooms: [{id, type, name, w, d, has}], missing}

const guideRoom = type => {
  const t = ROOM_TYPES[type],
    same = guide.rooms.filter(r => r.type === type).length;
  return { id: uid(), type, name: tr(t.name) + (same ? ' ' + (same + 1) : ''), w: t.w, d: t.d, has: { ...t.has } };
};
const startGuide = () => {
  guide = { step: 1, rooms: [], missing: [] };
  for (const t of ['living', 'kitchen', 'hall', 'bedroom', 'bath']) guide.rooms.push(guideRoom(t));
};

/* put the rooms next to each other so that they form a compact home */
const packRooms = list => {
  const area = r => r.w * r.d,
    entry = list.find(r => r.type === 'hall') || list.find(r => r.type === 'living') || list[0];
  const order = [entry, ...list.filter(r => r !== entry).sort((a, b) => area(b) - area(a))].filter(Boolean),
    done = [];
  const touch = (a, b) => {
    const x = shared(a.x, a.x + a.w, b.x, b.x + b.w),
      z = shared(a.z, a.z + a.d, b.z, b.z + b.d);
    return Math.abs(x) < 0.01 && z > 0 ? z : Math.abs(z) < 0.01 && x > 0 ? x : 0;
  };
  for (const r of order) {
    let best = { x: 0, z: 0, score: done.length ? Infinity : 0 };
    for (const p of done)
      for (const [x, z] of [
        [p.x + p.w, p.z],
        [p.x + p.w, p.z + p.d - r.d],
        [p.x - r.w, p.z],
        [p.x - r.w, p.z + p.d - r.d],
        [p.x, p.z + p.d],
        [p.x + p.w - r.w, p.z + p.d],
        [p.x, p.z - r.d],
        [p.x + p.w - r.w, p.z - r.d],
      ]) {
        const n = { x, z, w: r.w, d: r.d };
        if (done.some(o => shared(x, x + r.w, o.x, o.x + o.w) > 0.01 && shared(z, z + r.d, o.z, o.z + o.d) > 0.01)) continue;
        const all = [...done, n],
          w = Math.max(...all.map(o => o.x + o.w)) - Math.min(...all.map(o => o.x)),
          d = Math.max(...all.map(o => o.z + o.d)) - Math.min(...all.map(o => o.z));
        const edges = done.map(o => touch(o, n)),
          score =
            w * d +
            0.6 * Math.max(w, d) ** 2 -
            edges.reduce((a, b) => a + b, 0) -
            (edges[0] > 1 ? 4 : 0) +
            (Math.max(...edges) < 1 ? 50 : 0);
        if (score < best.score - 1e-6) best = { x, z, score };
      }
    done.push({ ...r, x: best.x, z: best.z });
  }
  const x0 = Math.min(...done.map(r => r.x)),
    z0 = Math.min(...done.map(r => r.z));
  return done.map(r => ({ ...r, x: snap(r.x - x0), z: snap(r.z - z0) }));
};

const PIECE_COLOR = { bed: 'coral', sofa: 'sky', counter: 'white', fridge: 'white', drawers: 'white', table: 'white' };
const piece = (kind, x, z, rot, more) => {
  const k = KINDS[kind];
  return {
    id: uid(),
    kind,
    code: '',
    name: tr(k.name),
    x,
    z,
    w: k.w,
    d: k.d,
    h: k.h,
    rows: k.rows,
    cols: k.cols,
    rot,
    color: PIECE_COLOR[kind] || 'oak',
    floor: 'f1',
    ...more,
  };
};
const WALLS = [
  // rotation that puts the back against the wall, and whether the wall runs left to right
  { rot: 0, flat: true },
  { rot: 90, flat: false },
  { rot: 180, flat: true },
  { rot: 270, flat: false },
];

/* one door between a room and the part of the home already reached, a front door, and windows */
const placeOpenings = rooms => {
  const out = [],
    reached = [rooms[0]],
    left = rooms.slice(1);
  const edge = (a, b) => {
    // the shared piece of wall
    for (const [x, flat] of [
      [a.x + a.w, false],
      [a.x, false],
      [a.z + a.d, true],
      [a.z, true],
    ]) {
      const on = flat
        ? Math.abs(x - b.z) < 0.02 || Math.abs(x - b.z - b.d) < 0.02
        : Math.abs(x - b.x) < 0.02 || Math.abs(x - b.x - b.w) < 0.02;
      const from = flat ? Math.max(a.x, b.x) : Math.max(a.z, b.z),
        to = flat ? Math.min(a.x + a.w, b.x + b.w) : Math.min(a.z + a.d, b.z + b.d);
      if (on && to - from >= 1) return { at: x, flat, from, to };
    }
  };
  while (left.length) {
    let next = null;
    for (const a of reached) {
      for (const b of left) {
        const e = edge(a, b);
        if (e) {
          next = { b, e };
          break;
        }
      }
      if (next) break;
    }
    if (!next) break;
    const { b, e } = next,
      along = e.from + 0.6;
    out.push(piece('door', e.flat ? along : e.at, e.flat ? e.at : along, e.flat ? 0 : 90));
    reached.push(b);
    left.splice(left.indexOf(b), 1);
  }
  const outside = (r, width) => {
    // free stretches of outer wall, best in the middle
    const found = [];
    for (const [at, flat, dir] of [
      [r.z, true, -1],
      [r.z + r.d, true, 1],
      [r.x, false, -1],
      [r.x + r.w, false, 1],
    ]) {
      const from = flat ? r.x : r.z,
        len = flat ? r.w : r.d;
      for (let s = width / 2 + 0.1; s <= len - width / 2 - 0.1; s += 0.1) {
        const free = [-width / 2, 0, width / 2].every(o => {
          const p = from + s + o,
            q = at + dir * 0.2;
          return !rooms.some(m => (flat ? inRoom(m, p, q) : inRoom(m, q, p)));
        });
        if (free) found.push({ x: flat ? from + s : at, z: flat ? at : from + s, rot: flat ? 0 : 90, off: Math.abs(s - len / 2) });
      }
    }
    return found.sort((a, b) => a.off - b.off);
  };
  const clear = p => !out.some(o => hits(grown(footprint(o), 0.7), footprint(p)));
  for (const s of outside(rooms[0], 0.9)) {
    const p = piece('door', snap(s.x), snap(s.z), s.rot, { name: tr('Front door') });
    if (clear(p)) {
      out.push(p);
      break;
    }
  }
  for (const r of rooms)
    if (!['hall', 'store'].includes(r.type))
      for (const s of outside(r, 1.2)) {
        const p = piece('window', snap(s.x), snap(s.z), s.rot);
        if (clear(p)) {
          out.push(p);
          break;
        }
      }
  return out;
};

const placeFurniture = (room, openings) => {
  const done = [],
    missing = [],
    doors = openings.filter(o => o.kind === 'door').map(o => doorZone(o, 0.75)),
    windows = openings.filter(o => o.kind === 'window').map(o => grown(footprint(o), 0.1));
  const need = r => frontZone(r, r.kind === 'bed' || r.kind === 'table' ? 0.45 : 0.65);
  const inside = b => b.x0 >= room.x + 0.02 && b.x1 <= room.x + room.w - 0.02 && b.z0 >= room.z + 0.02 && b.z1 <= room.z + room.d - 0.02;
  const free = p => {
    const b = footprint(p),
      f = need(p),
      high = b.y0 > 1;
    if (!inside(b)) return false;
    if (!high && p.kind !== 'box' && !inside({ ...f, x0: f.x0 + 0.03, x1: f.x1 - 0.03, z0: f.z0 + 0.03, z1: f.z1 - 0.03 })) return false;
    if (!high && doors.some(d => hits(b, d))) return false;
    return done.every(
      o => !hits(b, footprint(o)) && (p.kind === 'box' || !hits(f, footprint(o))) && (o.kind === 'box' || !hits(b, need(o))),
    );
  };
  const atWall = kind => {
    let best = null;
    for (const { rot, flat } of WALLS) {
      const k = KINDS[kind],
        len = flat ? room.w : room.d,
        last = len - k.w / 2 - 0.05;
      for (let s = k.w / 2 + 0.05; s < last + 0.099; s += 0.1) {
        const on = Math.min(s, last),
          back = k.d / 2 + 0.05;
        const p = piece(
          kind,
          room.x + (flat ? on : rot === 90 ? back : room.w - back),
          room.z + (flat ? (rot === 0 ? back : room.d - back) : on),
          rot,
        );
        if (!free(p)) continue;
        const end = Math.min(s, len - s) - k.w / 2,
          b = footprint(p),
          counter = kind === 'wall' && done.find(o => o.kind === 'counter');
        let score =
          kind === 'bed' ? (end > 0.1 && end < 0.55 ? 2 : 0) + Math.abs(len / 2 - s) * 0.1 : kind === 'sofa' ? Math.abs(len / 2 - s) : end;
        if (b.y1 > 0.95 && windows.some(w => hits(grown(b, 0.1), w))) score += 3;
        if (counter) score += Math.hypot(p.x - counter.x, p.z - counter.z) * 5;
        if (!best || score < best.score - 1e-6) best = { p, score };
      }
    }
    return best?.p;
  };
  const inMiddle = kind => {
    let best = null;
    for (const rot of [0, 90])
      for (let x = room.x; x < room.x + room.w; x += 0.1)
        for (let z = room.z; z < room.z + room.d; z += 0.1) {
          const p = piece(kind, x, z, rot),
            b = grown(footprint(p), 0.6);
          if (!inside(b) || doors.some(d => hits(footprint(p), d)) || done.some(o => hits(b, footprint(o)) || hits(footprint(p), need(o))))
            continue;
          const score = Math.hypot(x - room.x - room.w / 2, z - room.z - room.d / 2);
          if (!best || score < best.score) best = { p, score };
        }
    return best?.p;
  };
  for (const kind of FURNITURE)
    for (let n = 0; n < (room.has[kind] || 0); n++) {
      const p = (kind === 'table' && room.type !== 'office' && inMiddle(kind)) || atWall(kind);
      if (p) {
        p.x = Math.round(p.x * 100) / 100;
        p.z = Math.round(p.z * 100) / 100;
        done.push(p);
      } else missing.push(tr(KINDS[kind].name) + ' (' + room.name + ')');
    }
  return { done, missing };
};

const buildGuide = () => {
  // refreshes the preview
  const rooms = guide.rooms.length ? packRooms(guide.rooms) : [],
    racks = rooms.length ? placeOpenings(rooms) : [];
  const openings = [...racks];
  let n = 0;
  guide.missing = [];
  if (guide.step === 2)
    for (const src of guide.rooms) {
      const r = placeFurniture(
        rooms.find(m => m.id === src.id),
        openings,
      );
      for (const p of r.done) {
        if (!KINDS[p.kind].only) p.code = codeAt(n++);
        racks.push(p);
      }
      guide.missing.push(...r.missing);
    }
  P.rooms = new Map(
    rooms.map(r => [r.id, { id: r.id, name: r.name, x: r.x, z: r.z, w: r.w, d: r.d, color: ROOM_TYPES[r.type].color, floor: 'f1' }]),
  );
  P.racks = new Map(racks.map(r => [r.id, r]));
  draw();
  if (G) fit();
};
