// How the site works. You should not need to change this file, except for the
// two functions in "THE LAST MINUTE".
{
const $ = id => document.getElementById(id);
const body = document.body;
// Only used for lines missing from settings.js. Make your changes there, not here.
const S = {
  playlist: '', backupVideo: 'backup.mov', midnightText: 'Happy New Year !!!!! ',
  redMinutes: 30, alertMinutes: 10, alertText: '', flashSeconds: 1, fullScreenSeconds: 60, midnightColor: '#ffffff', confettiMinutes: 10,
  font: 'bold', clockColor: '#ffffff', clockSize: 1.6, clockX: 50, clockY: 82, backgroundColor: '#160b1f',
  ...window.SETTINGS
};

/* ================= THE LAST MINUTE ================= */

// Runs once a second for the last minute: 60, 59, 58 ... 1.
// While it runs, <body> also has the class "final-minute", for use in style.css.
function onFinalMinute(secondsLeft) {
  if (secondsLeft <= 10) heartbeat(secondsLeft);
}

// The giant number slams in oversized and settles, a little harder each second.
function heartbeat(secondsLeft) {
  const start = 1.25 + (10 - secondsLeft) * 0.09;      // 1.25 times normal size at 10, about 2 times at 1
  giant.firstChild.animate(
    { scale: [start, 0.93, 1.04, 1], offset: [0, 0.5, 0.75, 1] },
    { duration: 600, easing: 'ease-out' }
  );
}

// Runs at midnight. After that, <body> has the class "new-year".
function onMidnight() {
  $('digits').textContent = S.midnightText;
  $('label').textContent = year;
  confetti(S.confettiMinutes);
}

/* ================= CONFETTI ================= */
function confetti(minutes) {
  if (!(minutes > 0)) return;
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
  canvas.id = 'confetti';
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
  $('clock').before(canvas);                           // in front of the video, behind the text
  const colors = ['#ff3b3b', '#ffd23f', '#3ddc84', '#3fa7ff', '#ff6ad5', '#ffffff'];
  const random = (from, to) => from + Math.random() * (to - from);
  const until = performance.now() + minutes * 60000;
  let pieces = Array.from({ length: Math.min(220, Math.max(90, innerWidth / 6)) }, (_, i) => ({
    x: Math.random(), y: random(-innerHeight, 0), size: random(7, 14), speed: random(110, 260),
    sway: random(10, 40), turn: random(0, 6), spin: random(1.5, 5), color: colors[i % colors.length]
  }));
  let last = performance.now();
  requestAnimationFrame(function fall(t) {
    const seconds = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t;
    if (canvas.width !== innerWidth || canvas.height !== innerHeight) { canvas.width = innerWidth; canvas.height = innerHeight; }
    pen.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.y += p.speed * seconds; p.turn += p.spin * seconds;
      if (p.y > innerHeight + 20 && t < until) { p.y = -20; p.x = Math.random(); }
      pen.setTransform(1, 0, 0, 1, p.x * innerWidth + Math.sin(p.turn) * p.sway, p.y);
      pen.rotate(p.turn);
      pen.scale(1, Math.cos(p.turn * 2));              // makes each piece look like it is tumbling
      pen.fillStyle = p.color;
      pen.fillRect(-p.size / 2, -p.size / 3, p.size, p.size / 1.5);
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    if (t >= until) pieces = pieces.filter(p => p.y <= innerHeight + 20);
    if (pieces.length) requestAnimationFrame(fall);
  });
}

/* ================= CLOCK ================= */
// Midnight at the start of the new year, in this device's own time zone.
// To rehearse, add one of these to the end of the page's address:
//   ?rehearse=10s   the last 10 seconds (any number of seconds works)
//   ?rehearse=60s   the last minute, when the countdown fills the screen
//   ?rehearse=10m   the last 10 minutes, when the message appears
//   ?rehearse=30m   the last 30 minutes, when the clock turns red
// Each starts 5 seconds early, so you see the change happen.
const now = new Date();
const year = now.getFullYear() + (now.getMonth() === 0 && now.getDate() === 1 ? 0 : 1);
const rehearsal = location.search.match(/[?&]rehearse(?:=(\d+)([ms]))?/);
const rehearsalSeconds = rehearsal && (rehearsal[1] || 90) * (rehearsal[2] === 'm' ? 60 : 1) + 5;
const midnight = rehearsal ? Date.now() + rehearsalSeconds * 1000 : new Date(year, 0, 1).getTime();
let shown = null;

// The giant number for the last seconds. The video is paused behind it until midnight.
const giant = document.createElement('div');
giant.id = 'giant'; giant.hidden = true;
giant.append(document.createElement('span'));
body.append(giant);

function tick() {
  const s = Math.max(0, Math.ceil((midnight - Date.now()) / 1000));
  if (s === shown) return;
  shown = s;
  body.classList.toggle('red', s > 0 && s <= S.redMinutes * 60);
  giant.hidden = !(s > 0 && s <= S.fullScreenSeconds);
  giant.firstChild.textContent = s;
  holdVideo(!giant.hidden);
  $('alert').hidden = !(S.alertText && giant.hidden && s > 0 && s <= S.alertMinutes * 60);
  body.classList.toggle('final-minute', s > 0 && s <= 60);
  body.classList.toggle('new-year', s === 0);
  if (s === 0) onMidnight();
  else {
    const two = n => String(n).padStart(2, '0');
    const text = `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
    $('digits').innerHTML = [...text].map(c => c === ':' ? '<i>:</i>' : `<b>${c}</b>`).join('');
    $('label').textContent = `until ${year}...`;
    if (s <= 60) onFinalMinute(s);
  }
  place();
}
function place() {                       // keeps the whole clock on screen
  const c = $('clock');
  c.style.fontSize = '';
  const room = innerWidth * 0.96 / c.offsetWidth;
  if (room < 1) c.style.fontSize = parseFloat(getComputedStyle(c).fontSize) * room + 'px';
  const w = c.offsetWidth / 2, h = c.offsetHeight / 2;
  const fit = (v, half, size) => half * 2 >= size ? size / 2 : Math.min(size - half, Math.max(half, v));
  c.style.left = fit(innerWidth * S.clockX / 100, w, innerWidth) + 'px';
  c.style.top = fit(innerHeight * S.clockY / 100, h, innerHeight) + 'px';
}
async function applyLook() {
  const css = document.documentElement.style;
  const font = ['bold', 'deco', 'round', 'elegant'].includes(S.font) ? S.font : 'bold';
  css.setProperty('--font', font);
  css.setProperty('--clock', S.clockColor);
  css.setProperty('--midnight', S.midnightColor);
  css.setProperty('--flash', Math.max(0.4, Number(S.flashSeconds) || 1) + 's');   // faster can trigger seizures
  css.setProperty('--background', S.backgroundColor);
  css.setProperty('--scale', Number(S.clockSize) || 1);
  try { await document.fonts.load(`600 100px ${font}`, '0123456789'); } catch {}
  const pen = document.createElement('canvas').getContext('2d');
  pen.font = `600 100px ${font}`;
  const widest = Math.max(...[...'0123456789'].map(c => pen.measureText(c).width));
  css.setProperty('--cell', widest / 100 + 0.02 + 'em');
  // Sizes that let two digits fill the screen, and the nudge that centers them.
  const m = pen.measureText('0123456789');
  const up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent;
  css.setProperty('--giant-width', widest * 2 / 100);
  css.setProperty('--giant-height', (up + down) / 100);
  css.setProperty('--giant-nudge', (m.fontBoundingBoxDescent - m.fontBoundingBoxAscent + up - down) / 200 + 'em');
  place();
}
addEventListener('resize', place);

/* ================= PAUSE FOR THE LAST SECONDS ================= */
let held = false, backupWanted = false;
function holdVideo(hold) {
  if (hold === held) return;
  held = hold;
  if (held) {
    clearTimeout(patience); clearTimeout(skip);
    if (usingBackup) film.pause(); else player?.pauseVideo?.();
  } else if (usingBackup) playFilm().catch(() => {});
  else if (backupWanted) playBackup();                 // YouTube failed in the meantime
  else {
    giveUpAfter(15);
    if (player?.playVideo) { if (sound || !player.isMuted()) tryYouTubeSound(); else player.playVideo(); }
  }
}

/* ================= BACKUP VIDEO ================= */
const film = $('backup');
let filmSource = S.backupVideo, usingBackup = false, sound = false;

// Download all of it now, so it still plays if the internet drops later.
async function downloadBackup() {
  try {
    const r = await fetch(S.backupVideo);
    if (!r.ok) return;
    filmSource = URL.createObjectURL(await r.blob());
    if (!usingBackup) return;
    const at = film.currentTime;                       // already playing: carry on from the downloaded copy
    film.src = filmSource; film.currentTime = at;
    await playFilm();
  } catch {}
}
async function playFilm() {
  film.muted = !sound;
  if (held) return;
  try { await film.play(); }
  catch { if (held) return; film.muted = true; await film.play(); }      // sound refused: play without it
}
async function playBackup() {
  if (held) backupWanted = true;
  if (usingBackup || held) return;
  usingBackup = true;
  clearTimeout(patience); clearTimeout(skip);
  film.src = filmSource;
  film.hidden = false;
  try {
    await playFilm();
    player?.pauseVideo?.();
  } catch {                                            // no backup either: keep trying YouTube
    usingBackup = false;
    film.hidden = true;
    patience = setTimeout(startYouTube, 15000);
  }
}

/* ================= YOUTUBE ================= */
// The link can be a playlist, or one or more single videos.
const list = S.playlist.match(/[?&]list=([\w-]+)/)?.[1];
const ids = [...S.playlist.matchAll(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/live\/|\/embed\/)([\w-]{11})/g)].map(m => m[1]);
const single = !list && ids.length === 1;
let player, patience, skip, failures = 0, tryingSound = false;

// iPhones and iPads only obey taps on the YouTube player itself, so nothing may cover it there.
const touch = matchMedia('(pointer: coarse)').matches;
$('shield').hidden = touch;

// Switch to the backup if YouTube is not playing after this many seconds.
function giveUpAfter(seconds) {
  clearTimeout(patience);
  patience = setTimeout(playBackup, seconds * 1000);
}
function startYouTube() {
  if (!list && !ids.length) return playBackup();
  failures = 0;
  giveUpAfter(15);
  if (player?.playVideo) return playYouTube();
  if (window.YT?.Player) return makePlayer();
  window.onYouTubeIframeAPIReady = makePlayer;
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => { s.remove(); playBackup(); };
  document.head.append(s);
}
function playYouTube() {
  if (usingBackup || held) return;
  if (sound && !touch) player.unMute(); else player.mute();
  player.playVideo();
}
function tryYouTubeSound() {
  if (tryingSound || held) return;
  tryingSound = true;
  player.unMute(); player.playVideo();
  setTimeout(() => {                                   // sound refused: play without it
    tryingSound = false;
    if (usingBackup || held || [YT.PlayerState.PLAYING, YT.PlayerState.BUFFERING].includes(player.getPlayerState())) return;
    player.mute(); player.playVideo();
  }, 2000);
}
function makePlayer() {
  if (player) return;
  player = new YT.Player('player', {
    width: '100%', height: '100%',
    // Naming the video here, not after loading, lets it start by itself on iPhones.
    ...(list ? {} : { videoId: ids[0] }),
    playerVars: { ...(list ? { listType: 'playlist', list } : { playlist: single ? ids[0] : ids.slice(1).join(',') }), loop: 1,
      autoplay: 1, mute: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0, iv_load_policy: 3, origin: location.origin },
    events: {
      onReady: playYouTube,
      onStateChange: e => {
        const { PLAYING, PAUSED, BUFFERING, ENDED } = YT.PlayerState;
        if (e.data === PLAYING) backupWanted = false;
        if (usingBackup || held) { if (e.data === PLAYING) player.pauseVideo(); return; }
        if (e.data === PLAYING) { failures = 0; clearTimeout(patience); return; }
        giveUpAfter(e.data === BUFFERING ? 20 : 60);   // 60 leaves room for an advert
        if (e.data === ENDED && single) player.playVideo();   // start it again
        if (e.data === PAUSED && !tryingSound && document.visibilityState === 'visible') {
          if (touch) tryYouTubeSound();                // a tap on the player pauses it: carry on, with sound
          else setTimeout(() => { if (!usingBackup && !held) player.playVideo(); }, 1000);
        }
      },
      onError: e => {
        if (usingBackup) return;
        // Some owners do not allow their videos on other sites: skip those, but not forever.
        if (e.data === 153 || single || ++failures >= 6) return playBackup();
        giveUpAfter(20);
        clearTimeout(skip);
        skip = setTimeout(() => { if (!usingBackup && !held) player.nextVideo(); }, 800);
      }
    }
  });
}

/* ================= SOUND, FULL SCREEN, STAYING AWAKE ================= */
// Browsers only allow sound and full screen after a click, a tap or a key press.
// Until then the video plays silently.
function wakeUp() {
  sound = true;
  document.documentElement.requestFullscreen?.()?.catch?.(() => {});
  keepAwake();
  if (usingBackup) return playFilm().catch(() => {});
  if (player?.unMute) tryYouTubeSound();
}
// Attached to the layers themselves: iPhones can ignore taps handled further up the page.
film.addEventListener('click', wakeUp);
$('shield').addEventListener('click', wakeUp);
addEventListener('keydown', wakeUp);

async function keepAwake() { try { await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  keepAwake();
  if (held) return;
  if (usingBackup) film.play().catch(() => {}); else player?.playVideo?.();
});

/* ================= GO ================= */
$('alert').textContent = S.alertText;
applyLook();
tick();
setInterval(tick, 50);
keepAwake();
downloadBackup();
startYouTube();
}
