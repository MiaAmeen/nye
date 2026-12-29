// How the site works. You should not need to change this file, except for the
// two functions in "THE LAST MINUTE".
{
const $ = id => document.getElementById(id);
const body = document.body;

/* ================= THE LAST MINUTE ================= */

// Runs once a second for the last minute: 60, 59, 58 ... 1.
// While it runs, <body> also has the class "final-minute", for use in style.css.
function onFinalMinute(secondsLeft) {}

// Runs at midnight. After that, <body> has the class "new-year".
function onMidnight() {
  $('label').textContent = S.midnightText;
  $('digits').textContent = year;
}

/* ================= SETTINGS ================= */
// Order: these defaults, then settings.js, then edits not yet copied into settings.js.
const DEFAULTS = {
  playlist: '', backupVideo: 'backup.mp4', labelText: '2027 in', midnightText: 'Happy New Year',
  font: 'bold', clockColor: '#ffffff', clockSize: 1, clockX: 50, clockY: 82, backgroundColor: '#160b1f'
};
let S = { ...DEFAULTS };
let published = '';

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('nye-' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('nye-' + k, JSON.stringify(v)); } catch {} }
};

function loadSettings() {
  published = JSON.stringify(window.SETTINGS || {});
  const draft = store.get('draft');
  // Edits made here are dropped once settings.js itself changes.
  S = { ...DEFAULTS, ...window.SETTINGS, ...(draft?.basedOn === published ? draft.changes : {}) };
}
function change(changes) {
  Object.assign(S, changes);
  const draft = store.get('draft');
  store.set('draft', { basedOn: published, changes: { ...(draft?.basedOn === published ? draft.changes : {}), ...changes } });
}

function settingsFile() {
  const q = JSON.stringify;
  const line = (key, comment) => `  ${key}: ${q(S[key])},`.padEnd(37) + (comment ? ' // ' + comment : '');
  return `// EVERYTHING YOU ARE LIKELY TO CHANGE IS IN THIS FILE.
// Keep the quotes and the comma at the end of each line.

window.SETTINGS = {
${line('playlist', 'YouTube playlist link (public or unlisted)')}
${line('backupVideo', 'backup video file, uploaded next to this one')}

${line('labelText', 'small text above the clock')}
${line('midnightText', 'text that appears at midnight')}

${line('font', 'bold, deco, round or elegant')}
${line('clockColor').trimEnd()}
${line('clockSize', '1 is normal, 0.5 is half, 1.5 is bigger')}
${line('clockX', '0 is the left edge, 100 is the right')}
${line('clockY', '0 is the top edge, 100 is the bottom')}
${line('backgroundColor', 'start screen, and behind the videos')}
};
`;
}

/* ================= CLOCK ================= */
// Midnight at the start of the new year, in this device's own time zone.
const loadedAt = new Date();
const year = loadedAt.getFullYear() + (loadedAt.getMonth() === 0 && loadedAt.getDate() === 1 ? 0 : 1);
const midnight = new Date(year, 0, 1).getTime();
let target = midnight, shown = null;

function draw(s) {
  const two = n => String(n).padStart(2, '0');
  const d = Math.floor(s / 86400);
  const text = `${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  $('digits').innerHTML = [...text].map(c => c === ':' ? '<i>:</i>' : `<b>${c}</b>`).join('');
  $('label').textContent = S.labelText + (d ? ` ${d} ${d === 1 ? 'day' : 'days'} and` : '');
}
function tick() {
  const s = Math.max(0, Math.ceil((target - Date.now()) / 1000));
  if (s === shown) return;
  shown = s;
  body.classList.toggle('final-minute', s > 0 && s <= 60);
  body.classList.toggle('new-year', s === 0);
  if (s === 0) onMidnight();
  else { draw(s); if (s <= 60) onFinalMinute(s); }
  place();
}
function redraw() { shown = null; tick(); }

function place() {                       // keeps the whole clock on screen
  const c = $('clock'), w = c.offsetWidth / 2, h = c.offsetHeight / 2;
  const fit = (v, half, size) => half * 2 >= size ? size / 2 : Math.min(size - half, Math.max(half, v));
  c.style.left = fit(innerWidth * S.clockX / 100, w, innerWidth) + 'px';
  c.style.top = fit(innerHeight * S.clockY / 100, h, innerHeight) + 'px';
}
async function applyLook() {
  const css = document.documentElement.style;
  const font = ['bold', 'deco', 'round', 'elegant'].includes(S.font) ? S.font : 'bold';
  css.setProperty('--font', font);
  css.setProperty('--clock', S.clockColor);
  css.setProperty('--background', S.backgroundColor);
  css.setProperty('--scale', Number(S.clockSize) || 1);
  redraw();
  try { await document.fonts.load(`600 100px ${font}`, '0123456789'); } catch {}
  const pen = document.createElement('canvas').getContext('2d');
  pen.font = `600 100px ${font}`;
  const widest = Math.max(...[...'0123456789'].map(c => pen.measureText(c).width));
  css.setProperty('--cell', widest / 100 + 0.02 + 'em');
  place();
}
addEventListener('resize', place);

/* ================= BACKUP VIDEO ================= */
const film = $('backup');
let haveBackup = false, usingBackup = false;

// A video chosen on this device is kept inside this browser, so it needs no internet.
function db(mode, action) {
  return new Promise((ok, fail) => {
    const open = indexedDB.open('nye', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('files');
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const t = open.result.transaction('files', mode), r = action(t.objectStore('files'));
      t.oncomplete = () => ok(r.result);
      t.onerror = t.onabort = () => fail(t.error);
    };
  });
}
function setFilm(src, status, own) {
  haveBackup = !!src;
  if (src) film.src = src; else film.removeAttribute('src');
  $('backup-status').textContent = status;
  $('unpick').hidden = !own;
}
async function findBackup() {
  try {
    const own = await db('readonly', s => s.get('backup'));
    if (own) return setFilm(URL.createObjectURL(own), 'Ready: ' + (own.name || 'video on this device'), true);
  } catch {}
  if (!S.backupVideo) return setFilm('', 'None', false);
  try {
    const r = await fetch(S.backupVideo);
    if (!r.ok) throw 0;
    setFilm(S.backupVideo, 'Downloading ' + S.backupVideo + '…', false);
    // Download all of it now, so it still plays if the internet drops later.
    const url = URL.createObjectURL(await r.blob());
    if (!usingBackup) setFilm(url, 'Ready: ' + S.backupVideo, false);
  } catch {
    if (haveBackup) $('backup-status').textContent = 'Ready, but needs internet: ' + S.backupVideo;
    else setFilm('', 'None yet', false);
  }
}
film.onerror = () => {
  if (!film.getAttribute('src')) return;
  haveBackup = false;
  $('backup-status').textContent = 'This device cannot play that video. Use an MP4 file.';
  if (usingBackup) note('The backup video cannot be played on this device.');
};
$('pick').onclick = () => $('file').click();
$('file').onchange = async () => {
  const f = $('file').files[0];
  if (!f) return;
  setFilm(URL.createObjectURL(f), 'Ready: ' + f.name, true);
  try { await db('readwrite', s => s.put(f, 'backup')); }
  catch { if (haveBackup) $('backup-status').textContent = 'Ready until you close this page: ' + f.name; }
};
$('unpick').onclick = async () => {
  try { await db('readwrite', s => s.delete('backup')); } catch {}
  $('file').value = '';
  findBackup();
};

function playBackup(reason) {
  if (usingBackup || !running) return;
  if (!haveBackup) return note(reason ? reason + ' There is no backup video to switch to.' : 'No backup video yet. Add one on the start screen.');
  usingBackup = true;
  clearTimeout(patience);
  try { player?.pauseVideo?.(); } catch {}
  film.hidden = false;
  film.muted = muted;
  $('swap').textContent = 'Back to YouTube';
  note(reason ? reason + ' Playing the backup video.' : '');
  setTimeout(() => { if (usingBackup) note(''); }, 8000);
  film.play().catch(() => {
    film.muted = muted = true; showMute();
    film.play().catch(() => {});
    note('Tap Unmute for sound.');
  });
}
function stopBackup() {
  usingBackup = false;
  film.pause(); film.hidden = true;
  $('swap').textContent = 'Play backup';
}

/* ================= YOUTUBE ================= */
let player, source, failures = 0, running = false, muted = false, patience, skip, played = false;

function parse(text) {
  const list = text.match(/[?&]list=([\w-]+)/)?.[1] || text.trim().match(/^(?:PL|UU|OL)[\w-]{10,}$/)?.[0];
  if (list === 'WL' || list === 'LL') return { error: 'Watch Later and Liked Videos are private. Use a public or unlisted playlist.' };
  if (list) return { list };
  const ids = [...text.matchAll(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/live\/|\/embed\/)([\w-]{11})/g)].map(m => m[1]);
  return ids.length ? { ids } : { error: 'That does not look like a YouTube link.' };
}
function note(text) { $('note').textContent = text; $('note').hidden = !text; }

// Switch to the backup if YouTube has not recovered after this many seconds.
function giveUpAfter(seconds, reason) {
  clearTimeout(patience);
  patience = setTimeout(() => playBackup(reason), seconds * 1000);
}

function startYouTube() {
  note(''); failures = 0; played = false; clearTimeout(skip);
  giveUpAfter(15, 'YouTube did not load.');
  if (player?.loadPlaylist) return loadVideos();
  if (window.YT?.Player) return makePlayer();
  window.onYouTubeIframeAPIReady = makePlayer;
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => { s.remove(); playBackup('Cannot reach YouTube.'); };
  document.head.append(s);
}
function loadVideos() {
  if (usingBackup || !running) return;
  if (source.list) player.loadPlaylist({ listType: 'playlist', list: source.list });
  else player.loadPlaylist(source.ids);
  player.setLoop(true);
  if (muted) player.mute(); else player.unMute();
  // iPads and iPhones often insist on one tap on the video itself before playing sound.
  clearTimeout(patience);
  patience = setTimeout(askForTap, 4000);
}
function askForTap() {
  if (usingBackup || !running || played) return;
  const state = player.getPlayerState();
  if (state === YT.PlayerState.BUFFERING) return giveUpAfter(20, 'YouTube is stuck loading.');
  clearTimeout(patience);
  body.classList.add('tap');
  $('shield').hidden = true;
  note('Tap the video once to start it. If nothing happens, tap Play backup.');
  wake();
}
function makePlayer() {
  if (player) return;
  player = new YT.Player('player', {
    width: '100%', height: '100%',
    playerVars: { autoplay: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0, iv_load_policy: 3, origin: location.origin },
    events: {
      onReady: loadVideos,
      onAutoplayBlocked: askForTap,
      onStateChange: e => {
        if (usingBackup || !running) { if (e.data === YT.PlayerState.PLAYING) player.pauseVideo(); return; }
        if (e.data === YT.PlayerState.PLAYING) {
          played = true; failures = 0; clearTimeout(patience); note('');
          body.classList.remove('tap'); $('shield').hidden = false;
        }
        if (e.data === YT.PlayerState.BUFFERING && played) giveUpAfter(20, 'YouTube is stuck loading.');
      },
      onError: e => {
        if (usingBackup || !running) return;
        // Some owners do not allow their videos on other sites: skip those, but not forever.
        if (e.data === 153 || ++failures >= 6 || source.ids?.length === 1)
          return playBackup('YouTube will not play ' + (source.ids?.length === 1 ? 'this video' : 'these videos') + ' here.');
        giveUpAfter(20, 'YouTube is not responding.');
        clearTimeout(skip);
        skip = setTimeout(() => { if (!usingBackup && running) player.nextVideo(); }, 800);
      }
    }
  });
}

/* ================= START AND CONTROLS ================= */
let lock;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !running) return;
  keepAwake();
  if (usingBackup) film.play().catch(() => {});
});

function begin(testSeconds) {
  const text = $('links').value.trim();
  const result = text ? parse(text) : { error: haveBackup ? '' : 'Add a YouTube link or a backup video first.' };
  $('error').textContent = result.error || '';
  if (result.error) return;
  if (text !== S.playlist) change({ playlist: text });
  source = result; running = true;
  // Touching the backup video during this tap is what lets it play by itself later on an iPad.
  if (haveBackup) { film.muted = false; film.play().catch(() => {}); film.pause(); }
  target = testSeconds ? Date.now() + testSeconds * 1000 : midnight;
  $('setup').hidden = true; $('clock').hidden = false; $('bar').hidden = false;
  redraw();
  document.documentElement.requestFullscreen?.()?.catch?.(() => {});
  keepAwake();
  if (text) startYouTube(); else playBackup();
  wake();
}
$('form').onsubmit = e => { e.preventDefault(); begin(); };
$('rehearse').onclick = () => begin(90);

function showMute() { $('mute').textContent = muted ? 'Unmute' : 'Mute'; }
const actions = {
  next() { if (usingBackup) film.currentTime = 0; else player?.nextVideo?.(); },
  mute() {
    muted = !muted; showMute();
    if (usingBackup) { film.muted = muted; film.play().catch(() => {}); note(''); }
    else if (player?.mute) muted ? player.mute() : player.unMute();
  },
  swap() {
    if (!usingBackup) return playBackup();
    if (!source.list && !source.ids) return note('No YouTube link yet. Add one on the start screen.');
    stopBackup(); startYouTube();
  },
  edit() { openEditor(); },
  home() {
    running = false; clearTimeout(patience); stopBackup(); note('');
    body.classList.remove('tap', 'idle'); $('shield').hidden = false;
    try { player?.pauseVideo?.(); } catch {}
    lock?.release?.().catch(() => {});
    $('setup').hidden = false; $('clock').hidden = true; $('bar').hidden = true;
  }
};
for (const id in actions) $(id).onclick = actions[id];
addEventListener('keydown', e => {
  if (!running || body.classList.contains('editing') || e.metaKey || e.ctrlKey || e.altKey) return;
  const id = { n: 'next', m: 'mute', b: 'swap' }[e.key.toLowerCase()];
  if (id) actions[id]();
});

let sleep;
function wake() {
  body.classList.add('awake'); body.classList.remove('idle');
  clearTimeout(sleep);
  sleep = setTimeout(() => {
    if (body.classList.contains('tap')) return;      // still waiting for a tap on the video
    body.classList.remove('awake');
    if (running && !body.classList.contains('editing')) { body.classList.add('idle'); window.focus(); }
  }, 5000);
}
addEventListener('pointermove', wake);
addEventListener('pointerdown', wake);

/* ================= VISUAL EDITOR ================= */
const fields = document.querySelectorAll('[data-key]');
function openEditor() {
  body.classList.add('editing'); body.classList.remove('idle');
  fields.forEach(f => f.value = S[f.dataset.key]);
  $('setup').hidden = true; $('clock').hidden = false; $('bar').hidden = true;
  $('editor').hidden = false; $('copied').textContent = ''; $('output').hidden = true;
  redraw();
}
$('edit-start').onclick = openEditor;
$('done').onclick = () => {
  body.classList.remove('editing'); $('editor').hidden = true;
  if (running) $('bar').hidden = false; else actions.home();
};
fields.forEach(f => f.oninput = () => {
  change({ [f.dataset.key]: f.type === 'range' ? Number(f.value) : f.value });
  applyLook();
});
$('reset').onclick = () => {
  store.set('draft', null); loadSettings(); applyLook();
  $('links').value = S.playlist;
  fields.forEach(f => f.value = S[f.dataset.key]);
  $('copied').textContent = 'Back to what is in settings.js.';
};
$('copy').onclick = async () => {
  if (!running) S.playlist = $('links').value.trim();
  $('output').value = settingsFile();
  try {
    await navigator.clipboard.writeText($('output').value);
    $('copied').textContent = 'Copied. Paste it over everything in settings.js on GitHub.';
  } catch {
    $('output').hidden = false; $('output').select();
    $('copied').textContent = 'Copy the text below, then paste it over everything in settings.js on GitHub.';
  }
};
let grab;
$('clock').onpointerdown = e => {
  if (!body.classList.contains('editing')) return;
  const r = $('clock').getBoundingClientRect();
  grab = { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  $('clock').setPointerCapture(e.pointerId);
  e.preventDefault();
};
$('clock').onpointermove = e => {
  if (!grab) return;
  const pct = (v, size) => Math.round(Math.min(100, Math.max(0, v / size * 100)) * 10) / 10;
  Object.assign(S, { clockX: pct(e.clientX - grab.x, innerWidth), clockY: pct(e.clientY - grab.y, innerHeight) });
  place();
};
$('clock').onpointerup = $('clock').onpointercancel = () => {
  if (grab) change({ clockX: S.clockX, clockY: S.clockY });
  grab = null;
};

/* ================= GO ================= */
function boot() {
  loadSettings();
  $('links').value = S.playlist;
  const zone = new Intl.DateTimeFormat('en-US', { timeZoneName: 'long' }).formatToParts(new Date(midnight)).find(p => p.type === 'timeZoneName').value;
  $('when').textContent = `Counting down to midnight on January 1, ${year}, ${zone}.`;
  if (!window.SETTINGS) $('error').textContent = 'settings.js is missing or has a typo, so the default look is being used.';
  applyLook(); findBackup();
  setInterval(tick, 50);
}
// The date on the end makes sure a freshly edited settings.js is used, not an old saved copy.
const s = document.createElement('script');
s.src = 'settings.js?' + Date.now();
s.onload = s.onerror = boot;
document.head.append(s);
}
