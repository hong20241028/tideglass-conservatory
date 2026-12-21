// main.js — The Tideglass Conservatory, a complete point-and-click escape
// room in one lamplit glasshouse frame. Three locks stand between you and
// the dawn: a keypad safe whose code blooms on the shelf in plain sight,
// twin pressure dials (EBB / FLOW) with a drain lever, and the tide door
// itself, which wants a brass key, a fitted crank and five honest turns —
// all before the rising water takes the room. Inventory, a keeper's
// notebook that records every clue, stall-aware hints, synthesized sound,
// mouse + keyboard, start / win / lose screens and instant restart.
// Static files only: no network, no library, plays offline.

import { drawRoom, drawTrowel, drawCrank, drawKey, rr, text, W, H, BLOOMS } from './art.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SELFTEST = params.has('selftest');

const CODE = BLOOMS.join('');           // 0742 — count the blooms
const DIAL_TARGET = [3, 7];             // EBB 3 · FLOW 7, from the safe note
const TIME_LIMIT = 12 * 60;             // seconds before the tide takes the room
const CRANK_TURNS = 5;

const ITEMS = {
  trowel: { name: 'Garden trowel', blurb: 'A sturdy trowel. Something in the big planter is glinting…' },
  key: { name: 'Brass key', blurb: 'Heavy brass, teeth like a little skyline. It fits the tide door.' },
  crank: { name: 'Crank handle', blurb: 'The tide door wheel has an empty socket in its hub.' },
};

function freshState() {
  return {
    screen: 'title',           // title | play | win | lose
    panel: null,               // chart | keypad | dials | notebook | help
    inv: [], selected: null,
    keypad: '', safeOpen: false,
    dials: [0, 0], drained: false, drainAnim: 0, leverAnim: 0,
    dug: false, keyTurned: false, crankFitted: false,
    turns: 0, wheelRot: 0, wheelTarget: 0, doorOpenAnim: 0,
    timeLeft: TIME_LIMIT, water: 0, clicks: 0, hints: 0,
    clues: [], msg: '', msgUntil: 0, lastProgress: 0, elapsed: 0,
    seenChart: false, seenShelf: false, shake: 0,
  };
}
let S = freshState();
let hover = null, mouse = { x: 0, y: 0 };
let view = { scale: 1, ox: 0, oy: 0 };
let startStamp = performance.now();

function say(msg, seconds = 4.2) {
  S.msg = msg; S.msgUntil = S.elapsed + seconds;
  statusEl.textContent = msg;
}
function clue(c) { if (!S.clues.includes(c)) { S.clues.push(c); sfx.page(); } }
function progress() { S.lastProgress = S.elapsed; }
function give(item) {
  if (!S.inv.includes(item)) S.inv.push(item);
  S.selected = item; sfx.pickup(); progress();
}

// ---- hotspots (logical 1280x720) -------------------------------------------
const HOTSPOTS = [
  { id: 'chart', label: 'Keeper’s tide chart', x: 138, y: 236, w: 200, h: 164 },
  { id: 'desk', label: 'Keeper’s desk & logbook', x: 108, y: 452, w: 330, h: 142 },
  { id: 'safe', label: 'Keeper’s safe — keypad lock', x: 456, y: 424, w: 140, h: 176 },
  { id: 'shelf', label: 'The bloom shelf', x: 592, y: 150, w: 308, h: 150 },
  { id: 'cat', label: 'Miso the cat (asleep)', x: 596, y: 340, w: 150, h: 66 },
  { id: 'telescope', label: 'Brass telescope', x: 612, y: 372, w: 190, h: 232 },
  { id: 'gauges', label: 'Pressure dials — EBB & FLOW', x: 724, y: 282, w: 176, h: 104 },
  { id: 'lever', label: 'Drain lever', x: 776, y: 388, w: 72, h: 104 },
  { id: 'door', label: 'The tide door', x: 918, y: 150, w: 220, h: 452 },
  { id: 'planter', label: 'The big planter', x: 1096, y: 420, w: 176, h: 180 },
];
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

// ---- puzzle actions ---------------------------------------------------------
function act(id) {
  S.clicks++;
  if (id === 'chart') {
    S.panel = 'chart'; S.seenChart = true; sfx.page();
    clue('Chart: “the safe remembers what blooms.”');
    progress();
  } else if (id === 'desk') {
    if (!S.inv.includes('trowel')) {
      give('trowel');
      say('Taken: garden trowel. The logbook’s last line reads — “Miso buried the spare key again. Of course she did.”');
      clue('Logbook: Miso buried the spare key. Look for disturbed soil.');
    } else {
      say('Logbook: “Tide door seals itself at high water. Drain first, key second, crank last. — E.”');
      clue('Logbook: drain first, key second, crank last.');
      sfx.page();
    }
  } else if (id === 'safe') {
    if (!S.safeOpen) { S.panel = 'keypad'; sfx.click(); }
    else if (!S.inv.includes('crank')) {
      give('crank');
      say('Taken: crank handle. The note inside reads “Drain marks — EBB 3 · FLOW 7.”');
      clue('Safe note: drain marks EBB 3 · FLOW 7.');
    } else say('The safe stands open: a note, and the smell of machine oil.');
  } else if (id === 'shelf') {
    S.seenShelf = true; sfx.click(); progress();
    say('Four pots on the bloom shelf. Count the pink blooms, left to right… they look deliberate.');
    clue('Bloom shelf: four pots, blooms in a row. Count them left to right.');
  } else if (id === 'cat') {
    say('Miso opens one eye, judges you, and goes back to sleep. A smear of soil on one paw.');
    sfx.click();
  } else if (id === 'telescope') {
    say('Through the telescope: the lighthouse, the black water, and dawn not far off. The door is the only way out.');
    clue('Telescope: dawn is close. Escape before the room floods.');
    sfx.click();
  } else if (id === 'gauges') {
    S.panel = 'dials'; sfx.click();
  } else if (id === 'lever') {
    pullLever();
  } else if (id === 'planter') {
    if (S.dug) { say('Freshly dug soil. Miso will be furious. Worth it.'); return; }
    if (S.inv.includes('trowel')) {
      S.dug = true; sfx.dig(); progress();
      setTimeout(() => {
        give('key');
        say('The trowel strikes brass — the spare key, buried exactly where the glint promised.');
      }, 350);
      say('You dig where something glinted…');
    } else {
      say('Something brass glints in the soil, just out of fingertip reach. You need a tool.');
      clue('Big planter: something brass is buried in the soil.');
      sfx.click();
    }
  } else if (id === 'door') {
    doorAct();
  }
}

function pullLever() {
  if (S.drained) { say('The drain gurgles on, keeping the room dry.'); return; }
  S.leverAnim = 1;
  setTimeout(() => { if (!S.drained) S.leverAnim = 0; }, 450);
  if (S.dials[0] === DIAL_TARGET[0] && S.dials[1] === DIAL_TARGET[1]) {
    S.drained = true; sfx.leverClunk(); setTimeout(() => sfx.drain(), 200);
    say('The lever throws with a deep clunk — water roars away under the floor. The pressure lamp turns green.');
    clue('Drained: pressure equal. The tide door can open now.');
    progress();
  } else {
    sfx.leverClunk(); S.shake = 6;
    say('Clunk. The lever refuses — the dials are not at their drain marks. (EBB and FLOW, keeper’s note.)');
  }
}

function doorAct() {
  if (!S.drained) {
    say('The tide door will not budge: sea pressure pins it shut. Drain the room first — the dials and lever, left of the door.');
    sfx.leverClunk(); S.shake = 4; return;
  }
  if (!S.keyTurned) {
    if (S.inv.includes('key')) {
      S.keyTurned = true; sfx.keyTurn(); progress();
      say('The brass key turns with a satisfying double-click. One lock down.');
    } else {
      say('Pressure is equal, but the door is locked. A brass keyhole waits at the right of the wheel.');
      sfx.click();
    }
    return;
  }
  if (!S.crankFitted) {
    if (S.inv.includes('crank')) {
      S.crankFitted = true; sfx.keyTurn(); progress();
      say(`Crank fitted into the wheel hub. Now turn it — ${CRANK_TURNS} full turns against the tide. Click the door!`);
    } else {
      say('Unlocked, but the wheel hub is an empty socket. It wants a crank handle — somewhere a keeper would lock one away.');
      sfx.click();
    }
    return;
  }
  S.turns++;
  S.wheelTarget -= (Math.PI * 2) / CRANK_TURNS;
  sfx.crank(S.turns); progress();
  if (S.turns >= CRANK_TURNS) {
    say('The last turn breaks the seal — dawn air rushes in!');
    sfx.doorOpen();
    setTimeout(() => { S.screen = 'win'; }, 1500);
  } else {
    say(`The wheel groans round… ${S.turns} of ${CRANK_TURNS} turns. The seal is loosening.`);
  }
}

function keypadPress(k) {
  if (k === 'C') { S.keypad = ''; sfx.click(); return; }
  if (k === '⌫') { S.keypad = S.keypad.slice(0, -1); sfx.click(); return; }
  if (S.keypad.length >= 4) return;
  S.keypad += k; sfx.keyBeep(Number(k) || 0);
  if (S.keypad.length === 4) {
    if (S.keypad === CODE) {
      S.safeOpen = true; S.panel = null; sfx.safeOpen(); progress();
      say('0742 — the blooms never lied. The safe swings open: a crank handle and a keeper’s note.');
      clue('Safe opened with the bloom count. Inside: crank + drain marks.');
    } else {
      sfx.keyBad(); S.shake = 7;
      say('A flat buzz. Wrong code. (What blooms on the shelf, left to right?)');
      setTimeout(() => { S.keypad = ''; }, 500);
    }
  }
}

const HINTS = () => {
  if (!S.seenChart) return 'Start with the keeper’s tide chart, pinned above the desk on the left.';
  if (!S.safeOpen) return '“The safe remembers what blooms.” Count the pink blooms in the four pots on the shelf, left to right — that is the 4-digit code.';
  if (!S.inv.includes('crank')) return 'The safe is open — take the crank handle and read the note.';
  if (!S.inv.includes('trowel')) return 'Check the desk: the logbook, and a garden trowel beside it.';
  if (!S.inv.includes('key')) return 'Something brass glints in the big planter on the right. Dig there with the trowel.';
  if (!S.drained) return 'Set the pressure dials by the door to the safe note’s marks — EBB 3, FLOW 7 — then pull the drain lever.';
  if (!S.keyTurned) return 'Pressure is equal. Use the brass key on the tide door.';
  if (!S.crankFitted) return 'Fit the crank handle into the wheel hub, then click the door to turn it.';
  return `Keep cranking: ${CRANK_TURNS - S.turns} turn(s) to go.`;
};
function hint() {
  S.hints++; sfx.hint(); progress();
  say('Hint: ' + HINTS(), 6.5);
}

// ---- HUD --------------------------------------------------------------------
const BTNS = [
  { id: 'notebook', label: '📓 Notebook', x: 24, y: 20, w: 138, h: 38 },
  { id: 'hint', label: '💡 Hint', x: 172, y: 20, w: 96, h: 38 },
  { id: 'help', label: '? How to play', x: 278, y: 20, w: 132, h: 38 },
  { id: 'mute', label: '🔊 Sound', x: 1118, y: 20, w: 138, h: 38 },
];
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function drawHUD(t) {
  // top bar: tide timer
  ctx.fillStyle = 'rgba(6,24,30,0.72)'; rr(ctx, 470, 16, 340, 46, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,215,0.35)'; ctx.lineWidth = 1.5; rr(ctx, 470, 16, 340, 46, 12); ctx.stroke();
  const urgent = S.timeLeft < 120 && !S.drained;
  text(ctx, S.drained ? '🌊 PRESSURE EQUAL — ROOM DRAINED' : `🌊 HIGH TIDE IN ${fmtTime(S.timeLeft)}`,
    640, 39, 19, urgent ? '#ff9a8a' : '#cfeee8', 'center', 700, 'ui-monospace, monospace');
  // buttons
  for (const b of BTNS) {
    const stalled = b.id === 'hint' && S.elapsed - S.lastProgress > 45 && S.screen === 'play';
    ctx.fillStyle = hover === b.id ? 'rgba(38,84,94,0.92)' : 'rgba(10,36,44,0.82)';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = stalled ? `rgba(255,205,120,${0.6 + Math.sin(t * 5) * 0.4})` : 'rgba(160,220,215,0.4)';
    ctx.lineWidth = stalled ? 2.6 : 1.5;
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
    text(ctx, b.id === 'mute' ? (isMuted() ? '🔇 Muted' : '🔊 Sound') : b.label,
      b.x + b.w / 2, b.y + b.h / 2 + 1, 16, '#e8f2ee', 'center', 600, 'system-ui, sans-serif');
  }
  // locks progress, top-right under sound
  const locks = [
    ['Safe', S.safeOpen], ['Drain', S.drained],
    ['Key', S.keyTurned], ['Crank', S.turns >= CRANK_TURNS],
  ];
  locks.forEach(([name, done], i) => {
    const x = 24 + i * 66, y = 68;
    ctx.fillStyle = done ? 'rgba(46,125,79,0.9)' : 'rgba(10,36,44,0.8)';
    rr(ctx, x, y, 60, 30, 8); ctx.fill();
    text(ctx, `${done ? '✓' : '🔒'} ${name}`, x + 30, y + 16, 13.5, done ? '#dff5e4' : '#b9d4d0', 'center', 700, 'system-ui, sans-serif');
  });
  // inventory bar
  const slots = 5, sw = 92, gap = 10;
  const totalW = slots * sw + (slots - 1) * gap;
  const ix = (W - totalW) / 2, iy = H - 104;
  ctx.fillStyle = 'rgba(6,24,30,0.78)'; rr(ctx, ix - 16, iy - 14, totalW + 32, 104, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,215,0.35)'; rr(ctx, ix - 16, iy - 14, totalW + 32, 104, 16); ctx.stroke();
  text(ctx, 'INVENTORY', ix, iy - 2, 11, 'rgba(190,225,220,0.8)', 'left', 700, 'system-ui, sans-serif');
  for (let i = 0; i < slots; i++) {
    const x = ix + i * (sw + gap), y = iy + 10;
    const item = S.inv[i];
    ctx.fillStyle = item && S.selected === item ? 'rgba(201,162,75,0.28)' : 'rgba(255,255,255,0.05)';
    rr(ctx, x, y, sw, 64, 10); ctx.fill();
    ctx.strokeStyle = item && S.selected === item ? '#c9a24b' : 'rgba(160,220,215,0.3)';
    ctx.lineWidth = item && S.selected === item ? 2.4 : 1.4;
    rr(ctx, x, y, sw, 64, 10); ctx.stroke();
    if (item) {
      if (item === 'trowel') drawTrowel(ctx, x + sw / 2 - 4, y + 26, 1.15);
      if (item === 'key') drawKey(ctx, x + sw / 2, y + 26, 1.15, -0.15);
      if (item === 'crank') drawCrank(ctx, x + sw / 2 - 12, y + 34, 1.05, 0.4);
      text(ctx, ITEMS[item].name, x + sw / 2, y + 54, 12.5, '#e8f2ee', 'center', 600, 'system-ui, sans-serif');
    }
  }
  // message toast
  if (S.msg && S.elapsed < S.msgUntil) {
    ctx.font = '600 17px Georgia, serif';
    const lines = wrap(S.msg, 900);
    const bh = lines.length * 24 + 22;
    ctx.fillStyle = 'rgba(8,28,34,0.9)';
    rr(ctx, (W - 940) / 2, iy - 14 - bh - 12, 940, bh, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,130,0.55)'; ctx.lineWidth = 1.6;
    rr(ctx, (W - 940) / 2, iy - 14 - bh - 12, 940, bh, 14); ctx.stroke();
    lines.forEach((ln, i) => text(ctx, ln, W / 2, iy - 14 - bh + 22 + i * 24, 17, '#f2ead2', 'center', 600));
  }
  // hover label
  const hs = HOTSPOTS.find((h) => h.id === hover);
  if (hs && S.screen === 'play' && !S.panel) {
    ctx.strokeStyle = 'rgba(255,217,138,0.85)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 6]); rr(ctx, hs.x, hs.y, hs.w, hs.h, 14); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '700 16px system-ui, sans-serif';
    const tw = ctx.measureText(hs.label).width + 28;
    const lx = Math.min(Math.max(mouse.x - tw / 2, 12), W - tw - 12);
    const ly = Math.max(hs.y - 44, 70);
    ctx.fillStyle = 'rgba(8,28,34,0.92)'; rr(ctx, lx, ly, tw, 34, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.6)'; rr(ctx, lx, ly, tw, 34, 9); ctx.stroke();
    text(ctx, hs.label, lx + tw / 2, ly + 18, 16, '#ffe3ae', 'center', 700, 'system-ui, sans-serif');
  }
}
function wrap(s, maxW) {
  const words = s.split(' '); const lines = []; let cur = '';
  for (const w of words) {
    if (ctx.measureText(cur + ' ' + w).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- panels -----------------------------------------------------------------
function panelBox(w, h) {
  ctx.fillStyle = 'rgba(3,14,18,0.62)'; ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2, y = (H - h) / 2;
  ctx.fillStyle = '#102e36'; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 2.4; rr(ctx, x, y, w, h, 18); ctx.stroke();
  return { x, y, w, h };
}
const closeBtn = (b) => ({ id: 'close', x: b.x + b.w - 52, y: b.y + 14, w: 38, h: 38 });
function drawClose(b) {
  const c = closeBtn(b);
  ctx.fillStyle = hover === 'close' ? '#7a3b2e' : 'rgba(255,255,255,0.1)';
  rr(ctx, c.x, c.y, c.w, c.h, 10); ctx.fill();
  text(ctx, '✕', c.x + 19, c.y + 20, 18, '#f2ead2', 'center', 700, 'system-ui, sans-serif');
  return c;
}
let panelHits = [];

function drawPanel(t) {
  panelHits = [];
  if (S.panel === 'chart') {
    const b = panelBox(560, 470);
    text(ctx, 'KEEPER’S TIDE CHART', W / 2, b.y + 44, 26, '#ffe3ae', 'center', 700);
    ctx.fillStyle = '#e9dcbc'; rr(ctx, b.x + 50, b.y + 76, 460, 250, 8); ctx.fill();
    ctx.strokeStyle = '#7a9aa8'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= 420; x += 8) {
      const y = b.y + 196 + Math.sin(x * 0.022) * 62;
      x === 0 ? ctx.moveTo(b.x + 70 + x, y) : ctx.lineTo(b.x + 70 + x, y);
    }
    ctx.stroke();
    text(ctx, 'HIGH TIDE 19:42', b.x + 150, b.y + 116, 18, '#33566b', 'center', 700, 'ui-monospace, monospace');
    text(ctx, 'LOW TIDE 01:17', b.x + 410, b.y + 292, 18, '#33566b', 'center', 700, 'ui-monospace, monospace');
    text(ctx, '“the safe remembers what blooms”', W / 2, b.y + 368, 24, '#ffe3ae', 'center', 600);
    text(ctx, '— E., keeper. (The chart is pinned above the desk; the blooms are on the shelf.)',
      W / 2, b.y + 404, 15.5, '#b9d4d0', 'center', 500, 'system-ui, sans-serif');
    panelHits.push(drawClose(b));
  } else if (S.panel === 'keypad') {
    const b = panelBox(400, 560);
    text(ctx, 'KEEPER’S SAFE', W / 2, b.y + 42, 26, '#ffe3ae', 'center', 700);
    text(ctx, 'Four digits. “The safe remembers what blooms.”', W / 2, b.y + 76, 15.5, '#b9d4d0', 'center', 500, 'system-ui, sans-serif');
    ctx.fillStyle = '#08181d'; rr(ctx, b.x + 70, b.y + 98, 260, 62, 10); ctx.fill();
    ctx.strokeStyle = '#3f6b74'; ctx.lineWidth = 2; rr(ctx, b.x + 70, b.y + 98, 260, 62, 10); ctx.stroke();
    text(ctx, (S.keypad + '––––').slice(0, 4).split('').join(' '),
      W / 2, b.y + 130, 36, '#7fe8d8', 'center', 700, 'ui-monospace, monospace');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
    keys.forEach((k, i) => {
      const x = b.x + 70 + (i % 3) * 92, y = b.y + 182 + Math.floor(i / 3) * 80;
      const id = 'key:' + k;
      ctx.fillStyle = hover === id ? '#3f6b74' : '#22404a';
      rr(ctx, x, y, 76, 64, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(160,220,215,0.45)'; ctx.lineWidth = 1.6; rr(ctx, x, y, 76, 64, 12); ctx.stroke();
      text(ctx, k, x + 38, y + 34, 28, k === 'C' ? '#ff9a8a' : '#f2ead2', 'center', 700, 'ui-monospace, monospace');
      panelHits.push({ id, x, y, w: 76, h: 64 });
    });
    text(ctx, 'Keyboard digits work too · Esc to step back', W / 2, b.y + 530, 14, '#8fb5b0', 'center', 500, 'system-ui, sans-serif');
    panelHits.push(drawClose(b));
  } else if (S.panel === 'dials') {
    const b = panelBox(620, 480);
    text(ctx, 'PRESSURE DIALS', W / 2, b.y + 44, 26, '#ffe3ae', 'center', 700);
    text(ctx, S.clues.some((c) => c.includes('EBB 3'))
      ? 'Keeper’s note: drain marks — EBB 3 · FLOW 7. Then pull the lever.'
      : 'Two brass dials, 0–9. Their drain marks are written down somewhere safe…',
      W / 2, b.y + 80, 16, '#b9d4d0', 'center', 500, 'system-ui, sans-serif');
    ['EBB', 'FLOW'].forEach((label, i) => {
      const cx = b.x + 170 + i * 280, cy = b.y + 226;
      ctx.fillStyle = '#c9a24b'; ctx.beginPath(); ctx.arc(cx, cy, 104, 0, 7); ctx.fill();
      ctx.fillStyle = '#f2ead2'; ctx.beginPath(); ctx.arc(cx, cy, 92, 0, 7); ctx.fill();
      for (let n = 0; n <= 9; n++) {
        const a = Math.PI * 0.75 + (n / 9) * Math.PI * 1.5;
        const tx = cx + Math.cos(a) * 72, ty = cy + Math.sin(a) * 72;
        text(ctx, String(n), tx, ty, 19, n === S.dials[i] ? '#b03a2e' : '#5a4622', 'center', 700, 'ui-monospace, monospace');
      }
      const a = Math.PI * 0.75 + (S.dials[i] / 9) * Math.PI * 1.5;
      ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62); ctx.stroke();
      ctx.fillStyle = '#5a4622'; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 7); ctx.fill();
      text(ctx, label, cx, cy + 44, 20, '#5a4622', 'center', 700);
      [['−', -1], ['+', 1]].forEach(([sym, d], j) => {
        const x = cx - 86 + j * 104, y = b.y + 356, id = `dial:${i}:${d}`;
        ctx.fillStyle = hover === id ? '#3f6b74' : '#22404a';
        rr(ctx, x, y, 68, 56, 12); ctx.fill();
        ctx.strokeStyle = 'rgba(160,220,215,0.45)'; rr(ctx, x, y, 68, 56, 12); ctx.stroke();
        text(ctx, sym, x + 34, y + 30, 30, '#f2ead2', 'center', 700, 'system-ui, sans-serif');
        panelHits.push({ id, x, y, w: 68, h: 56 });
      });
    });
    panelHits.push(drawClose(b));
  } else if (S.panel === 'notebook') {
    const b = panelBox(620, 500);
    text(ctx, '📓 KEEPER’S NOTEBOOK', W / 2, b.y + 46, 26, '#ffe3ae', 'center', 700);
    text(ctx, 'Every clue you find is written here.', W / 2, b.y + 82, 15.5, '#b9d4d0', 'center', 500, 'system-ui, sans-serif');
    if (!S.clues.length) {
      text(ctx, 'Blank so far. Examine the chart, the desk, the shelf…', W / 2, b.y + 170, 18, '#8fb5b0', 'center', 500);
    }
    S.clues.forEach((c, i) => {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      rr(ctx, b.x + 44, b.y + 112 + i * 52, 532, 42, 9); ctx.fill();
      text(ctx, '•  ' + c, b.x + 64, b.y + 134 + i * 52, 16.5, '#f2ead2', 'left', 500, 'system-ui, sans-serif');
    });
    panelHits.push(drawClose(b));
  } else if (S.panel === 'help') {
    const b = panelBox(660, 520);
    text(ctx, 'HOW TO ESCAPE', W / 2, b.y + 46, 26, '#ffe3ae', 'center', 700);
    const lines = [
      '🖱  Click anything that catches your eye — chart, desk, safe,',
      '     bloom shelf, dials, planter, the tide door itself.',
      '🔒  Three locks: the keypad safe, the pressure dials + drain',
      '     lever, and the tide door (key, then crank, then turn).',
      '🎒  Finds go to your inventory below. Click an item to inspect it.',
      '📓  Clues are kept in the Notebook (N). Stuck? Hint (H) —',
      '     it glows when the room has stalled. Hints cost score.',
      '⌨  Digits work on the keypad · Esc closes panels · M mutes ·',
      '     Enter starts · R restarts after an ending.',
      '🌊  Escape before high tide fills the room — 12 minutes.',
    ];
    lines.forEach((ln, i) => text(ctx, ln, b.x + 56, b.y + 112 + i * 38, 17.5, '#e8f2ee', 'left', 500, 'system-ui, sans-serif'));
    panelHits.push(drawClose(b));
  }
}

// ---- screens ----------------------------------------------------------------
function grade() {
  const score = Math.max(0, Math.round(S.timeLeft / 3) + 400 - S.hints * 60 - S.clicks * 2);
  const g = score >= 620 ? 'S — Keeper of the Tideglass' : score >= 520 ? 'A — Dawn Walker'
    : score >= 420 ? 'B — Salt & Cedar' : score >= 300 ? 'C — Damp but Out' : 'D — Miso Did Most of It';
  return { score, g };
}
function drawTitle(t) {
  ctx.fillStyle = 'rgba(4,18,24,0.55)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'THE', W / 2, 128, 30, '#a8ecdc', 'center', 600);
  text(ctx, 'TIDEGLASS', W / 2, 186, 88, '#ffe3ae', 'center', 700);
  text(ctx, 'CONSERVATORY', W / 2, 272, 88, '#ffe3ae', 'center', 700);
  text(ctx, 'an escape room in one lamplit glasshouse', W / 2, 326, 22, '#cfeee8', 'center', 500);
  const lines = [
    'High tide has sealed the glasshouse. The sea is coming up through the floorboards,',
    'the keeper is nowhere to be seen, and the cat is asleep on the evidence.',
    'Crack the safe, drain the room, and crank the tide door open before the water wins.',
  ];
  lines.forEach((ln, i) => text(ctx, ln, W / 2, 378 + i * 30, 18.5, '#e8f2ee', 'center', 500, 'system-ui, sans-serif'));
  const b = { id: 'start', x: W / 2 - 170, y: 496, w: 340, h: 68 };
  ctx.fillStyle = hover === 'start' ? '#c96f3b' : '#a85a2e';
  rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2.4; rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.stroke();
  text(ctx, '▶  BEGIN THE ESCAPE', W / 2, b.y + 36, 24, '#fff6e0', 'center', 700, 'system-ui, sans-serif');
  text(ctx, 'Mouse + keyboard · 12 minutes to high tide · hints if you stall · sound on 🔊',
    W / 2, 606, 16, '#b9d4d0', 'center', 500, 'system-ui, sans-serif');
  panelHits = [b];
}
function drawEnd(t) {
  const win = S.screen === 'win';
  ctx.fillStyle = win ? 'rgba(30,18,6,0.45)' : 'rgba(4,20,28,0.66)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, win ? '🌅 YOU ESCAPED AT DAWN' : '🌊 THE TIDE TOOK THE ROOM',
    W / 2, 190, 54, win ? '#ffe3ae' : '#a8dcec', 'center', 700);
  const lines = win
    ? ['The tide door swings wide. Salt air, gulls, first light on the water —',
       'and Miso, who was never worried, strolls out first.']
    : ['Water over the floorboards, over the desk, over the logbook…',
       'Miso has claimed the top shelf and your dignity. Try again, keeper.'];
  lines.forEach((ln, i) => text(ctx, ln, W / 2, 258 + i * 32, 20, '#e8f2ee', 'center', 500, 'system-ui, sans-serif'));
  if (win) {
    const { score, g } = grade();
    ctx.fillStyle = 'rgba(8,28,34,0.85)'; rr(ctx, W / 2 - 270, 336, 540, 158, 16); ctx.fill();
    ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 2; rr(ctx, W / 2 - 270, 336, 540, 158, 16); ctx.stroke();
    text(ctx, g, W / 2, 372, 26, '#ffd98a', 'center', 700);
    text(ctx, `Time to spare ${fmtTime(S.timeLeft)} · Hints ${S.hints} · Clicks ${S.clicks}`,
      W / 2, 416, 18, '#cfeee8', 'center', 500, 'system-ui, sans-serif');
    text(ctx, `Score ${score}`, W / 2, 454, 22, '#f2ead2', 'center', 700, 'ui-monospace, monospace');
  }
  const b = { id: 'restart', x: W / 2 - 170, y: 536, w: 340, h: 64 };
  ctx.fillStyle = hover === 'restart' ? '#c96f3b' : '#a85a2e';
  rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2.4; rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.stroke();
  text(ctx, win ? '↻  PLAY AGAIN' : '↻  TRY AGAIN', W / 2, b.y + 34, 23, '#fff6e0', 'center', 700, 'system-ui, sans-serif');
  panelHits = [b];
}

// ---- input ------------------------------------------------------------------
function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left - view.ox) / view.scale,
    y: (e.clientY - r.top - view.oy) / view.scale,
  };
}
function hitAt(p) {
  for (const h of panelHits) if (inRect(p, h)) return h.id;
  if (S.screen !== 'play') return null;
  if (S.panel) return null;
  for (const b of BTNS) if (inRect(p, b)) return b.id;
  // inventory slots
  const slots = 5, sw = 92, gap = 10, totalW = slots * sw + (slots - 1) * gap;
  const ix = (W - totalW) / 2, iy = H - 104;
  for (let i = 0; i < slots; i++) {
    if (S.inv[i] && inRect(p, { x: ix + i * (sw + gap), y: iy + 10, w: sw, h: 64 })) return 'item:' + S.inv[i];
  }
  for (const h of HOTSPOTS) if (inRect(p, h)) return h.id;
  return null;
}
canvas.addEventListener('pointermove', (e) => {
  mouse = toLogical(e);
  const h = hitAt(mouse);
  if (h !== hover) { hover = h; canvas.style.cursor = h ? 'pointer' : 'default'; }
});
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  mouse = toLogical(e);
  const id = hitAt(mouse);
  if (!id) { if (S.panel) { S.panel = null; sfx.click(); } return; }
  if (id === 'start' || id === 'restart') { startGame(); return; }
  if (id === 'close') { S.panel = null; sfx.click(); return; }
  if (id.startsWith('key:')) { keypadPress(id.slice(4)); return; }
  if (id.startsWith('dial:')) {
    const [, i, d] = id.split(':');
    S.dials[Number(i)] = (S.dials[Number(i)] + Number(d) + 10) % 10;
    sfx.dialClick(); progress(); return;
  }
  if (id === 'notebook') { S.panel = 'notebook'; sfx.page(); return; }
  if (id === 'help') { S.panel = 'help'; sfx.click(); return; }
  if (id === 'hint') { hint(); return; }
  if (id === 'mute') { toggleMute(); sfx.click(); return; }
  if (id.startsWith('item:')) {
    const item = id.slice(5);
    S.selected = item; sfx.click();
    say(`${ITEMS[item].name} — ${ITEMS[item].blurb}`);
    return;
  }
  if (S.screen === 'play' && !S.panel) act(id);
});
window.addEventListener('keydown', (e) => {
  ensureAudio();
  const k = e.key;
  if (S.screen === 'title' && (k === 'Enter' || k === ' ')) { startGame(); return; }
  if ((S.screen === 'win' || S.screen === 'lose') && (k === 'r' || k === 'R' || k === 'Enter')) { startGame(); return; }
  if (k === 'm' || k === 'M') { toggleMute(); return; }
  if (S.screen !== 'play') return;
  if (k === 'Escape') { S.panel = null; return; }
  if (S.panel === 'keypad') {
    if (/^[0-9]$/.test(k)) keypadPress(k);
    else if (k === 'Backspace') keypadPress('⌫');
    else if (k === 'c' || k === 'C') keypadPress('C');
    return;
  }
  if (k === 'n' || k === 'N') S.panel = S.panel === 'notebook' ? null : 'notebook';
  else if (k === 'h' || k === 'H') hint();
  else if (k === '?' ) S.panel = 'help';
});
function startGame() {
  S = freshState();
  S.screen = 'play';
  startStamp = performance.now();
  say('The tide door is sealed and the water is rising. Examine the room — start with the keeper’s chart, top left.', 6);
  sfx.click();
}

// ---- staged states for screenshots / self-test ------------------------------
function stage(name) {
  S = freshState();
  if (name === 'cover') { S.screen = 'title'; S.water = 0.25; }
  if (name === 'room') {
    S.screen = 'play'; S.seenChart = true; S.seenShelf = true;
    S.inv = ['trowel']; S.selected = 'trowel';
    S.timeLeft = 9 * 60 + 41; S.water = 0.2; S.elapsed = 140;
    S.clues = ['Chart: “the safe remembers what blooms.”'];
    say('Four pots on the bloom shelf. Count the pink blooms, left to right… they look deliberate.', 999);
  }
  if (name === 'keypad') {
    S.screen = 'play'; S.panel = 'keypad'; S.keypad = '074';
    S.inv = ['trowel']; S.timeLeft = 8 * 60 + 12; S.water = 0.32;
  }
  if (name === 'dials') {
    S.screen = 'play'; S.panel = 'dials'; S.dials = [3, 7]; S.safeOpen = true;
    S.inv = ['trowel', 'key', 'crank']; S.timeLeft = 6 * 60 + 5; S.water = 0.5;
    S.clues = ['Safe note: drain marks EBB 3 · FLOW 7.'];
  }
  if (name === 'win') {
    S.screen = 'win'; S.safeOpen = true; S.drained = true; S.drainAnim = 1;
    S.keyTurned = true; S.crankFitted = true; S.turns = CRANK_TURNS;
    S.wheelRot = S.wheelTarget = -Math.PI * 2; S.doorOpenAnim = 1;
    S.inv = ['trowel', 'key', 'crank']; S.timeLeft = 5 * 60 + 23;
    S.hints = 1; S.clicks = 34; S.water = 0;
  }
}
if (SHOT) stage(SHOT);

if (SELFTEST) {
  // Play the whole escape through the real action functions.
  const log = [];
  startGame();
  act('chart'); S.panel = null; log.push('chart');
  act('desk'); log.push('trowel:' + S.inv.includes('trowel'));
  act('shelf'); log.push('shelf');
  act('safe'); [...CODE].forEach(keypadPress);
  log.push('safeOpen:' + S.safeOpen);
  act('safe'); log.push('crank:' + S.inv.includes('crank'));
  act('planter');
  setTimeout(() => {
    log.push('key:' + S.inv.includes('key'));
    act('gauges'); S.panel = null;
    S.dials = [...DIAL_TARGET]; act('lever');
    log.push('drained:' + S.drained);
    act('door'); log.push('keyTurned:' + S.keyTurned);
    act('door'); log.push('crankFitted:' + S.crankFitted);
    for (let i = 0; i < CRANK_TURNS; i++) act('door');
    setTimeout(() => {
      log.push('screen:' + S.screen);
      window.__selftest = {
        ok: S.screen === 'win' && S.safeOpen && S.drained && S.keyTurned,
        log, clicks: S.clicks, code: CODE,
      };
    }, 1800);
  }, 600);
}

// ---- main loop ---------------------------------------------------------------
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2;
  view.oy = (canvas.height - H * view.scale) / 2;
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!SHOT) {
    if (S.screen === 'play') {
      S.elapsed += dt;
      if (!S.drained) {
        S.timeLeft -= dt;
        S.water = 1 - S.timeLeft / TIME_LIMIT;
        if (S.timeLeft <= 0) {
          S.screen = 'lose'; S.panel = null; sfx.lose(); sfx.thunder();
        }
      } else if (S.drainAnim < 1) S.drainAnim = Math.min(1, S.drainAnim + dt / 3);
    }
    if (S.turns >= CRANK_TURNS && S.doorOpenAnim < 1) {
      S.doorOpenAnim = Math.min(1, S.doorOpenAnim + dt / 1.6);
    }
  }
  S.wheelRot += (S.wheelTarget - S.wheelRot) * Math.min(1, dt * 5);
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 26);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07181c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const shx = S.shake ? (Math.random() - 0.5) * S.shake : 0;
  const shy = S.shake ? (Math.random() - 0.5) * S.shake : 0;
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox + shx * view.scale, view.oy + shy * view.scale);
  drawRoom(ctx, S, t);
  if (S.screen === 'play') drawHUD(t);
  if (S.screen === 'title') drawTitle(t);
  if (S.screen === 'win' || S.screen === 'lose') drawEnd(t);
  if (S.panel && S.screen === 'play') drawPanel(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
