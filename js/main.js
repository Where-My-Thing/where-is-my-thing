/* ---------- buttons that are always there ---------- */
$('t-find').onclick = () => go({ name: 'find' });
$('t-plan').onclick = () => go({ name: 'plan' });
$('t-form').onclick = () => {
  if (isNew()) {
    toast(tr('Pick a layout first, so there is somewhere to put things'));
    return;
  }
  guide = null;
  startForm(view.name === 'rack' ? { rackId: view.id, row: cellSel?.r || null, col: cellSel?.c || null } : {});
};
$('v3').onclick = () => setTop(false);
$('v2').onclick = () => setTop(true);
$('fit').onclick = fit;
$('walls').onclick = () => {
  if (!G) return;
  G.walls = !G.walls;
  $('walls').setAttribute('aria-pressed', G.walls);
  draw();
};
$('grow').onclick = () => {
  const on = document.body.toggleAttribute('data-tall');
  $('grow').setAttribute('aria-pressed', on);
};
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !typing()) {
    e.preventDefault();
    undo();
  }
});

/* ---------- start ---------- */
pickLanguage();
translatePage();
usePreview(layoutName);
start3D();
render();
draw();
const subscribe = () => {
  // subscribe once per collection
  const seen = new Set(),
    need = ['home', 'rooms', 'racks', 'items'];
  const late = setTimeout(() => {
    if (!loaded)
      panel.replaceChildren(
        brand(),
        h('p', null, tr('Your saved home cannot be reached yet. It will appear as soon as the connection is back.')),
      );
  }, 10000);
  for (const c of need)
    db.collection(c).onSnapshot(
      s => {
        const ids = new Set();
        for (const d of s.docs) {
          ids.add(d.id);
          if (!pend.has(c + '/' + d.id) && !(drag && drag.kind)) S[c].set(d.id, { ...d.data(), id: d.id });
        }
        for (const id of [...S[c].keys()]) if (!ids.has(id) && !pend.has(c + '/' + id)) S[c].delete(id);
        if (!s.metadata?.fromCache) seen.add(c);
        if (!loaded && seen.size === need.length) {
          loaded = true;
          clearTimeout(late);
          if (G) G.first = true;
          drawFloors();
          render();
          draw();
          startSync();
        } else if (loaded) changed();
      },
      e => {
        clearTimeout(late);
        problem = tr('The connection to your saved home was lost. Reload the page to continue.');
        notice();
      },
    );
};
(async () => {
  const use = n => (window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
  use('assets').then(a => {
    assets = a;
    assetsAsked = true;
    if (view.name === 'form' && !typing()) render();
  });
  use('user')
    .then(async u => {
      const owner = !!u && ((await u.isOwner()) === true || (await u.can('data.write')) === true);
      asked = true;
      if (owner) {
        ro = false;
        document.body.removeAttribute('data-ro');
      } else choosing = false;
      render();
      draw();
    })
    .catch(() => {
      asked = true;
      render();
    });
  use('downloads').then(d => {
    downloads = d;
    if (view.name === 'plan' && loaded && !typing()) render();
  });
  db = await use('db');
  if (db) subscribe();
  else {
    offline = true;
    loaded = true;
    render();
    draw();
  }
})();
const hot = window.claude?.hot; // keep a half-typed item when a new version loads
hot?.snapshot?.(() => ({ view, q, filter, draft: draft ? { ...draft, busy: 0 } : null }));
hot?.ready?.(d => {
  if (d?.view) {
    view = d.view;
    q = d.q || '';
    filter = d.filter || '';
    draft = d.draft || null;
    render();
    draw();
  }
});
