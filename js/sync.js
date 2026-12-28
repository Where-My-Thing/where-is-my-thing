/* ---------- sync through the person's own Google Drive ----------
   The plan and photos go to a hidden folder in that person's Drive which only this app can open.
   There is no server: this page talks to Google directly, and only after "Connect" was chosen. */
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const DOC_PATH = /^(home|rooms|racks|items)\/[\w-]{1,80}$/;
const DAY = 864e5;

const remember = {
  // small notes for this browser; storage may be blocked
  get: k => {
    try {
      return localStorage.getItem('wimt-' + k);
    } catch (e) {
      return null;
    }
  },
  set: (k, v) => {
    try {
      v == null ? localStorage.removeItem('wimt-' + k) : localStorage.setItem('wimt-' + k, v);
    } catch (e) {
      /* not kept */
    }
  },
};
const canSync = () => !!(window.localSync && GOOGLE_CLIENT_ID);
const sync = { state: 'idle', message: '', token: null, client: null }; // state: idle, busy, choose, tap, error
const syncLinked = () => canSync() && remember.get('drive') === '1';
const lastSync = () => +remember.get('synced') || 0;

const setSync = (state, message = '') => {
  const same = sync.state === state && sync.message === message;
  sync.state = state;
  sync.message = message;
  if (same && view.name !== 'drive') return;
  if (loaded && !guide && !typing() && ['plan', 'find', 'drive'].includes(view.name)) render();
};

/* Google's sign-in script is loaded only for people who open or use this feature */
let googleReady = null;
const loadGoogle = () =>
  (googleReady ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = ok;
    s.onerror = () => {
      googleReady = null;
      s.remove();
      no(new Error('offline'));
    };
    document.head.append(s);
  }).then(() => {
    sync.client = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: r => {
        if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, DRIVE_SCOPE))
          return setSync('error', tr('Google Drive access was not allowed.'));
        keepToken({ value: r.access_token, until: Date.now() + (r.expires_in - 60) * 1000 });
        syncNow();
      },
      error_callback: e =>
        setSync(
          syncLinked() ? 'tap' : 'idle',
          e.type === 'popup_failed_to_open' ? tr('The browser blocked the Google window. Allow pop-ups and try again.') : '',
        ),
    });
  }));
const keepToken = t => {
  // survives a reload, but not closing the tab
  sync.token = t;
  try {
    t ? sessionStorage.setItem('wimt-token', JSON.stringify(t)) : sessionStorage.removeItem('wimt-token');
  } catch (e) {
    /* only for this page then */
  }
};
const hasToken = () => !!sync.token && sync.token.until > Date.now();

/* must run directly in a click, because it may open Google's window */
const connectDrive = () => {
  if (hasToken()) return syncNow();
  if (!sync.client)
    return loadGoogle().then(
      () => setSync('tap', tr('Ready. Tap once more.')),
      () => setSync('error', tr('Google cannot be reached. Check your connection.')),
    );
  sync.client.requestAccessToken({ prompt: '' });
};
const disconnectDrive = () => {
  // keeps the plan here and the copy in Drive
  if (hasToken() && window.google) google.accounts.oauth2.revoke(sync.token.value, () => {});
  keepToken(null);
  remember.set('drive', null);
  setSync('idle');
};

const driveCall = async (url, options = {}) => {
  const r = await fetch(url, { ...options, headers: { ...options.headers, Authorization: 'Bearer ' + sync.token.value } });
  if (r.ok) return r;
  const text = await r.text().catch(() => '');
  throw { status: r.status, full: /storageQuotaExceeded/.test(text) };
};
const driveList = async () => {
  const files = [];
  let page = '';
  do {
    const r = await (
      await driveCall(
        DRIVE +
          '?spaces=appDataFolder&pageSize=1000&orderBy=createdTime&fields=nextPageToken,files(id,name,createdTime)' +
          (page && '&pageToken=' + encodeURIComponent(page)),
      )
    ).json();
    files.push(...r.files);
    page = r.nextPageToken || '';
  } while (page);
  return files;
};
const driveCreate = (name, blob) => {
  const edge = 'wimt' + uid();
  const body = new Blob([
    `--${edge}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: ['appDataFolder'] })}\r\n--${edge}\r\nContent-Type: ${blob.type}\r\n\r\n`,
    blob,
    `\r\n--${edge}--`,
  ]);
  return driveCall(DRIVE_UPLOAD + '?uploadType=multipart&fields=id', {
    method: 'POST',
    headers: { 'Content-Type': 'multipart/related; boundary=' + edge },
    body,
  });
};
const inTurns = async (list, job, width = 4) => {
  // a few transfers at a time
  const todo = [...list];
  await Promise.all(
    Array.from({ length: width }, async () => {
      while (todo.length) await job(todo.shift());
    }),
  );
};

/* the newest version of every document wins; deletions count as versions too */
const mergePlans = (a, b) => {
  const out = { ...a };
  for (const [path, e] of Object.entries(b)) if (!out[path] || e.t > out[path].t) out[path] = e;
  return out;
};
const cleanPlan = docs =>
  Object.fromEntries(
    Object.entries(docs || {}).filter(
      ([p, e]) => DOC_PATH.test(p) && e && Number.isFinite(e.t) && (e.gone || (e.data && typeof e.data === 'object')),
    ),
  );
const hasPlan = docs => Object.entries(docs).some(([p, e]) => !e.gone && /^(rooms|racks|items)\//.test(p));
const samePlan = (a, b) => {
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every(p => b[p]?.t === a[p].t);
};

const syncOnce = async choice => {
  const files = await driveList(),
    plans = files.filter(f => f.name === 'plan.json'),
    photos = new Map(files.filter(f => f.name.startsWith('photo-')).map(f => [f.name.slice(6), f]));
  let remote = {},
    planId = '';
  for (const f of plans) {
    const p = await (await driveCall(DRIVE + '/' + f.id + '?alt=media')).json();
    planId ||= p.planId;
    remote = mergePlans(remote, cleanPlan(p.docs));
  }
  const local = await window.localSync.dump(),
    known = planId && planId === remember.get('plan-id');
  let all;
  if (!known && hasPlan(local) && hasPlan(remote)) {
    // two separate homes: the person decides
    if (!choice) return 'choose';
    const now = Date.now(),
      [keep, drop] = choice === 'drive' ? [remote, local] : [local, remote];
    all = Object.fromEntries(Object.entries(keep).map(([p, e]) => [p, choice === 'drive' ? e : { ...e, t: now }]));
    for (const p of Object.keys(drop)) if (!all[p]) all[p] = { t: now, gone: true };
  } else all = mergePlans(local, remote);

  const used = new Set(
    Object.entries(all)
      .filter(([p, e]) => p.startsWith('items/') && !e.gone)
      .flatMap(([, e]) => (Array.isArray(e.data.photos) ? e.data.photos : [])),
  );
  await inTurns(
    [...used].filter(id => !window.localPhotos.has(id) && photos.has(id)),
    async id => window.localSync.addPhoto(id, await (await driveCall(DRIVE + '/' + photos.get(id).id + '?alt=media')).blob()),
  );
  await inTurns(
    [...used].filter(id => window.localPhotos.has(id) && !photos.has(id)),
    async id => {
      const b = await window.localSync.photoBlob(id);
      if (b) await driveCreate('photo-' + id, b);
    },
  );
  if (choice === 'drive' && !known) await exportJson(); // a copy of what is about to be replaced
  await window.localSync.load(all, !!choice && !known);

  planId ||= uid();
  const old = Date.now() - 365 * DAY, // deletions are forgotten after a year
    docs = Object.fromEntries(Object.entries(all).filter(([, e]) => !e.gone || e.t > old));
  if (!plans.length || plans.length > 1 || !samePlan(docs, remote)) {
    const blob = new Blob([JSON.stringify({ app: 'where-is-my-thing', planId, docs })], { type: 'application/json' });
    if (plans.length)
      await driveCall(DRIVE_UPLOAD + '/' + plans[0].id + '?uploadType=media', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: blob,
      });
    else await driveCreate('plan.json', blob);
  }
  for (const f of plans.slice(1)) await driveCall(DRIVE + '/' + f.id, { method: 'DELETE' });
  // photos of deleted things; new ones are spared, because another device may be about to use them
  for (const [id, f] of photos)
    if (!used.has(id) && Date.now() - Date.parse(f.createdTime) > DAY) await driveCall(DRIVE + '/' + f.id, { method: 'DELETE' });
  remember.set('plan-id', planId);
  return 'done';
};

let syncRunning = false,
  syncAgain = false,
  syncTimer = 0;
const syncNow = async choice => {
  if (!canSync()) return;
  if (!hasToken()) {
    if (syncLinked()) setSync('tap');
    return;
  }
  if (syncRunning) {
    syncAgain = true;
    return;
  }
  syncRunning = true;
  if (sync.state !== 'idle' || !syncLinked()) setSync('busy');
  try {
    const first = !syncLinked(),
      result = await syncOnce(choice);
    if (result === 'choose') setSync('choose');
    else {
      remember.set('drive', '1');
      remember.set('synced', Date.now());
      setSync('idle');
      if (first) toast(tr('Connected. Your plan is now in your Google Drive.'));
    }
  } catch (e) {
    if (e?.status === 401) {
      keepToken(null);
      setSync('tap');
    } else
      setSync(
        'error',
        e?.full
          ? tr('Your Google Drive is full.')
          : e?.status
            ? tr('Google Drive did not accept the sync. Try again later.')
            : tr('Google cannot be reached. Check your connection.'),
      );
  }
  syncRunning = false;
  if (syncAgain) {
    syncAgain = false;
    syncSoon();
  }
};
const syncSoon = (wait = 4000) => {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => syncLinked() && syncNow(), wait);
};

const startSync = () => {
  if (window.localSync)
    window.localSync.onChange = () => {
      remember.set('changed', Date.now());
      if (syncLinked() && sync.state !== 'choose') syncSoon();
    };
  if (!syncLinked()) return;
  try {
    sync.token = JSON.parse(sessionStorage.getItem('wimt-token'));
  } catch (e) {
    sync.token = null;
  }
  loadGoogle().catch(() => {});
  syncNow();
  const look = () => {
    const waiting = +remember.get('changed') > lastSync(); // the app may be closed next, so send what is left
    if ((document.visibilityState === 'visible' || waiting) && syncLinked() && hasToken() && sync.state !== 'choose') syncNow();
  };
  document.addEventListener('visibilitychange', look);
  addEventListener('online', look);
  setInterval(look, 60000);
};

/* ---------- what people see ---------- */
const syncStatus = () =>
  sync.message ||
  (sync.state === 'busy'
    ? tr('Syncing…')
    : sync.state === 'tap'
      ? tr('Tap to continue syncing.')
      : lastSync()
        ? tr('Last synced: {time}', { time: timeText(lastSync()) })
        : '');
const timeText = t => new Date(t).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });
const drivePage = () => {
  if (!sync.client)
    loadGoogle().then(
      () => view.name === 'drive' && render(),
      () => {},
    );
  const choose = sync.state === 'choose',
    linked = syncLinked();
  return [
    back(tr('Your home'), { name: 'plan' }),
    h('h1', null, tr('Sync with Google Drive')),
    choose
      ? [
          h('p', null, tr('There is already a different plan in your Google Drive. Which one do you want to keep?')),
          h('button', { class: 'go', id: 'keep-drive', onclick: () => syncNow('drive') }, tr('Keep the plan from Google Drive')),
          h('p', { class: 'soft' }, tr('The plan on this device is replaced. A backup of it is downloaded first.')),
          h('button', { class: 'bad', id: 'keep-device', onclick: () => syncNow('device') }, tr('Keep the plan on this device')),
          h('p', { class: 'soft' }, tr('The plan in Google Drive is deleted. This cannot be undone.')),
          h(
            'button',
            {
              class: 'link',
              onclick: () => {
                keepToken(null);
                setSync('idle');
              },
            },
            tr('Cancel'),
          ),
        ]
      : [
          h('p', null, tr('See the same plan and photos on your phone and computer. Connect each device to the same Google account.')),
          h(
            'p',
            { class: 'soft' },
            tr('Your data goes only to a hidden folder in your own Google Drive. This app cannot see your other files.'),
          ),
          syncStatus() && h('p', { class: 'note', role: 'status' }, syncStatus()),
          h(
            'button',
            { class: 'go', id: 'connect', disabled: sync.state === 'busy' || !sync.client, onclick: connectDrive },
            linked ? tr('Sync now') : tr('Connect Google Drive'),
          ),
          linked &&
            h(
              'p',
              { class: 'soft' },
              tr('Changes sync by themselves while the app is open. Google asks for a new tap after about an hour.'),
            ),
          linked && h('button', { onclick: disconnectDrive }, tr('Disconnect this device')),
        ],
    h('a', { href: 'privacy.html', target: '_blank', rel: 'noopener' }, tr('Privacy')),
  ];
};

/* a gentle nudge when the last copy is old */
const safeCopy = () => Math.max(+remember.get('backup') || 0, syncLinked() ? lastSync() : 0);
const backupText = () => {
  const t = +remember.get('backup');
  return t ? tr('Last backup: {date}', { date: dateText(t) }) : tr('No backup yet.');
};
const backupReminder = () => {
  if (!window.localPhotos || ro || isNew() || !S.items.size) return null;
  const now = Date.now(),
    changedAt = +remember.get('changed') || 0;
  if (syncLinked() && ['tap', 'error'].includes(sync.state))
    return h(
      'div',
      { class: 'note row between' },
      h('span', null, tr('Google Drive sync is paused.')),
      h('button', { onclick: connectDrive }, tr('Sync now')),
    );
  if (changedAt <= safeCopy() || now - safeCopy() < 14 * DAY || now < (+remember.get('later') || 0)) return null;
  if (!safeCopy() && S.items.size < 5) return null;
  return h(
    'div',
    { class: 'note stack', id: 'remind' },
    h('b', null, tr('Time for a backup')),
    h('span', null, tr('Your home is saved only in this browser.') + ' ' + backupText()),
    h(
      'div',
      { class: 'row' },
      h(
        'button',
        {
          class: 'go',
          onclick: () =>
            exportJson().then(() => {
              if (view.name === 'find') render();
            }),
        },
        tr('Download backup'),
      ),
      h(
        'button',
        {
          onclick: () => {
            remember.set('later', now + 7 * DAY);
            render();
          },
        },
        tr('Later'),
      ),
    ),
  );
};

/* ---------- installing ---------- */
let installer = null;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installer = e;
  if (view.name === 'plan' && loaded && !typing()) render();
});
addEventListener('appinstalled', () => {
  installer = null;
  if (view.name === 'plan' && !typing()) render();
});
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const installPart = () => {
  if (!window.localPhotos || installed()) return null;
  if (installer)
    return h(
      'button',
      {
        id: 'install',
        onclick: async () => {
          const i = installer;
          installer = null;
          await i.prompt();
          render();
        },
      },
      tr('Install as an app'),
    );
  if (/iPhone|iPad/.test(navigator.userAgent))
    return h(
      'p',
      { class: 'soft' },
      tr(
        'To install on iPhone or iPad: tap Share, then Add to Home Screen. The installed app starts empty, so download a backup first and restore it there.',
      ),
    );
  return null;
};
if (window.localPhotos && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
