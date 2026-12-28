/* ---------- 3D ---------- */
let G = null; // everything three.js, or null where WebGL is missing
const stage = $('stage'),
  labels = $('labels');
const start3D = () => {
  if (!window.THREE) return;
  THREE.ColorManagement.legacyMode = false; // treat our hex colours as sRGB
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    return;
  }
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const el = renderer.domElement;
  stage.prepend(el);
  const scene = new THREE.Scene(),
    world = new THREE.Group(),
    ray = new THREE.Raycaster();
  scene.add(world);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa9b8e6, 0.72));
  const sun = new THREE.DirectionalLight(0xffffff, 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const grid = blueprintGrid();
  scene.add(grid);
  const persp = new THREE.PerspectiveCamera(38, 1, 0.1, 300),
    ortho = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 200);
  G = {
    renderer,
    el,
    scene,
    world,
    ray,
    sun,
    grid,
    persp,
    ortho,
    top: false,
    walls: false,
    racks: [],
    floors: [],
    cells: [],
    handle: null,
    tags: [],
    first: true,
  };
  el.addEventListener('pointerdown', down, true); // before the controls, so a drag on furniture is not also an orbit
  const mk = (cam, rotate) => {
    const c = new THREE.OrbitControls(cam, el);
    c.enableRotate = rotate;
    c.maxPolarAngle = rotate ? 1.45 : 0;
    c.screenSpacePanning = !rotate;
    c.zoomSpeed = 0.9;
    if (!rotate) {
      c.mouseButtons.LEFT = THREE.MOUSE.PAN;
      c.touches.ONE = THREE.TOUCH.PAN;
    }
    c.addEventListener('change', req);
    return c;
  };
  G.c3 = mk(persp, true);
  G.c2 = mk(ortho, false);
  G.c3.minDistance = 1.5;
  G.c3.maxDistance = 70;
  G.c2.enabled = false;
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  const sizeWatch = new ResizeObserver(() => {
    const w = stage.clientWidth,
      hh = stage.clientHeight;
    if (!w || !hh) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.setSize(w, hh);
    aim();
    req();
  });
  sizeWatch.observe(stage);
};
/* paper grid: a line every metre, a stronger one every five, fading out away from the home */
const blueprintGrid = () => {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { mid: { value: new THREE.Vector2() }, far: { value: 12 } },
    vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform vec2 mid;uniform float far;
    float line(float s){vec2 q=p/s,g=abs(fract(q-.5)-.5)/fwidth(q);return 1.-min(min(g.x,g.y),1.);}
    void main(){float a=max(line(1.)*.2,line(5.)*.42)*(1.-smoothstep(far*.45,far,distance(p,mid)));gl_FragColor=vec4(1.,1.,1.,a);}`,
  });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), m);
  g.geometry.translate(0, -0.07, 0);
  g.frustumCulled = false;
  return g;
};
const cam = () => (G.top ? G.ortho : G.persp),
  ctl = () => (G.top ? G.c2 : G.c3);
const aim = () => {
  const a = stage.clientWidth / Math.max(1, stage.clientHeight);
  G.persp.aspect = a;
  G.persp.updateProjectionMatrix();
  const s = G.span || 6;
  G.ortho.left = -s * a;
  G.ortho.right = s * a;
  G.ortho.top = s;
  G.ortho.bottom = -s;
  G.ortho.updateProjectionMatrix();
};
let raf = 0;
const req = () => {
  if (G && !raf)
    raf = requestAnimationFrame(() => {
      raf = 0;
      G.renderer.render(G.scene, cam());
      tagsAt();
    });
};

const mats = new Map();
const mat = (c, o = 1, basic) => {
  const k = c + o + !!basic;
  if (!mats.has(k))
    mats.set(
      k,
      new THREE[basic ? 'MeshBasicMaterial' : 'MeshLambertMaterial']({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 }),
    );
  return mats.get(k);
};
let unit, unitEdges, edgeMat, edgeSoft;
const block = (g, w, hh, d, x, y, z, m, edge) => {
  unit = unit || new THREE.BoxGeometry(1, 1, 1);
  unitEdges = unitEdges || new THREE.EdgesGeometry(unit);
  edgeMat = edgeMat || new THREE.LineBasicMaterial({ color: 0x22315f, transparent: true, opacity: 0.42 });
  edgeSoft = edgeSoft || new THREE.LineBasicMaterial({ color: 0x22315f, transparent: true, opacity: 0.12 });
  const b = new THREE.Mesh(unit, m);
  b.scale.set(w, hh, d);
  b.position.set(x, y, z);
  const solid = m.opacity >= 1;
  b.castShadow = solid;
  b.receiveShadow = solid;
  g.add(b);
  if (edge !== false) {
    const l = new THREE.LineSegments(unitEdges, solid ? edgeMat : edgeSoft);
    l.scale.copy(b.scale);
    l.position.copy(b.position);
    g.add(l);
  }
  return b;
};
const T = 0.03;
const cellBox = (r, row, col) => {
  // centre and size of a compartment inside the furniture, front is +z
  if (r.kind === 'table') return [0, r.h + 0.13, 0, r.w * 0.9, 0.26, r.d * 0.85];
  if (r.kind === 'bed') return [0, 0.12, 0, r.w * 0.94, 0.24, r.d * 0.94];
  if (r.kind === 'sofa') return [0, r.h * 0.62, r.d * 0.1, r.w * 0.7, 0.2, r.d * 0.5];
  const cw = (r.w - T) / r.cols,
    ch = (r.h - T) / r.rows;
  return [-r.w / 2 + T / 2 + cw * (col - 0.5), r.h - T / 2 - ch * (row - 0.5), 0, cw - T, ch - T, r.d - T];
};
const drawRack = (r, dim) => {
  const g = new THREE.Group(),
    o = dim ? 0.22 : 1,
    m = mat(COLORS[r.color] || COLORS.oak, o),
    pale = mat('#ffffff', o),
    k = r.kind,
    W = r.w,
    H = r.h,
    D = r.d;
  if (k === 'door') {
    block(g, W, H, 0.07, 0, H / 2, 0, mat('#b9824f', dim ? 0.3 : 1));
    block(g, 0.05, 0.05, 0.14, W / 2 - 0.1, H / 2, 0, mat('#ffd83a', 1), false);
  } else if (k === 'window') block(g, W, H, 0.09, 0, H / 2, 0, mat('#a9dcff', 0.75));
  else if (k === 'table') {
    block(g, W, 0.05, D, 0, H - 0.025, 0, m);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) block(g, 0.06, H - 0.05, 0.06, x * (W / 2 - 0.05), (H - 0.05) / 2, z * (D / 2 - 0.05), m, false);
  } else if (k === 'bed') {
    block(g, W, 0.12, D, 0, 0.3, 0, mat(COLORS.oak, o));
    block(g, W * 0.97, 0.16, D * 0.97, 0, 0.44, 0, pale);
    block(g, W * 0.98, 0.05, D * 0.62, 0, 0.54, D * 0.18, m);
    for (const x of [-0.24, 0.24]) block(g, W * 0.38, 0.1, 0.34, x * W, 0.57, -D / 2 + 0.27, pale);
    block(g, W, 0.5, 0.06, 0, 0.5, -D / 2, mat(COLORS.oak, o));
  } else if (k === 'sofa') {
    block(g, W, 0.4, D, 0, 0.2, 0, m);
    block(g, W, 0.42, 0.2, 0, 0.6, -D / 2 + 0.1, m);
    for (const x of [-1, 1]) block(g, 0.18, 0.58, D, x * (W / 2 - 0.09), 0.29, 0, m);
  } else if (k === 'box') {
    for (const x of [-1, 1]) block(g, T, H, D, (x * (W - T)) / 2, H / 2, 0, m);
    for (const z of [-1, 1]) block(g, W, H, T, 0, H / 2, (z * (D - T)) / 2, m);
    block(g, W, T, D, 0, T / 2, 0, m);
  } else {
    if (k === 'shelf') {
      for (const x of [-1, 1])
        for (const z of [-1, 1]) block(g, 0.045, H, 0.045, x * (W / 2 - 0.022), H / 2, z * (D / 2 - 0.022), m, false);
    } else {
      for (const x of [-1, 1]) block(g, T, H, D, (x * (W - T)) / 2, H / 2, 0, m);
      block(g, W, H, 0.02, 0, H / 2, -D / 2 + 0.01, m);
    }
    const ch = (H - T) / r.rows,
      cw = (W - T) / r.cols;
    for (let i = 0; i <= r.rows; i++) block(g, W, T, D, 0, T / 2 + ch * i, 0, m);
    if (k !== 'shelf') for (let i = 1; i < r.cols; i++) block(g, T, H, D - 0.02, -W / 2 + T / 2 + cw * i, H / 2, 0, m, false);
    if (k === 'counter') block(g, W + 0.04, 0.04, D + 0.04, 0, H + 0.02, 0, mat('#59617d', o));
    if (k === 'drawers')
      for (let a = 1; a <= r.rows; a++)
        for (let b = 1; b <= r.cols; b++) {
          const s = cellBox(r, a, b);
          block(g, s[3], s[4], 0.02, s[0], s[1], D / 2, m);
          block(g, Math.min(0.16, s[3] * 0.4), 0.02, 0.03, s[0], s[1], D / 2 + 0.02, mat('#22315f', o), false);
        }
  }
  return g;
};
const drawThings = (g, list, s, dim) => {
  // small parcels stand in for the recorded items
  const n = Math.min(list.length, 6),
    w = s[3] / Math.max(3, n);
  list.slice(0, n).forEach((i, k) => {
    const hh = clamp(s[4] * (0.45 + ((i.name || '').length % 5) * 0.09), 0.05, 0.3);
    block(
      g,
      w * 0.78,
      hh,
      Math.min(s[5] * 0.6, 0.28),
      s[0] - s[3] / 2 + w * (k + 0.5),
      s[1] - s[4] / 2 + hh / 2,
      s[2] + s[5] * 0.08,
      mat(catColor(i.category), dim ? 0.3 : 1),
      false,
    );
  });
};

/* white measuring lines, as on an architect's drawing */
const measure = (g, x0, z0, x1, z1, cls) => {
  const m = mat('#ffffff', 0.95, true),
    flat = z0 === z1,
    len = flat ? x1 - x0 : z1 - z0,
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2;
  block(g, flat ? len : 0.025, 0.01, flat ? 0.025 : len, x, 0.02, z, m, false);
  for (const e of [-1, 1])
    block(g, flat ? 0.025 : 0.24, 0.01, flat ? 0.24 : 0.025, flat ? x + (e * len) / 2 : x, 0.02, flat ? z : z + (e * len) / 2, m, false);
  G.tags.push({ t: meters(len), cls: 'dim' + (cls || ''), p: [x, 0.02, z] });
};
const roomBounds = () => {
  const l = [...plan().rooms.values()].filter(r => r.floor === floor);
  return l.length
    ? [Math.min(...l.map(r => r.x)), Math.min(...l.map(r => r.z)), Math.max(...l.map(r => r.x + r.w)), Math.max(...l.map(r => r.z + r.d))]
    : null;
};
const drawMeasures = () => {
  const b = roomBounds(),
    g = new THREE.Group(),
    one = view.name === 'room' && S.rooms.get(view.id);
  G.world.add(g);
  if ((b && ['plan', 'room', 'rackedit', 'checks'].includes(document.body.dataset.view)) || (b && isNew())) {
    measure(g, b[0], b[3] + 0.55, b[2], b[3] + 0.55);
    measure(g, b[0] - 0.55, b[1], b[0] - 0.55, b[3]);
  }
  if (one && one.floor === floor && !isNew()) {
    measure(g, one.x + 0.1, one.z + 0.35, one.x + one.w - 0.1, one.z + 0.35, ' own');
    measure(g, one.x + 0.35, one.z + 0.1, one.x + 0.35, one.z + one.d - 0.1, ' own');
    G.tags.slice(-2).forEach((t, n) => {
      t.t = meters(n ? one.d : one.w);
    });
  }
  const area = [...plan().rooms.values()].filter(r => r.floor === floor).reduce((a, r) => a + r.w * r.d, 0),
    name = isNew() ? '' : floorsOf().find(f => f.id === floor)?.name || '';
  $('plate').hidden = !area;
  $('plate').replaceChildren(
    ...[name && h('b', null, name), h('span', null, areaText(area)), h('span', null, tr('Grid {size}', { size: '1 m' }))].filter(Boolean),
  );
};
const areaText = a => a.toLocaleString(lang, { maximumFractionDigits: 1 }) + ' m²';

const hitItems = () => {
  // which items the yellow marks point at
  if (view.name === 'item') {
    const i = S.items.get(view.id);
    return i ? [i] : [];
  }
  if (view.name === 'find' && (q.trim() || filter)) return search();
  return [];
};
const draw = () => {
  if (!G) return;
  const D = plan(),
    ghost = isNew();
  G.world.traverse(o => {
    if (o.userData.own) o.geometry.dispose();
  });
  G.world.clear();
  G.racks = [];
  G.floors = [];
  G.cells = [];
  G.handle = null;
  G.tags = [];
  const warned = new Set(view.name === 'checks' ? openProblems().flatMap(p => p.ids) : []),
    found = hitItems(),
    hitCells = new Map(),
    hitRooms = [];
  for (const i of found) {
    const r = i.rackId && S.racks.get(i.rackId);
    if (r) {
      const k = r.id + '|' + (i.row || 0) + '|' + (i.col || 0);
      hitCells.set(k, [...(hitCells.get(k) || []), i]);
    } else if (i.roomId) hitRooms.push(i);
  }
  const focus = hitCells.size || hitRooms.length;
  const cellOn =
    view.name === 'form' && draft?.rackId
      ? { id: draft.rackId, r: draft.row, c: draft.col }
      : view.name === 'rack'
        ? { id: view.id, r: cellSel?.r, c: cellSel?.c }
        : null;
  for (const r of D.rooms.values()) {
    if (r.floor !== floor) continue;
    const g = new THREE.Group();
    const sel = view.name === 'room' && view.id === r.id;
    const f = block(g, r.w, 0.05, r.d, r.x + r.w / 2, -0.025, r.z + r.d / 2, mat(FLOORS[r.color] || FLOORS.plain, 1));
    f.castShadow = false;
    f.userData.room = r.id;
    G.floors.push(f);
    const hh = G.walls ? 2.4 : 0.35,
      m = mat('#ffffff', G.walls ? 0.32 : 1),
      t = 0.07;
    for (const [w, d, x, z] of [
      [r.w + t, t, r.x + r.w / 2, r.z],
      [r.w + t, t, r.x + r.w / 2, r.z + r.d],
      [t, r.d - t, r.x, r.z + r.d / 2],
      [t, r.d - t, r.x + r.w, r.z + r.d / 2],
    ])
      block(g, w, hh, d, x, hh / 2, z, m);
    if (sel) {
      for (const [w, d, x, z] of [
        [r.w, 0.1, r.x + r.w / 2, r.z],
        [r.w, 0.1, r.x + r.w / 2, r.z + r.d],
        [0.1, r.d, r.x, r.z + r.d / 2],
        [0.1, r.d, r.x + r.w, r.z + r.d / 2],
      ])
        block(g, w, 0.06, d, x, hh + 0.04, z, mat('#ffd83a', 1, true), false);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), mat('#ffd83a', 1));
      b.userData = { own: true };
      b.position.set(r.x + r.w, hh + 0.12, r.z + r.d);
      if (!r.fixed) {
        g.add(b);
        G.handle = b;
      }
    }
    const loose = [...S.items.values()].filter(i => !i.rackId && i.roomId === r.id);
    const at = s => {
      const c = (s || 'c').split('');
      return [
        r.x + (c.includes('w') ? 0.35 : c.includes('e') ? r.w - 0.35 : r.w / 2),
        r.z + (c.includes('n') ? 0.35 : c.includes('s') ? r.d - 0.35 : r.d / 2),
      ];
    };
    const seen = {};
    for (const i of loose.slice(0, 40)) {
      const [x, z] = at(i.spot),
        n = (seen[i.spot] = (seen[i.spot] || 0) + 1),
        hit = hitRooms.includes(i);
      if (n > 8 && !hit) continue;
      block(
        g,
        0.24,
        0.24,
        0.24,
        x + (((n - 1) % 3) - 1) * 0.27 * (n > 1 ? 1 : 0),
        0.12 + Math.floor((n - 1) / 3) * 0.25,
        z,
        hit ? mat('#ffd83a', 1, true) : mat(catColor(i.category), focus ? 0.3 : 1),
      );
      if (hit && found.length <= 12) G.tags.push({ t: i.name, cls: 'hit', p: [x, 0.6, z] });
    }
    G.world.add(g);
    G.tags.push({ t: r.name, cls: 'room' + (sel ? ' sel' : ''), p: [r.x + r.w / 2, 0.02, r.z + r.d / 2 + (r.d > 2.4 ? 0.35 : 0)] });
  }
  for (const r of D.racks.values()) {
    if (r.floor !== floor) continue;
    const has = [...hitCells.keys()].some(k => k.startsWith(r.id + '|')),
      sel = (view.name === 'rackedit' || view.name === 'rack') && view.id === r.id;
    const dim = focus && !has,
      g = drawRack(r, dim),
      y = KINDS[r.kind]?.y || 0;
    g.position.set(r.x, y, r.z);
    g.rotation.y = ((r.rot || 0) * Math.PI) / 180;
    const hull = block(g, r.w, r.h, Math.max(r.d, 0.2), 0, r.h / 2, 0, mat('#ffffff', 0.01), false);
    hull.visible = false;
    hull.userData.rack = r.id;
    G.racks.push(hull);
    for (let a = 1; a <= r.rows; a++)
      for (let b = 1; b <= r.cols; b++) {
        const s = cellBox(r, a, b),
          list = ghost ? [] : itemsIn(r.id, a, b);
        if (r.kind !== 'drawers' && list.length) drawThings(g, list, s, dim);
        const pick = block(g, s[3], s[4], s[5], s[0], s[1], s[2], mat('#ffffff', 0.01), false);
        pick.visible = false;
        pick.userData = { rack: r.id, r: a, c: b };
        G.cells.push(pick);
        const hit = hitCells.get(r.id + '|' + a + '|' + b),
          on = cellOn && cellOn.id === r.id && cellOn.r === a && cellOn.c === b;
        if (hit || on) block(g, s[3] + 0.02, s[4] + 0.02, s[5] + 0.06, s[0], s[1], s[2], mat('#ffd83a', 0.78, true));
      }
    if (sel || warned.has(r.id))
      for (const [w, d, x, z] of [
        [r.w + 0.16, 0.04, 0, r.d / 2 + 0.08],
        [r.w + 0.16, 0.04, 0, -r.d / 2 - 0.08],
        [0.04, r.d + 0.16, r.w / 2 + 0.08, 0],
        [0.04, r.d + 0.16, -r.w / 2 - 0.08, 0],
      ])
        block(g, w, 0.04, d, x, 0.05, z, mat(sel ? '#ffd83a' : '#ff9a3d', 1, true), false);
    G.world.add(g);
    if (has) {
      const ks = [...hitCells].filter(([k]) => k.startsWith(r.id + '|'));
      const n = ks.reduce((a, [, l]) => a + l.length, 0);
      const [, ra, cb] = ks[0][0].split('|');
      G.tags.push({
        t: (r.code || r.name || tr('Here')) + (ks.length === 1 && +ra ? ' · ' + cellText(r, +ra, +cb) : ' · ' + plural(n, 'match')),
        cls: 'hit',
        p: [r.x, y + r.h + 0.35, r.z],
      });
    } else if (slots(r) && (r.code || sel) && !focus)
      G.tags.push({ t: r.code || r.name, cls: 'rack' + (sel ? ' sel' : warned.has(r.id) ? ' warn' : ''), p: [r.x, y + r.h + 0.12, r.z] });
  }
  drawMeasures();
  labels.replaceChildren(...G.tags.map(t => (t.el = h('div', { class: t.cls }, t.t))));
  if (G.first && D.rooms.size) {
    G.first = false;
    fit();
  }
  req();
};
let vec;
const tagsAt = () => {
  vec = vec || new THREE.Vector3();
  const w = stage.clientWidth,
    hh = stage.clientHeight,
    c = cam();
  for (const t of G.tags) {
    vec.set(...t.p).project(c);
    const off = vec.z > 1 || Math.abs(vec.x) > 1.1 || Math.abs(vec.y) > 1.1;
    t.el.style.visibility = off ? 'hidden' : '';
    if (!off)
      t.el.style.transform = `translate(${(((vec.x + 1) / 2) * w).toFixed(1)}px,${(((1 - vec.y) / 2) * hh).toFixed(1)}px) translate(-50%,-50%)`;
  }
};
const bounds = () => {
  const D = plan();
  let a = 1e9,
    b = 1e9,
    c = -1e9,
    d = -1e9;
  for (const r of D.rooms.values())
    if (r.floor === floor) {
      a = Math.min(a, r.x);
      b = Math.min(b, r.z);
      c = Math.max(c, r.x + r.w);
      d = Math.max(d, r.z + r.d);
    }
  for (const r of D.racks.values())
    if (r.floor === floor) {
      a = Math.min(a, r.x - 0.5);
      b = Math.min(b, r.z - 0.5);
      c = Math.max(c, r.x + 0.5);
      d = Math.max(d, r.z + 0.5);
    }
  return a > c ? [0, 0, 4, 4] : [a, b, c, d];
};
const still = matchMedia('(prefers-reduced-motion:reduce)');
let tween = 0;
const flyTo = (target, offset, span) => {
  const c3 = G.c3,
    c2 = G.c2,
    t0 = (G.top ? c2 : c3).target.clone(),
    t1 = new THREE.Vector3(...target),
    p0 = G.persp.position.clone(),
    p1 = t1.clone().add(new THREE.Vector3(...offset)),
    s0 = G.span || span,
    id = ++tween,
    z0 = G.ortho.zoom;
  const at = k => {
    const e = 1 - (1 - k) ** 3;
    c3.target.lerpVectors(t0, t1, e);
    G.persp.position.lerpVectors(p0, p1, e);
    c2.target.copy(c3.target);
    c2.target.y = 0;
    G.ortho.position.set(c2.target.x, 50, c2.target.z);
    G.span = s0 + (span - s0) * e;
    G.ortho.zoom = z0 + (1 - z0) * e;
    aim();
    c3.update();
    c2.update();
    req();
  };
  if (still.matches || document.hidden) {
    at(1);
    return;
  }
  const s = performance.now(),
    go = () => {
      if (id !== tween) return;
      const k = clamp((performance.now() - s) / 450, 0, 1);
      at(k);
      if (k < 1) requestAnimationFrame(go);
    };
  go();
};
const fit = () => {
  if (!G) return;
  const [a, b, c, d] = bounds(),
    w = c - a + 1,
    dd = d - b + 1,
    asp = stage.clientWidth / Math.max(1, stage.clientHeight),
    x = (a + c) / 2,
    z = (b + d) / 2;
  const H = stage.clientHeight,
    bar = view.name === 'form' && innerWidth <= 820 ? 14 : 62,
    up1 = 1 - (2 * bar) / H,
    low = 1 - (2 * 52) / H,
    s = Math.max(dd / 2 / Math.min(up1, low), w / 2 / asp) * 1.02,
    dir = new THREE.Vector3(0.22, 0.78, 0.62),
    mid = new THREE.Vector3(x, 0.3, z),
    c0 = G.persp.clone(),
    v = new THREE.Vector3();
  let far = 4;
  c0.aspect = asp;
  c0.updateProjectionMatrix();
  for (; far < 65; far *= 1.04) {
    c0.position.copy(mid).addScaledVector(dir, far);
    c0.lookAt(mid);
    c0.updateMatrixWorld();
    if (
      [
        [a - 0.4, b],
        [c, b],
        [a - 0.4, d + 0.5],
        [c, d + 0.5],
      ].every(([X, Z]) =>
        [0, 1.9].every(Y => {
          v.set(X, Y, Z).project(c0);
          return Math.abs(v.x) < 0.94 && v.y < up1 && v.y > -low;
        }),
      )
    )
      break;
  }
  G.sun.position.set(x - 6, 14, z + 8);
  G.sun.target.position.set(x, 0, z);
  const sc = G.sun.shadow.camera,
    m = Math.max(w, dd) * 0.8 + 2;
  sc.left = sc.bottom = -m;
  sc.right = sc.top = m;
  sc.far = 50;
  sc.updateProjectionMatrix();
  G.grid.material.uniforms.mid.value.set(x, z);
  G.grid.material.uniforms.far.value = Math.max(w, dd) * 1.7 + 4;
  flyTo([x, 0.3, z], [far * 0.22, far * 0.78, far * 0.62], s);
};
const lookAt = r => {
  if (!G || !r) return;
  if (r.floor !== floor) {
    floor = r.floor;
    drawFloors();
    draw();
  }
  const a = ((r.rot || 0) * Math.PI) / 180,
    k = 3.6 * Math.max(1, (0.9 * stage.clientHeight) / Math.max(1, stage.clientWidth));
  flyTo([r.x, (KINDS[r.kind]?.y || 0) + r.h / 2, r.z], [Math.sin(a + 0.45) * k, k * 0.72, Math.cos(a + 0.45) * k], 2.6);
};
const setTop = on => {
  if (!G) return;
  G.top = on;
  G.c3.enabled = !on;
  G.c2.enabled = on;
  $('v3').setAttribute('aria-pressed', !on);
  $('v2').setAttribute('aria-pressed', on);
  fit();
};

/* pointer: tap selects, dragging furniture moves it while planning */
let drag = null,
  toldFixed = false;
const cast = (e, list) => {
  const b = G.el.getBoundingClientRect();
  G.ray.setFromCamera({ x: ((e.clientX - b.left) / b.width) * 2 - 1, y: 1 - ((e.clientY - b.top) / b.height) * 2 }, cam());
  return Array.isArray(list) ? G.ray.intersectObjects(list, false)[0] : G.ray.ray.intersectPlane(list, new THREE.Vector3());
};
let ground;
const planning = () => ['plan', 'room', 'rackedit', 'checks'].includes(view.name) && !isNew() && !ro;
function down(e) {
  if (e.button) return;
  if (drag) {
    drag.multi = true;
    if (drag.kind && drag.moved) {
      changed();
    }
    drag.kind = '';
    ctl().enabled = true;
    return;
  }
  tween++;
  ground = ground || new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  if (!planning()) return;
  const p = cast(e, ground);
  if (!p) return;
  const hd = G.handle && cast(e, [G.handle]),
    rk = !hd && cast(e, G.racks),
    fl = !hd && !rk && cast(e, G.floors);
  if (hd) {
    const r = S.rooms.get(view.id);
    Object.assign(drag, { kind: 'size', o: { ...r }, p });
  } else if (rk) {
    const r = S.racks.get(rk.object.userData.rack);
    if (r?.fixed) drag.fixed = true;
    else if (r) Object.assign(drag, { kind: 'rack', o: { ...r }, p });
  } else if (fl && view.name === 'room' && fl.object.userData.room === view.id) {
    const r = S.rooms.get(view.id);
    if (r.fixed) drag.fixed = true;
    else
      Object.assign(drag, {
        kind: 'room',
        o: { ...r },
        p,
        racks: [...S.racks.values()].filter(k => k.floor === r.floor && roomAt(k.x, k.z, k.floor)?.id === r.id).map(k => ({ ...k })),
      });
  }
  if (drag.kind) ctl().enabled = false;
}
const wallSnap = r => {
  const rooms = [...S.rooms.values()].filter(m => m.floor === r.floor);
  if (r.kind === 'door' || r.kind === 'window') {
    let best = null;
    for (const m of rooms)
      for (const [ax, at, lo, hi] of [
        ['z', m.z, m.x, m.x + m.w],
        ['z', m.z + m.d, m.x, m.x + m.w],
        ['x', m.x, m.z, m.z + m.d],
        ['x', m.x + m.w, m.z, m.z + m.d],
      ]) {
        const along = ax === 'z' ? r.x : r.z,
          gap = Math.abs((ax === 'z' ? r.z : r.x) - at);
        if (along >= lo && along <= hi && gap < 0.7 && (!best || gap < best.gap)) best = { ax, at, gap };
      }
    if (best) {
      r[best.ax] = best.at;
      r.rot = best.ax === 'z' ? 0 : 90;
    }
    return r;
  }
  const m = rooms.find(m => inRoom(m, r.x, r.z));
  if (!m) return r;
  const side = (r.rot || 0) % 180 !== 0,
    w = side ? r.d : r.w,
    d = side ? r.w : r.d,
    g = 0.04;
  if (Math.abs(r.x - w / 2 - m.x) < 0.22) r.x = m.x + w / 2 + g;
  else if (Math.abs(r.x + w / 2 - m.x - m.w) < 0.22) r.x = m.x + m.w - w / 2 - g;
  if (Math.abs(r.z - d / 2 - m.z) < 0.22) r.z = m.z + d / 2 + g;
  else if (Math.abs(r.z + d / 2 - m.z - m.d) < 0.22) r.z = m.z + m.d - d / 2 - g;
  return r;
};
const roomSnap = r => {
  for (const m of S.rooms.values())
    if (m.id !== r.id && m.floor === r.floor) {
      for (const [a, b] of [
        [r.x, m.x + m.w],
        [r.x + r.w, m.x],
        [r.x, m.x],
        [r.x + r.w, m.x + m.w],
      ])
        if (Math.abs(a - b) < 0.2) {
          r.x += b - a;
          break;
        }
      for (const [a, b] of [
        [r.z, m.z + m.d],
        [r.z + r.d, m.z],
        [r.z, m.z],
        [r.z + r.d, m.z + m.d],
      ])
        if (Math.abs(a - b) < 0.2) {
          r.z += b - a;
          break;
        }
    }
  return r;
};
function move(e) {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
  drag.moved = true;
  if (!drag.kind) return;
  const p = cast(e, ground);
  if (!p) return;
  const dx = p.x - drag.p.x,
    dz = p.z - drag.p.z,
    o = drag.o;
  if (drag.kind === 'rack') S.racks.set(o.id, wallSnap({ ...o, x: snap(o.x + dx), z: snap(o.z + dz) }));
  else if (drag.kind === 'size') S.rooms.set(o.id, { ...o, w: clamp(snap(o.w + dx), 1, 20), d: clamp(snap(o.d + dz), 1, 20) });
  else {
    const n = roomSnap({ ...o, x: snap(o.x + dx), z: snap(o.z + dz) });
    S.rooms.set(o.id, n);
    for (const k of drag.racks) S.racks.set(k.id, { ...k, x: k.x + n.x - o.x, z: k.z + n.z - o.z });
  }
  draw();
}
function up(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  if (G) {
    G.c3.enabled = !G.top;
    G.c2.enabled = G.top;
  }
  if (e.type === 'pointercancel' || d.multi) {
    if (d.kind || d.o) {
      put(d.kind === 'rack' ? 'racks' : 'rooms', d.o.id, d.o);
      changed();
    }
    return;
  }
  if (d.moved) {
    if (d.fixed && !toldFixed) {
      toldFixed = true;
      toast(tr('This is fixed. Tap it and choose Unfix position to move it'));
    }
    if (!d.kind) return;
    const c = d.kind === 'rack' ? 'racks' : 'rooms',
      now = S[c].get(d.o.id),
      ops = [[c, d.o.id, now]];
    S[c].set(d.o.id, d.o);
    for (const k of d.racks || []) {
      ops.push(['racks', k.id, S.racks.get(k.id)]);
      S.racks.set(k.id, k);
    }
    commit(ops, tr('Moved'), true);
    if (d.kind === 'rack') go({ name: 'rackedit', id: d.o.id });
    else render();
    return;
  }
  if (e.target !== G.el) return;
  tap(e);
}
const tap = e => {
  if (isNew()) return;
  if (planning()) {
    const k = cast(e, G.racks);
    if (k) return go({ name: 'rackedit', id: k.object.userData.rack });
    const f = cast(e, G.floors);
    return go(f ? { name: 'room', id: f.object.userData.room } : { name: 'plan' });
  }
  const c = cast(e, G.cells),
    f = cast(e, G.floors);
  if (view.name === 'form' && draft && !ro) {
    if (c) {
      const u = c.object.userData;
      Object.assign(draft, { rackId: u.rack, roomId: null, row: u.r, col: u.c, spot: draft.rackId ? draft.spot : '' });
      render();
      draw();
    } else if (f) {
      Object.assign(draft, { rackId: null, row: null, col: null, roomId: f.object.userData.room, spot: '' });
      render();
      draw();
    }
    return;
  }
  if (c) {
    const u = c.object.userData;
    cellSel = { r: u.r, c: u.c };
    go({ name: 'rack', id: u.rack });
  }
};
