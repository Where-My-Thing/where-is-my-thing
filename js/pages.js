/* ---------- panel ---------- */
const panel = $('panel');
const go = (v, keepCam) => {
  const was = view;
  if (choosing) {
    choosing = false;
    if (G) G.first = true;
  }
  if (v.name !== 'rack') cellSel = null;
  view = v;
  render();
  draw();
  panel.scrollTop = 0;
  if (G && !keepCam) {
    if (v.name === 'item') {
      const i = S.items.get(v.id),
        r = i?.rackId && S.racks.get(i.rackId),
        m = i?.roomId && S.rooms.get(i.roomId);
      if (r) lookAt(r);
      else if (m) {
        if (m.floor !== floor) {
          floor = m.floor;
          drawFloors();
          draw();
        }
        fit();
      }
    } else if (v.name === 'rack' && !(was.name === 'rack' && was.id === v.id)) lookAt(S.racks.get(v.id));
    else if ((v.name === 'find' || v.name === 'plan') && !['find', 'plan', 'room', 'rackedit', 'checks'].includes(was.name)) fit();
  }
};
const drawFloors = () => {
  const fs = floorsOf();
  if (!fs.some(f => f.id === floor)) floor = fs[0].id;
  $('floors').replaceChildren(
    ...(fs.length > 1
      ? fs.map(f =>
          h(
            'button',
            {
              'aria-pressed': String(f.id === floor),
              onclick: () => {
                floor = f.id;
                drawFloors();
                draw();
                fit();
              },
            },
            f.name,
          ),
        )
      : []),
  );
};
const render = () => {
  const shown = ro && EDITS.includes(view.name) ? 'find' : view.name;
  document.body.dataset.view = shown;
  const tab = {
    find: 'find',
    item: 'find',
    rack: 'find',
    form: 'form',
    plan: 'plan',
    room: 'plan',
    rackedit: 'plan',
    checks: 'plan',
    drive: 'plan',
  }[shown];
  for (const t of ['find', 'form', 'plan'])
    t === tab ? $('t-' + t).setAttribute('aria-current', 'page') : $('t-' + t).removeAttribute('aria-current');
  const chosen = view.name === 'room' ? S.rooms.get(view.id) : view.name === 'rackedit' ? S.racks.get(view.id) : null;
  const hint =
    ro && G && !isNew()
      ? tr(HINTS.find)
      : !G
        ? tr('The 3D plan needs a browser with WebGL. Everything else still works.')
        : isNew()
          ? loaded
            ? tr('Preview, not saved yet')
            : tr('Loading your home…')
          : chosen?.fixed
            ? tr('Position fixed. Choose Unfix position to move it')
            : HINTS[view.name]
              ? tr(HINTS[view.name])
              : '';
  $('hint').hidden = !hint;
  $('hint').firstElementChild.textContent = hint;
  if (!loaded) return;
  let f = PAGES[shown];
  if (isNew() && shown !== 'form' && shown !== 'drive') f = PAGES.welcome;
  panel.replaceChildren(
    ...[f(), ro && asked && !isNew() && h('p', { class: 'soft' }, tr('View only. Only the owner can change this home.'))]
      .flat(3)
      .filter(Boolean),
  );
  notice();
};
const typing = () => panel.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
const changed = () => {
  // data moved underneath us
  drawFloors();
  if (!drag) draw();
  if (view.name === 'find' && $('results')) results();
  else if (view.name !== 'form' && !guide && !typing()) render();
  else if ($('warnings')) $('warnings').replaceChildren(...warnings(view.id));
};
const pic = i =>
  i.photos?.[0]
    ? h('img', { class: 'pic', src: photoUrl(i.photos[0]), alt: '', loading: 'lazy' })
    : h(
        'span',
        { class: 'pic', 'aria-hidden': 'true', style: 'background:' + catColor(i.category) + ';color:#fff' },
        (i.name || '?').trim().charAt(0).toUpperCase() || '?',
      );
const photoUrl = id => blobs.get(id)?.url || blobUrl(id);
const itemRow = i =>
  h(
    'button',
    { onclick: () => go({ name: 'item', id: i.id }) },
    pic(i),
    h(
      'span',
      null,
      h('b', null, i.name || tr('Photo to sort')),
      h('span', { class: 'soft' }, placeLine(i)),
      expText(i) && h('span', { class: 'soft', style: 'display:block;color:var(--bad)' }, expText(i)),
    ),
    h('span', null, i.qty > 1 ? '×' + i.qty : ''),
  );
const fixBtn = (c, o) =>
  h(
    'button',
    {
      class: 'grow',
      id: 'fix',
      'aria-pressed': String(!!o.fixed),
      onclick: () => {
        const n = { ...S[c].get(o.id), fixed: !o.fixed };
        commit([[c, o.id, n]], n.fixed ? tr('Position fixed') : tr('Position unfixed'));
        render();
      },
    },
    o.fixed ? tr('Unfix position') : tr('Fix position'),
  );
const back = (text, v) => h('button', { class: 'link', style: 'align-self:flex-start', onclick: () => go(v) }, '‹ ' + text);
const field = (label, input) => {
  const id = input.id || (input.id = 'f' + uid());
  return h('div', { class: 'field' }, h('label', { for: id }, label), input);
};

const results = () => {
  const list = search(),
    box = $('results');
  if (!box) return;
  const n = S.items.size,
    cats = [...new Set([...S.items.values()].map(i => i.category).filter(Boolean))].sort(),
    loose = [...S.items.values()].filter(i => !placed(i)).length,
    exp = [...S.items.values()].filter(i => expText(i)).length;
  const chip = (k, t) =>
    h(
      'button',
      {
        'aria-pressed': String(filter === k),
        onclick: () => {
          filter = filter === k ? '' : k;
          results();
          draw();
        },
      },
      t,
    );
  $('chips').replaceChildren(
    ...[
      loose && chip('!sort', tr('Needs a place') + ' ' + loose),
      exp && chip('!exp', tr('Expiring') + ' ' + exp),
      ...cats.map(c => chip(c, categoryName(c))),
    ].filter(Boolean),
  );
  box.replaceChildren(
    ...(list.length
      ? [
          h('p', { class: 'soft' }, q || filter ? plural(list.length, 'match') : tr('{items}, newest first', { items: plural(n, 'item') })),
          h('div', { class: 'list' }, list.slice(0, 200).map(itemRow)),
          list.length > 200 && h('p', { class: 'soft' }, tr('Showing the first 200. Search to narrow it down.')),
        ]
      : n
        ? [
            h('p', null, q ? tr('Nothing matches “{q}”.', { q }) : tr('Nothing matches this filter.')),
            h('button', { class: 'ed', onclick: () => startForm({ name: q }) }, tr('Add it as a new item')),
          ]
        : [
            h('h2', null, tr('Nothing recorded yet')),
            h(
              'p',
              { class: 'soft ed' },
              tr('Start with one rack. Take a photo, give it a name, tap the compartment. Search will light it up on the plan.'),
            ),
            h('button', { class: 'go ed', onclick: () => startForm({}) }, tr('Add the first item')),
          ]
    ).filter(Boolean),
  );
};
let qT;
const stepper = (id, val, min, max, cb) => {
  const inp = h('input', { id, type: 'number', inputmode: 'numeric', min, max, value: val, onchange: () => set(num(inp.value, min)) });
  const set = v => {
    v = clamp(Math.round(v), min, max);
    inp.value = v;
    cb(v);
  };
  return h(
    'div',
    { class: 'step' },
    h('button', { type: 'button', 'aria-label': tr('Less'), onclick: () => set(num(inp.value, min) - 1) }, '−'),
    inp,
    h('button', { type: 'button', 'aria-label': tr('More'), onclick: () => set(num(inp.value, min) + 1) }, '+'),
  );
};
const cellGrid = (r, on, cb) =>
  h(
    'div',
    {
      class: 'cells',
      style: `grid-template-columns:repeat(${r.cols},minmax(0,1fr))`,
      role: 'group',
      'aria-label': tr('Front view, row 1 is the top'),
    },
    Array.from({ length: r.rows * r.cols }, (_, n) => {
      const a = Math.floor(n / r.cols) + 1,
        b = (n % r.cols) + 1,
        k = itemsIn(r.id, a, b).length,
        nm = r.cells?.[cellKey(a, b)];
      return h(
        'button',
        {
          type: 'button',
          class: k ? '' : 'none',
          'aria-label': cellText(r, a, b) + ', ' + plural(k, 'item'),
          'aria-pressed': String(on?.r === a && on?.c === b),
          onclick: () => cb(a, b),
        },
        nm || (slots(r) === 1 ? tr(KINDS[r.kind]?.only || tr('Inside')) : a + '-' + b),
        h('br'),
        k ? plural(k, 'item') : tr('empty'),
      );
    }),
  );

const brand = () => h('h1', { class: 'brand' }, h('img', { src: 'icon.svg', alt: '', width: 36, height: 36 }), 'Where Is My Thing?');
const setLanguage = l => {
  lang = l;
  try {
    localStorage.setItem('language', l);
  } catch (e) {
    /* the choice then lasts for this visit */
  }
  if (isNew() && !guide) usePreview(layoutName);
  translatePage();
  drawFloors();
  render();
  draw();
};
const languagePicker = () => {
  const s = h(
    'select',
    { id: 'language', value: lang, onchange: () => setLanguage(s.value) },
    Object.entries(LANGS).map(([k, v]) => h('option', { value: k, lang: k }, v.name)),
  );
  return field(tr('Language'), s);
};

/* save the previewed plan, also over an existing one */
const applyPlan = (rooms, racks) => {
  const again = choosing,
    ops = [['home', 'main', { floors: [{ id: 'f1', name: tr('Ground floor') }] }]];
  if (again) {
    for (const c of ['rooms', 'racks']) for (const id of S[c].keys()) ops.push([c, id, null]);
    for (const i of S.items.values()) ops.push(['items', i.id, { ...i, rackId: null, roomId: null, row: null, col: null, spot: '' }]);
  }
  choosing = false;
  guide = null;
  floor = 'f1';
  for (const [c, l] of [
    ['rooms', rooms],
    ['racks', racks],
  ])
    for (const o of l) {
      const id = uid() + o.id.slice(-4);
      ops.push([c, id, { ...o, id }]);
    }
  commit(ops);
  if (!again) undoStack.length = 0;
  go({ name: 'plan' });
  if (G) fit();
  toast(again ? tr('Layout replaced') : tr('Saved. Now shape it like your home.'), again);
};

/* the two steps of the guided start */
const guidePage = () => {
  const two = guide.step === 2,
    total = h('p', { class: 'soft' }),
    missing = h('p', { class: 'note' });
  const refresh = () => {
    buildGuide();
    total.textContent = tr('Total {area}', { area: areaText(guide.rooms.reduce((a, r) => a + r.w * r.d, 0)) });
    missing.hidden = !guide.missing.length;
    missing.textContent = tr('No space left for: {list}', { list: guide.missing.join(', ') });
  };
  const step = n => {
    guide.step = n;
    render();
    panel.scrollTop = 0;
  };
  queueMicrotask(refresh);
  const size = (r, k, label) =>
    h('input', {
      type: 'number',
      step: '0.1',
      min: 1,
      max: 20,
      inputmode: 'decimal',
      'aria-label': label + ', ' + r.name,
      value: r[k],
      onchange: e => {
        r[k] = clamp(num(e.target.value, r[k]), 1, 20);
        e.target.value = r[k];
        refresh();
      },
    });
  const head = [
    h(
      'div',
      null,
      h('p', { class: 'soft' }, tr('Step {a} of {b}', { a: guide.step, b: 2 })),
      h('h1', null, two ? tr('What stands in each room?') : tr('Which rooms do you have?')),
    ),
    h(
      'p',
      { class: 'soft' },
      two
        ? tr('It is placed along the walls for you. Drag it to the right spot afterwards.')
        : tr('Rough sizes are fine. You can move the rooms and change everything later.'),
    ),
  ];
  if (!two)
    return [
      ...head,
      h(
        'div',
        { class: 'stack', style: 'gap:8px' },
        guide.rooms.map(r =>
          h(
            'div',
            { class: 'groom' },
            h('input', {
              'aria-label': tr('Name'),
              value: r.name,
              onchange: e => {
                r.name = e.target.value.trim() || r.name;
                e.target.value = r.name;
                refresh();
              },
            }),
            h(
              'button',
              {
                class: 'icon',
                'aria-label': tr('Remove {name}', { name: r.name }),
                onclick: () => {
                  guide.rooms = guide.rooms.filter(x => x !== r);
                  render();
                },
              },
              '×',
            ),
            h(
              'div',
              { class: 'size' },
              size(r, 'w', tr('Width in metres')),
              h('span', { 'aria-hidden': 'true' }, '×'),
              size(r, 'd', tr('Length in metres')),
              h('span', null, 'm'),
            ),
          ),
        ),
      ),
      total,
      h(
        'div',
        { class: 'stack', style: 'gap:8px' },
        h('h2', null, tr('Add a room')),
        h(
          'div',
          { class: 'palette' },
          Object.entries(ROOM_TYPES).map(([k, t]) =>
            h(
              'button',
              {
                onclick: () => {
                  guide.rooms.push(guideRoom(k));
                  render();
                },
              },
              tr(t.name),
            ),
          ),
        ),
      ),
      h(
        'div',
        { class: 'row foot' },
        h(
          'button',
          {
            onclick: () => {
              guide = null;
              usePreview(layoutName);
              render();
              draw();
              if (G) fit();
            },
          },
          tr('Back'),
        ),
        h(
          'button',
          {
            class: 'go grow',
            id: 'next',
            onclick: () => {
              if (!guide.rooms.length) {
                toast(tr('Add at least one room'));
                return;
              }
              step(2);
            },
          },
          tr('Next: furniture'),
        ),
      ),
    ];
  return [
    ...head,
    missing,
    guide.rooms.map(r =>
      h(
        'div',
        { class: 'stack', style: 'gap:6px' },
        h('h2', null, r.name),
        FURNITURE.filter(k => r.has[k] != null).map(k =>
          h(
            'div',
            { class: 'count' },
            h('label', { for: r.id + k }, tr(KINDS[k].name)),
            stepper(r.id + k, r.has[k], 0, 6, v => {
              r.has[k] = v;
              refresh();
            }),
          ),
        ),
        (() => {
          const s = h(
            'select',
            {
              'aria-label': tr('More furniture for {name}', { name: r.name }),
              onchange: () => {
                r.has[s.value] = 1;
                render();
              },
            },
            h('option', { value: '' }, tr('Add furniture…')),
            FURNITURE.filter(k => r.has[k] == null).map(k => h('option', { value: k }, tr(KINDS[k].name))),
          );
          return s;
        })(),
      ),
    ),
    h(
      'div',
      { class: 'row foot' },
      h('button', { onclick: () => step(1) }, tr('Back')),
      h(
        'button',
        { class: 'go grow', id: 'create', onclick: () => applyPlan([...P.rooms.values()], [...P.racks.values()]) },
        tr('Create my home'),
      ),
    ),
  ];
};

/* layout check */
const turnTo = (id, rot) => {
  commit([['racks', id, { ...S.racks.get(id), rot }]], tr('Turned'));
  render();
};
const problemRow = (p, all) => {
  const piece = S.racks.get(p.ids[0]);
  return h(
    'div',
    { class: 'problem ' + p.level },
    h('p', null, p.text),
    h(
      'div',
      { class: 'row' },
      p.turn != null &&
        h('button', { class: 'ed go', disabled: !!piece?.fixed, onclick: () => turnTo(p.ids[0], p.turn) }, tr('Turn around')),
      all &&
        h(
          'button',
          { onclick: () => go(S.rooms.has(p.ids[0]) ? { name: 'room', id: p.ids[0] } : { name: 'rackedit', id: p.ids[0] }) },
          tr('Show'),
        ),
      h(
        'button',
        {
          class: 'ed',
          onclick: () => {
            commit(
              [['home', 'main', { floors: floorsOf(), ...(S.home.get('main') || {}), ignored: [...ignored(), p.key] }]],
              tr('Ignored'),
            );
            render();
          },
        },
        tr('Ignore'),
      ),
    ),
  );
};
const warnings = id =>
  openProblems()
    .filter(p => p.ids.includes(id))
    .map(p => problemRow(p, p.ids[0] !== id));
const checkCard = () => {
  const n = openProblems().length;
  return h(
    'button',
    { class: 'checkcard' + (n ? ' some' : ''), id: 'check', onclick: () => go({ name: 'checks' }) },
    h('b', null, tr('Layout check')),
    h('span', null, n ? plural(n, 'check') : tr('No problems found.')),
  );
};

const PAGES = {
  drive: () => drivePage(),
  checks: () => {
    const l = openProblems(),
      known = new Set(layoutProblems(S).map(p => p.key)),
      hiddenN = ignored().filter(k => known.has(k)).length;
    return [
      back(tr('Your home'), { name: 'plan' }),
      h('h1', null, tr('Layout check')),
      h('p', { class: 'soft' }, tr('Comfortable walking and opening space is about 60 cm.')),
      l.length
        ? h(
            'div',
            { class: 'stack' },
            l.map(p => problemRow(p, true)),
          )
        : h('p', { class: 'note' }, tr('No problems found.')),
      hiddenN
        ? h(
            'button',
            {
              class: 'ed',
              onclick: () => {
                commit([['home', 'main', { ...S.home.get('main'), ignored: [] }]], tr('Saved'), true);
                render();
              },
            },
            tr('Show ignored again: {n}', { n: hiddenN }),
          )
        : null,
    ];
  },
  welcome: () =>
    ro
      ? [
          brand(),
          h(
            'p',
            null,
            offline
              ? tr('This is an example home.')
              : asked
                ? tr('No home plan has been saved yet. It will appear here once it is.')
                : tr('Opening your home…'),
          ),
        ]
      : guide
        ? guidePage()
        : [
            brand(),
            choosing
              ? h(
                  'div',
                  null,
                  h('h2', null, tr('Choose a new layout')),
                  h(
                    'p',
                    null,
                    tr('The new layout replaces your current rooms and racks.') +
                      (S.items.size ? ' ' + tr('Your items are kept, but each one will need a place again.') : ''),
                  ),
                )
              : h('p', { class: 'lead' }, tr('Draw your home once, then always know where your things are.')),
            h(
              'div',
              { class: 'stack', style: 'gap:6px' },
              h(
                'button',
                {
                  class: 'go tall',
                  id: 'guide',
                  onclick: () => {
                    startGuide();
                    panel.scrollTop = 0;
                    render();
                    buildGuide();
                  },
                },
                tr('Enter my rooms'),
              ),
              h('p', { class: 'soft' }, tr('Takes about two minutes. You only need rough room sizes.')),
            ),
            h(
              'div',
              { class: 'stack', style: 'gap:8px' },
              h('h2', null, tr('Or start from an example')),
              Object.keys(LAYOUTS).map(n =>
                h(
                  'button',
                  {
                    'aria-pressed': String(n === layoutName),
                    class: 'pickone',
                    onclick: () => {
                      usePreview(n);
                      render();
                      draw();
                      if (G) fit();
                    },
                  },
                  tr(n),
                ),
              ),
              h(
                'button',
                { id: 'use', onclick: () => applyPlan([...P.rooms.values()], [...P.racks.values()]) },
                tr('Use “{name}”', { name: tr(layoutName) }),
              ),
            ),
            choosing
              ? h('button', { onclick: () => go({ name: 'plan' }) }, tr('Keep my current plan'))
              : h('button', { class: 'link', onclick: () => $('restore').click() }, tr('Restore a backup')),
            canSync() &&
              !choosing &&
              h('button', { class: 'link', id: 'from-drive', onclick: () => go({ name: 'drive' }) }, tr('Get my plan from Google Drive')),
            window.localPhotos &&
              !choosing &&
              h(
                'p',
                { class: 'soft' },
                canSync()
                  ? tr('Everything stays in this browser, unless you connect your own Google Drive.')
                  : tr('Everything stays in this browser. Nothing is sent anywhere.'),
              ),
            languagePicker(),
          ],
  find: () => {
    const inp = h('input', {
      id: 'search',
      type: 'search',
      placeholder: tr('What are you looking for?'),
      'aria-label': tr('Search your things'),
      autocomplete: 'off',
      value: q,
      oninput: () => {
        q = inp.value;
        results();
        clearTimeout(qT);
        qT = setTimeout(() => {
          draw();
          const f = hitItems()[0],
            r = f?.rackId && S.racks.get(f.rackId);
          if (q && r && r.floor !== floor) {
            floor = r.floor;
            drawFloors();
            draw();
            if (G) fit();
          }
        }, 120);
      },
    });
    queueMicrotask(results);
    return [brand(), inp, backupReminder(), h('div', { class: 'chips', id: 'chips' }), h('div', { class: 'stack', id: 'results' })];
  },
  item: () => {
    const i = S.items.get(view.id);
    if (!i) return [back(tr('All items'), { name: 'find' }), h('p', null, tr('This item is no longer here.'))];
    const p = place(i);
    return [
      back(tr('All items'), { name: 'find' }),
      h(
        'div',
        null,
        h('h1', null, i.name || tr('Photo to sort')),
        h(
          'p',
          { class: 'soft' },
          [
            i.qty > 1 ? plural(i.qty, 'piece') : '',
            categoryName(i.category),
            expText(i) || (i.expires ? tr('Expires {date}', { date: dateText(i.expires + 'T00:00') }) : ''),
          ]
            .filter(Boolean)
            .join(', '),
        ),
      ),
      p
        ? h(
            'div',
            { class: 'where' },
            p.room && p.room !== p.main ? h('span', null, p.room) : null,
            h('b', null, p.main),
            h('span', null, p.detail),
          )
        : h('div', { class: 'note' }, tr('This item does not have a place yet.')),
      (i.photos || []).map(x => h('img', { class: 'big', src: photoUrl(x), alt: tr('Photo of {name}', { name: i.name || '' }) })),
      i.notes && h('p', { style: 'white-space:pre-wrap;overflow-wrap:anywhere' }, i.notes),
      h(
        'div',
        { class: 'row ed' },
        h('button', { class: 'go grow', onclick: () => startForm(i, true) }, p ? tr('Edit or move') : tr('Give it a place')),
        h(
          'button',
          {
            class: 'bad',
            onclick: () => {
              (i.photos || []).forEach(x => doomed.add(x));
              commit([['items', i.id, null]], tr('Deleted {name}', { name: i.name || tr('Photo') }));
              go({ name: 'find' });
            },
          },
          tr('Delete'),
        ),
      ),
      i.log?.length
        ? h(
            'div',
            null,
            h('h2', null, tr('Where it was before')),
            i.log
              .slice(-5)
              .reverse()
              .map(l => h('p', { class: 'soft' }, dateText(l.t) + ': ' + l.from)),
          )
        : null,
      i.updatedAt && h('p', { class: 'soft' }, tr('Updated {date}', { date: dateText(i.updatedAt) })),
    ];
  },
  rack: () => {
    const r = S.racks.get(view.id);
    if (!r) return [back(tr('Search'), { name: 'find' }), h('p', null, tr('This rack is no longer here.'))];
    const rm = roomAt(r.x, r.z, r.floor),
      c = cellSel,
      list = c ? itemsIn(r.id, c.r, c.c) : itemsIn(r.id);
    return [
      back(tr('Search'), { name: 'find' }),
      h(
        'div',
        null,
        h('h1', null, rackName(r)),
        h(
          'p',
          { class: 'soft' },
          [rm?.name, plural(itemsIn(r.id).length, 'item')].filter(Boolean).join(', ') + (r.rows > 1 ? '. ' + tr('Row 1 is the top') : ''),
        ),
      ),
      cellGrid(r, c, (a, b) => {
        cellSel = c && c.r === a && c.c === b ? null : { r: a, c: b };
        render();
        draw();
      }),
      c &&
        h(
          'div',
          { class: 'field ed' },
          h('label', { for: 'cellname' }, tr('Name for {cell}', { cell: cellText({ ...r, cells: null }, c.r, c.c) })),
          h('input', {
            id: 'cellname',
            placeholder: tr('Optional, such as “Medicine”'),
            value: r.cells?.[cellKey(c.r, c.c)] || '',
            onchange: e => {
              const cells = { ...(r.cells || {}) },
                v = e.target.value.trim();
              v ? (cells[cellKey(c.r, c.c)] = v) : delete cells[cellKey(c.r, c.c)];
              commit([['racks', r.id, { ...S.racks.get(r.id), cells }]], tr('Saved'), true);
            },
          }),
        ),
      h(
        'button',
        {
          class: 'go ed',
          onclick: () => startForm({ rackId: r.id, row: c?.r || (slots(r) === 1 ? 1 : null), col: c?.c || (slots(r) === 1 ? 1 : null) }),
        },
        c ? tr('Add an item here') : tr('Add an item to this rack'),
      ),
      list.length
        ? h('div', { class: 'list' }, list.map(itemRow))
        : h('p', { class: 'soft' }, c ? tr('This compartment is empty.') : tr('Nothing recorded here yet.')),
      h(
        'div',
        { class: 'row ed' },
        h(
          'button',
          {
            class: 'grow',
            'aria-pressed': String(!!r.done),
            onclick: () =>
              commit(
                [['racks', r.id, { ...r, done: r.done ? 0 : Date.now() }]],
                r.done ? tr('Marked as not finished') : tr('Marked as finished'),
              ),
          },
          r.done ? tr('Finished {date}', { date: dateText(r.done) }) : tr('Mark as fully recorded'),
        ),
        h('button', { onclick: () => go({ name: 'rackedit', id: r.id }, true) }, tr('Edit rack')),
      ),
    ];
  },
  plan: () => {
    const racks = [...S.racks.values()].filter(slots),
      done = racks.filter(r => r.done).length,
      fs = floorsOf(),
      rooms = [...S.rooms.values()].filter(r => r.floor === floor),
      here = racks.filter(r => r.floor === floor);
    const all = [...S.rooms.values()].map(o => ['rooms', o]).concat([...S.racks.values()].map(o => ['racks', o])),
      fixedN = all.filter(([, o]) => o.fixed).length;
    const fixAll = on => {
      const ops = all.filter(([, o]) => !!o.fixed !== on).map(([c, o]) => [c, o.id, { ...o, fixed: on }]);
      commit(ops, on ? tr('Whole plan fixed') : tr('Whole plan unfixed'));
      render();
    };
    const st = r =>
      [r.fixed && tr('Fixed'), r.done ? tr('Finished') : itemsIn(r.id).length ? plural(itemsIn(r.id).length, 'item') : tr('Not started')]
        .filter(Boolean)
        .join(', ');
    const row = r =>
      h(
        'button',
        { class: 'nopic', onclick: () => go({ name: 'rack', id: r.id }) },
        h('b', null, rackName(r)),
        h('span', { class: 'soft' }, st(r)),
      );
    const orphan = here.filter(r => !roomAt(r.x, r.z, r.floor));
    return [
      h('h1', null, tr('Your home')),
      h(
        'div',
        { class: 'stack', style: 'gap:6px' },
        h(
          'div',
          { class: 'bar', role: 'img', 'aria-label': tr('Recording progress') },
          h('i', { style: `width:${racks.length ? (done / racks.length) * 100 : 0}%` }),
        ),
        h(
          'p',
          { class: 'soft' },
          tr('{done} of {all} fully recorded, {items} so far', {
            done,
            all: plural(racks.length, 'place'),
            items: plural(S.items.size, 'item'),
          }),
        ),
      ),
      checkCard(),
      all.length
        ? h(
            'div',
            { class: 'stack ed', style: 'gap:6px' },
            h(
              'div',
              { class: 'row' },
              h(
                'button',
                { class: 'grow', id: 'fixall', disabled: fixedN === all.length, onclick: () => fixAll(true) },
                tr('Fix everything'),
              ),
              h('button', { class: 'grow', id: 'unfixall', disabled: !fixedN, onclick: () => fixAll(false) }, tr('Unfix everything')),
            ),
            h(
              'p',
              { class: 'soft' },
              fixedN === all.length
                ? tr('All positions are fixed, so nothing moves by accident.')
                : fixedN
                  ? tr('{n} of {all} rooms and furniture are fixed.', { n: fixedN, all: all.length })
                  : tr('Fixed rooms and furniture cannot be dragged by accident.'),
            ),
          )
        : null,
      h(
        'div',
        { class: 'stack ed' },
        h('h2', null, tr('Add to the plan')),
        h(
          'div',
          { class: 'palette' },
          h('button', { class: 'go', onclick: addRoom }, tr('Room')),
          Object.entries(KINDS).map(([k, v]) => h('button', { onclick: () => addRack(k) }, tr(v.name))),
        ),
      ),
      rooms.map(m =>
        h(
          'div',
          null,
          h(
            'div',
            { class: 'row between' },
            h('h2', null, m.name),
            h('button', { class: 'link ed', onclick: () => go({ name: 'room', id: m.id }) }, tr('Edit room')),
          ),
          h('div', { class: 'list' }, here.filter(r => roomAt(r.x, r.z, r.floor)?.id === m.id).map(row)),
        ),
      ),
      orphan.length ? h('div', null, h('h2', null, tr('Outside any room')), h('div', { class: 'list' }, orphan.map(row))) : null,
      h(
        'div',
        { class: 'stack ed' },
        h('h2', null, tr('Floors')),
        fs.map(f =>
          h(
            'div',
            { class: 'row' },
            h('input', {
              class: 'grow',
              style: 'width:auto',
              'aria-label': tr('Floor name'),
              id: 'floor-' + f.id,
              value: f.name,
              onchange: e =>
                commit(
                  [
                    [
                      'home',
                      'main',
                      {
                        ...S.home.get('main'),
                        floors: floorsOf().map(x => (x.id === f.id ? { ...x, name: e.target.value.trim() || x.name } : x)),
                      },
                    ],
                  ],
                  tr('Saved'),
                  true,
                ),
            }),
            fs.length > 1 &&
              h(
                'button',
                {
                  class: 'bad',
                  disabled: [...S.rooms.values(), ...S.racks.values()].some(r => r.floor === f.id),
                  title: tr('Only an empty floor can be removed'),
                  onclick: () => {
                    commit(
                      [['home', 'main', { ...S.home.get('main'), floors: floorsOf().filter(x => x.id !== f.id) }]],
                      tr('Floor removed'),
                    );
                    render();
                  },
                },
                tr('Remove'),
              ),
          ),
        ),
        h(
          'button',
          {
            onclick: () => {
              const id = uid();
              commit(
                [['home', 'main', { ...(S.home.get('main') || {}), floors: [...fs, { id, name: tr('Floor {n}', { n: fs.length + 1 }) }] }]],
                tr('Floor added'),
              );
              floor = id;
              drawFloors();
              render();
              draw();
              if (G) fit();
            },
          },
          tr('Add a floor'),
        ),
      ),
      h('h2', null, tr('Backup and settings')),
      window.localPhotos &&
        h('p', { class: 'soft' }, (syncLinked() ? '' : tr('Your home is saved only in this browser.') + ' ') + backupText()),
      canSync() && h('button', { id: 'drive', onclick: () => go({ name: 'drive' }) }, tr('Sync with Google Drive')),
      canSync() && syncLinked() && h('p', { class: 'soft' }, syncStatus()),
      installPart(),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'ed', disabled: !undoStack.length, onclick: undo }, tr('Undo last change')),
        h(
          'button',
          {
            class: 'ed',
            onclick: () => {
              choosing = true;
              guide = null;
              floor = 'f1';
              usePreview(layoutName);
              drawFloors();
              render();
              draw();
              panel.scrollTop = 0;
              if (G) fit();
            },
          },
          tr('Choose another layout'),
        ),
        downloads && h('button', { onclick: exportCsv }, tr('Download list (CSV)')),
        downloads && h('button', { onclick: exportJson }, tr('Download backup')),
        h('button', { class: 'ed', onclick: () => $('restore').click() }, tr('Restore backup')),
      ),
      languagePicker(),
    ];
  },
  room: () => {
    const r = S.rooms.get(view.id);
    if (!r) return [back(tr('Your home'), { name: 'plan' }), h('p', null, tr('This room is no longer here.'))];
    const upd = o => commit([['rooms', r.id, { ...S.rooms.get(r.id), ...o }]], tr('Saved'), true);
    const m = (k, l) =>
      field(
        l,
        h('input', {
          id: 'room-' + k,
          disabled: !!r.fixed,
          type: 'number',
          step: '0.05',
          min: 1,
          max: 20,
          inputmode: 'decimal',
          value: +r[k].toFixed(2),
          onchange: e => {
            const v = clamp(num(e.target.value, r[k]), 1, 20);
            e.target.value = v;
            upd({ [k]: v });
          },
        }),
      );
    return [
      back(tr('Your home'), { name: 'plan' }),
      h('h1', null, tr('Edit room')),
      h('div', { class: 'row' }, fixBtn('rooms', r)),
      r.fixed && h('p', { class: 'soft' }, tr('This room is fixed. Unfix it to move or resize it.')),
      field(tr('Name'), h('input', { id: 'room-name', value: r.name, onchange: e => upd({ name: e.target.value.trim() || r.name }) })),
      h('div', { class: 'two' }, m('w', tr('Width (m)')), m('d', tr('Length (m)'))),
      h(
        'div',
        { class: 'field' },
        h('span', { class: 'lab' }, tr('Floor colour')),
        h(
          'div',
          { class: 'sw' },
          Object.entries(FLOORS).map(([k, c]) =>
            h('button', {
              'aria-label': tr(k),
              'aria-pressed': String(r.color === k),
              style: 'background:' + c,
              onclick: () => {
                upd({ color: k });
                render();
              },
            }),
          ),
        ),
      ),
      h('p', { class: 'soft' }, tr('For an L-shaped room, put two rooms side by side.')),
      h(
        'button',
        {
          class: 'bad',
          onclick: () => {
            const ops = [['rooms', r.id, null]];
            for (const i of S.items.values())
              if (i.roomId === r.id && !i.rackId) ops.push(['items', i.id, { ...i, roomId: null, spot: '' }]);
            commit(ops, tr('Removed {name}', { name: r.name }));
            go({ name: 'plan' });
          },
        },
        tr('Remove room'),
      ),
    ];
  },
  rackedit: () => {
    const r = S.racks.get(view.id);
    if (!r) return [back(tr('Your home'), { name: 'plan' }), h('p', null, tr('This is no longer here.'))];
    const upd = (o, label) => {
      const n = { ...S.racks.get(r.id), ...o },
        ops = [['racks', r.id, n]];
      let moved = 0;
      if (o.rows || o.cols)
        for (const i of itemsIn(r.id))
          if (i.row > n.rows || i.col > n.cols) {
            moved++;
            ops.push(['items', i.id, { ...i, row: Math.min(i.row, n.rows), col: Math.min(i.col, n.cols) }]);
          }
      commit(ops, moved ? tr('Items moved to the nearest compartment: {n}', { n: moved }) : label || tr('Saved'), !moved && !label);
    };
    const cm = (k, l, a, b) =>
      field(
        l,
        h('input', {
          id: 'rack-' + k,
          type: 'number',
          min: a,
          max: b,
          inputmode: 'numeric',
          value: Math.round(r[k] * 100),
          onchange: e => {
            const v = clamp(num(e.target.value, r[k] * 100), a, b);
            e.target.value = v;
            upd({ [k]: v / 100 });
          },
        }),
      );
    const st = slots(KINDS[r.kind] || r) > 0,
      grid = st && !KINDS[r.kind]?.only;
    return [
      back(tr('Your home'), { name: 'plan' }),
      h('h1', null, tr('Edit {what}', { what: inline(tr(KINDS[r.kind]?.name || tr('Rack'))) })),
      h('div', { id: 'warnings', class: 'stack', style: 'gap:8px' }, warnings(r.id)),
      h(
        'div',
        { class: 'two', style: 'gap:8px' },
        fixBtn('racks', r),
        h(
          'button',
          { class: 'grow', disabled: !!r.fixed, onclick: () => upd({ rot: ((r.rot || 0) + 90) % 360 }, tr('Turned')) },
          tr('Turn 90°'),
        ),
        h(
          'button',
          {
            class: 'grow',
            onclick: () => {
              const id = uid(),
                n = { ...S.racks.get(r.id), id, x: r.x + 0.3, z: r.z + 0.3, code: r.code ? nextCode() : '', done: 0, fixed: false };
              commit([['racks', id, n]], tr('Copied'));
              go({ name: 'rackedit', id });
            },
          },
          tr('Duplicate'),
        ),
        st && h('button', { class: 'grow', onclick: () => go({ name: 'rack', id: r.id }) }, tr('See contents')),
      ),
      st &&
        h(
          'div',
          { style: 'display:grid;grid-template-columns:88px minmax(0,1fr);gap:12px' },
          field(
            tr('Code'),
            h('input', { id: 'rack-code', maxlength: 6, value: r.code || '', onchange: e => upd({ code: e.target.value.trim() }) }),
          ),
          field(tr('Name'), h('input', { id: 'rack-name', value: r.name || '', onchange: e => upd({ name: e.target.value.trim() }) })),
        ),
      grid &&
        h(
          'div',
          { class: 'two' },
          h(
            'div',
            { class: 'field' },
            h('label', { for: 'rack-rows' }, tr('Rows')),
            stepper('rack-rows', r.rows, 1, 12, v => upd({ rows: v })),
          ),
          h(
            'div',
            { class: 'field' },
            h('label', { for: 'rack-cols' }, tr('Columns')),
            stepper('rack-cols', r.cols, 1, 12, v => upd({ cols: v })),
          ),
        ),
      h(
        'div',
        { class: 'three' },
        cm('w', tr('Width (cm)'), 10, 600),
        cm('d', tr('Depth (cm)'), 5, 400),
        cm('h', tr('Height (cm)'), 10, 300),
      ),
      r.kind !== 'door' &&
        r.kind !== 'window' &&
        h(
          'div',
          { class: 'field' },
          h('span', { class: 'lab' }, tr('Colour')),
          h(
            'div',
            { class: 'sw' },
            Object.entries(COLORS).map(([k, c]) =>
              h('button', {
                'aria-label': tr(k),
                'aria-pressed': String(r.color === k),
                style: 'background:' + c,
                onclick: () => {
                  upd({ color: k });
                  render();
                },
              }),
            ),
          ),
        ),
      h(
        'button',
        {
          class: 'bad',
          onclick: () => {
            const l = itemsIn(r.id),
              ops = [['racks', r.id, null], ...l.map(i => ['items', i.id, { ...i, rackId: null, row: null, col: null, spot: '' }])];
            commit(ops, l.length ? tr('Removed. Items without a place now: {n}', { n: l.length }) : tr('Removed'));
            go({ name: 'plan' });
          },
        },
        tr('Remove'),
      ),
    ];
  },
  form: () => {
    if (!draft) newDraft({});
    const d = draft,
      r = d.rackId && S.racks.get(d.rackId),
      rm = d.roomId && S.rooms.get(d.roomId),
      editing = !!d.id;
    const racks = [...S.racks.values()].filter(slots),
      groups = [...S.rooms.values()].map(m => [m, racks.filter(k => roomAt(k.x, k.z, k.floor)?.id === m.id)]),
      out = racks.filter(k => !roomAt(k.x, k.z, k.floor));
    const opt = k => h('option', { value: 'k:' + k.id }, rackName(k));
    const sel = h(
      'select',
      {
        id: 'i-place',
        value: d.rackId ? 'k:' + d.rackId : d.roomId ? 'r:' + d.roomId : '',
        onchange: () => {
          const [t, id] = [sel.value.slice(0, 1), sel.value.slice(2)],
            k = t === 'k' && S.racks.get(id),
            one = k && slots(k) === 1;
          Object.assign(d, { rackId: k ? id : null, roomId: t === 'r' ? id : null, row: one ? 1 : null, col: one ? 1 : null, spot: '' });
          render();
          draw();
          if (k) lookAt(k);
        },
      },
      h('option', { value: '' }, tr('Decide later')),
      groups.map(([m, l]) =>
        h('optgroup', { label: m.name }, l.map(opt), h('option', { value: 'r:' + m.id }, tr('Loose in {room}', { room: m.name }))),
      ),
      out.length ? h('optgroup', { label: tr('Outside any room') }, out.map(opt)) : null,
    );
    const spots = l =>
      h(
        'div',
        { class: 'field' },
        h('span', { class: 'lab' }, r ? tr('Position inside (optional)') : tr('Which corner, seen from above (optional)')),
        h(
          'div',
          { class: 'spot' },
          l.map(([k, t]) =>
            h(
              'button',
              {
                type: 'button',
                'aria-pressed': String(d.spot === k),
                onclick: () => {
                  d.spot = d.spot === k ? '' : k;
                  render();
                },
              },
              tr(t),
            ),
          ),
        ),
      );
    const bind =
      (k, f = v => v) =>
      e => {
        d[k] = f(e.target.value);
      };
    return [
      h('h1', null, editing ? tr('Edit item') : tr('Add an item')),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'grow go', disabled: !assets, onclick: () => $('cam').click() }, tr('Take photo')),
        h('button', { class: 'grow', disabled: !assets, onclick: () => $('pick').click() }, tr('Choose photos')),
      ),
      !assets && h('p', { class: 'soft' }, assetsAsked ? tr('Photos cannot be saved in this view.') : tr('Getting photo storage ready…')),
      d.busy ? h('p', { class: 'soft', role: 'status' }, tr('Saving {photos}…', { photos: plural(d.busy, 'photo') })) : null,
      d.photos.length
        ? h(
            'div',
            { class: 'thumbs' },
            d.photos.map(x =>
              h(
                'figure',
                null,
                h('img', { src: photoUrl(x), alt: tr('Photo') }),
                h(
                  'button',
                  {
                    type: 'button',
                    'aria-label': tr('Remove photo'),
                    onclick: () => {
                      d.photos = d.photos.filter(y => y !== x);
                      d.removed.push(x);
                      render();
                    },
                  },
                  '×',
                ),
              ),
            ),
          )
        : null,
      field(
        tr('Name'),
        h('input', {
          id: 'i-name',
          value: d.name,
          placeholder: tr('Such as “Cordless drill”'),
          autocomplete: 'off',
          oninput: bind('name'),
        }),
      ),
      h(
        'div',
        { class: 'two' },
        h(
          'div',
          { class: 'field' },
          h('label', { for: 'i-qty' }, tr('Quantity')),
          stepper('i-qty', d.qty, 1, 9999, v => {
            d.qty = v;
          }),
        ),
        field(tr('Category'), h('input', { id: 'i-cat', list: 'cats', value: categoryName(d.category), oninput: bind('category') })),
      ),
      h(
        'datalist',
        { id: 'cats' },
        [...new Set([...CATS, ...[...S.items.values()].map(i => i.category).filter(Boolean)])].map(c =>
          h('option', { value: categoryName(c) }),
        ),
      ),
      field(tr('Where is it?'), sel),
      r && slots(r) > 1
        ? h(
            'div',
            { class: 'field' },
            h('span', { class: 'lab' }, tr('Compartment, front view with row 1 at the top')),
            cellGrid(r, { r: d.row, c: d.col }, (a, b) => {
              d.row = a;
              d.col = b;
              render();
              draw();
            }),
          )
        : null,
      r ? spots(SPOTS) : rm ? spots(RSPOTS) : null,
      (r || rm) &&
        field(
          tr('Inside a box or bag? (optional)'),
          h('input', { id: 'i-box', value: d.container, placeholder: tr('Such as “Blue box”'), oninput: bind('container') }),
        ),
      h(
        'details',
        { open: !!(d.notes || d.expires) },
        h('summary', { style: 'min-height:44px;padding:10px 0;cursor:pointer;font-weight:500' }, tr('Notes and expiry date')),
        h(
          'div',
          { class: 'stack' },
          field(tr('Notes'), h('textarea', { id: 'i-notes', value: d.notes, oninput: bind('notes') })),
          field(tr('Expiry date'), h('input', { id: 'i-exp', type: 'date', value: d.expires, oninput: bind('expires') })),
        ),
      ),
      h(
        'div',
        { class: 'stack' },
        h('button', { class: 'go', disabled: !!d.busy, onclick: () => saveItem(false) }, editing ? tr('Save changes') : tr('Save item')),
        !editing && h('button', { disabled: !!d.busy, onclick: () => saveItem(true) }, tr('Save and add another here')),
        !editing &&
          d.photos.length > 1 &&
          h('button', { disabled: !!d.busy, onclick: savePhotos }, tr('Save as {n} separate items to name later', { n: d.photos.length })),
        h('button', { class: 'link', onclick: cancelForm }, tr('Cancel')),
      ),
    ];
  },
};
