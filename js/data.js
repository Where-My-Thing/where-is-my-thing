/* ---------- furniture kinds: sizes in metres; rows count from the top ---------- */
const KINDS = {
  shelf: { name: 'Open rack', w: 1, d: 0.4, h: 1.8, rows: 4, cols: 2 },
  cabinet: { name: 'Cabinet', w: 0.9, d: 0.45, h: 1.8, rows: 4, cols: 2 },
  wardrobe: { name: 'Wardrobe', w: 1.5, d: 0.6, h: 2.1, rows: 3, cols: 3 },
  drawers: { name: 'Drawers', w: 0.9, d: 0.45, h: 0.9, rows: 4, cols: 2 },
  counter: { name: 'Kitchen counter', w: 1.8, d: 0.6, h: 0.9, rows: 2, cols: 3 },
  wall: { name: 'Wall cupboard', w: 1.2, d: 0.35, h: 0.7, rows: 2, cols: 2, y: 1.4 },
  fridge: { name: 'Fridge', w: 0.7, d: 0.7, h: 1.8, rows: 5, cols: 1 },
  box: { name: 'Storage box', w: 0.6, d: 0.4, h: 0.4, rows: 1, cols: 1 },
  table: { name: 'Table or desk', w: 1.4, d: 0.7, h: 0.75, rows: 1, cols: 1, only: 'On top' },
  bed: { name: 'Bed', w: 1.6, d: 2, h: 0.5, rows: 1, cols: 1, only: 'Under the bed' },
  sofa: { name: 'Sofa', w: 1.9, d: 0.85, h: 0.8, rows: 1, cols: 1, only: 'Sofa' },
  door: { name: 'Door', w: 0.9, d: 0.12, h: 2, rows: 0, cols: 0 },
  window: { name: 'Window', w: 1.2, d: 0.12, h: 1.1, rows: 0, cols: 0, y: 0.9 },
};
const COLORS = { oak: '#d9a56b', white: '#f7f8fc', charcoal: '#4a4f63', coral: '#f0785a', green: '#62ab78', sky: '#7db4ee' };
const FLOORS = { plain: '#e8edfb', wood: '#f1dfc6', tile: '#d8e8ea', rose: '#f6dcdc', mint: '#dcefdf' };
const CATS = [
  'Kitchen',
  'Food',
  'Clothes',
  'Tools',
  'Electronics',
  'Documents',
  'Medicine',
  'Cleaning',
  'Toys',
  'Books',
  'Sports',
  'Other',
];
const CATCOL = [
  '#ef6f53',
  '#f2a541',
  '#b57edc',
  '#5f6b85',
  '#3d8bd9',
  '#8a9a5b',
  '#e0527d',
  '#3fb5a8',
  '#f28cc0',
  '#9b6b43',
  '#4caf6a',
  '#8d93a8',
];
const catColor = c => {
  const i = CATS.indexOf(c);
  if (i >= 0) return CATCOL[i];
  let n = 0;
  for (const x of String(c || '')) n = (n * 31 + x.charCodeAt(0)) % 997;
  return CATCOL[n % 12];
};
const SPOTS = [
  ['bl', 'Back left'],
  ['bm', 'Back middle'],
  ['br', 'Back right'],
  ['fl', 'Front left'],
  ['fm', 'Front middle'],
  ['fr', 'Front right'],
];
const RSPOTS = [
  ['nw', 'Top left corner'],
  ['n', 'Top wall'],
  ['ne', 'Top right corner'],
  ['w', 'Left wall'],
  ['c', 'Middle'],
  ['e', 'Right wall'],
  ['sw', 'Bottom left corner'],
  ['s', 'Bottom wall'],
  ['se', 'Bottom right corner'],
];

const HINTS = {
  find: 'Tap a compartment to see what is inside',
  form: 'Tap a compartment to choose where this goes',
  plan: 'Drag furniture to move it. Tap a room or rack to edit it',
  room: 'Drag the floor to move the room, drag the yellow ball to resize it',
  rackedit: 'Drag to move. It snaps to walls',
  checks: 'Orange pieces have something to check',
};

/* ---------- starter layouts, saved only when the person picks one ---------- */
const R = (id, name, x, z, w, d, color) => ({ id, name, x, z, w, d, color, floor: 'f1' });
const K = (id, kind, code, name, x, z, rot, color = 'oak') => {
  const k = KINDS[kind];
  return { id, kind, code, name, x, z, rot, color, w: k.w, d: k.d, h: k.h, rows: k.rows, cols: k.cols, floor: 'f1' };
};
const LAYOUTS = {
  'One bedroom': {
    rooms: [
      R('a', 'Living room', 0, 0, 5, 4, 'wood'),
      R('b', 'Kitchen', 5, 0, 3, 4, 'tile'),
      R('c', 'Bedroom', 0, 4, 4.5, 3.5, 'rose'),
      R('d', 'Bathroom', 4.5, 4, 3.5, 3.5, 'mint'),
    ],
    racks: [
      K('1', 'shelf', 'A', 'Living room rack', 0.75, 0.2, 0),
      K('2', 'sofa', '', 'Sofa', 2.6, 3.4, 180, 'sky'),
      K('3', 'table', 'T', 'Dining table', 3.4, 1.4, 0, 'white'),
      K('4', 'counter', 'B', 'Kitchen counter', 6.6, 0.3, 0, 'white'),
      K('5', 'wall', 'C', 'Wall cupboard', 6.6, 0.18, 0),
      K('6', 'fridge', 'D', 'Fridge', 7.65, 1.6, 270, 'white'),
      K('7', 'wardrobe', 'E', 'Wardrobe', 0.95, 4.3, 0),
      K('8', 'bed', '', 'Bed', 3.3, 6.4, 180, 'coral'),
      K('9', 'drawers', 'F', 'Drawers', 0.23, 6.4, 90),
      K('10', 'cabinet', 'G', 'Bathroom cabinet', 7.75, 5.6, 270, 'white'),
      K('11', 'door', '', 'Door', 4.3, 4, 0),
      K('12', 'door', '', 'Kitchen door', 5, 2.9, 90),
      K('13', 'window', '', 'Window', 2.7, 0, 0),
    ],
  },
  'Two bedrooms': {
    rooms: [
      R('a', 'Living room', 0, 0, 5, 4.5, 'wood'),
      R('b', 'Kitchen', 5, 0, 3.5, 3, 'tile'),
      R('e', 'Store room', 5, 3, 3.5, 1.5, 'plain'),
      R('c', 'Main bedroom', 0, 4.5, 4, 3.8, 'rose'),
      R('f', 'Second bedroom', 4, 4.5, 3, 3.8, 'wood'),
      R('d', 'Bathroom', 7, 4.5, 1.5, 3.8, 'mint'),
    ],
    racks: [
      K('1', 'shelf', 'A', 'Living room rack', 0.75, 0.2, 0),
      K('2', 'sofa', '', 'Sofa', 1.5, 4, 180, 'sky'),
      K('4', 'counter', 'B', 'Kitchen counter', 6.6, 0.3, 0, 'white'),
      K('5', 'wall', 'C', 'Wall cupboard', 6.6, 0.18, 0),
      K('6', 'fridge', 'D', 'Fridge', 8.15, 2, 270, 'white'),
      K('14', 'shelf', 'H', 'Store room rack 1', 6.2, 3.2, 0, 'charcoal'),
      K('15', 'shelf', 'I', 'Store room rack 2', 7.4, 3.2, 0, 'charcoal'),
      K('7', 'wardrobe', 'E', 'Wardrobe', 0.95, 4.8, 0),
      K('8', 'bed', '', 'Bed', 3, 7.2, 180, 'coral'),
      K('16', 'bed', '', 'Bed', 5.1, 7.2, 180, 'green'),
      K('17', 'drawers', 'F', 'Drawers', 6.4, 4.75, 0),
      K('11', 'door', '', 'Door', 3.2, 4.5, 0),
      K('12', 'door', '', 'Kitchen door', 5, 2.2, 90),
      K('13', 'window', '', 'Window', 2.7, 0, 0),
    ],
  },
  'One empty room': { rooms: [R('a', 'Room 1', 0, 0, 4, 4, 'wood')], racks: [] },
};
