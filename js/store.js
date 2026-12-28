/* ---------- small helpers ---------- */
const $ = id => document.getElementById(id);
const h = (tag, props, ...kids) => {
  // builds elements; saved text only ever becomes text, never markup
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else if (k === 'checked') e.checked = v;
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  if (tag === 'select' && props && props.value != null) queueMicrotask(() => {});
  for (const k of kids.flat(3)) if (k != null && k !== false) e.append(k);
  if (tag === 'select' && props && props.value != null) e.value = props.value;
  return e;
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d) => {
  v = parseFloat(v);
  return Number.isFinite(v) ? v : d;
};
const snap = v => Math.round(v * 20) / 20;
const blobUrl = id => (window.localPhotos ? window.localPhotos.get(id) || '' : '/_blob/' + encodeURIComponent(id));

/* ---------- state ---------- */
const S = { rooms: new Map(), racks: new Map(), items: new Map(), home: new Map() };
const P = { rooms: new Map(), racks: new Map(), items: new Map() }; // preview layout before anything is saved
let layoutName = tr('One bedroom'),
  loaded = false,
  offline = false,
  problem = '';
let db = null,
  assets = null,
  downloads = null;
let view = { name: 'find' },
  floor = 'f1',
  q = '',
  filter = '',
  cellSel = null,
  draft = null;
const blobs = new Map(); // photo id -> {blob,url} for photos added in this visit
const usePreview = layout => {
  layoutName = layout;
  for (const c of ['rooms', 'racks']) P[c] = new Map(LAYOUTS[layout][c].map(o => [o.id, { ...o, name: tr(o.name) }]));
};
let ro = true,
  asked = false; // locked for everyone until Claude confirms that this is the owner
const EDITS = ['form', 'room', 'rackedit'];
let choosing = false; // picking another starter layout over an existing plan
const isNew = () => choosing || (!S.rooms.size && !S.racks.size);
const plan = () => (isNew() ? P : S);
const floorsOf = () => {
  const f = S.home.get('main');
  return f && Array.isArray(f.floors) && f.floors.length ? f.floors : [{ id: 'f1', name: tr('Ground floor') }];
};

/* ---------- saving: one write at a time per document ---------- */
const pend = new Map();
const pump = async key => {
  const p = pend.get(key);
  if (!p || p.busy) return;
  p.busy = true;
  while (p.todo) {
    const t = p.todo;
    p.todo = null;
    const [c, id] = key.split('/');
    for (let n = 0; ; n++)
      try {
        const d = db.doc(key);
        t.data ? await d.set(t.data) : await d.delete();
        if (problem) {
          problem = '';
          notice();
        }
        break;
      } catch (e) {
        if (e && e.code === 'unavailable' && n < 2) {
          await new Promise(r => setTimeout(r, 700 + Math.random() * 900));
          continue;
        }
        problem =
          e && e.code === 'quota_exceeded'
            ? tr('Storage is full, so the last change was not saved.')
            : tr('The last change was not saved. Check your connection and try again.');
        notice();
        break;
      }
  }
  pend.delete(key);
};
const put = (c, id, data) => {
  if (ro) return;
  data ? S[c].set(id, data) : S[c].delete(id);
  if (!db) return;
  const key = c + '/' + id,
    p = pend.get(key) || {};
  p.todo = { data: data ? JSON.parse(JSON.stringify(data)) : null };
  pend.set(key, p);
  pump(key);
};
const undoStack = [];
const commit = (ops, label, quiet) => {
  if (ro) {
    toast(tr('You can view this home, but not change it'));
    return;
  }
  // ops: [collection,id,data|null]
  undoStack.push(ops.map(([c, id]) => [c, id, S[c].get(id) || null]));
  if (undoStack.length > 40) undoStack.shift();
  ops.forEach(o => put(...o));
  changed();
  if (label && !quiet) toast(label, true);
};
const undo = () => {
  if (ro) return;
  const ops = undoStack.pop();
  if (!ops) return;
  ops.forEach(o => put(...o));
  doomed.clear();
  changed();
  render();
  toast(tr('Undone'));
};
const doomed = new Set(); // photo ids to remove once Undo has expired
const usedPhotos = () => new Set([...S.items.values()].flatMap(i => i.photos || []).concat(draft ? draft.photos : []));
const sweep = () => {
  const u = usedPhotos();
  for (const id of doomed) if (!u.has(id) && assets) assets.delete(id).catch(() => {});
  doomed.clear();
};

let toastT;
const toast = (text, canUndo) => {
  const t = $('toast');
  t.replaceChildren(
    text,
    canUndo
      ? h(
          'button',
          {
            onclick: () => {
              t.hidden = true;
              undo();
            },
          },
          tr('Undo'),
        )
      : h('span', { style: 'width:8px' }),
  );
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(
    () => {
      t.hidden = true;
      sweep();
    },
    canUndo ? 8000 : 3500,
  );
};
let noticeEl = null;
const notice = () => {
  const text =
    problem ||
    (offline
      ? tr('This browser does not allow the page to save anything, for example in a private window. What you see is only an example.')
      : '');
  if (noticeEl) noticeEl.remove();
  noticeEl = null;
  if (text) {
    noticeEl = h('p', { class: 'note', role: 'alert' }, text);
    $('panel').prepend(noticeEl);
  }
};
