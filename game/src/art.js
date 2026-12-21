// art.js — the whole conservatory is drawn in code on a 2D canvas:
// arched glass wall, rain over a dusk sea, lamplit desk, the bloom shelf
// whose flowers hide the safe code in plain sight, telescope, pressure
// gauges and the great tide door. Palette: deep teal against lamplight
// amber, so what matters catches the eye second.

export const W = 1280, H = 720;

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, s, x, y, size = 16, color = '#e8f2ee', align = 'left', weight = 600, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

const BLOOMS = [0, 7, 4, 2]; // the safe code, blooming in plain sight
export { BLOOMS };

function sky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, '#0b2e3d'); g.addColorStop(0.55, '#14505c');
  g.addColorStop(0.82, '#c96f3b'); g.addColorStop(1, '#e8a04c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 470);
  // moon + halo
  const mg = ctx.createRadialGradient(1172, 92, 8, 1172, 92, 130);
  mg.addColorStop(0, 'rgba(255,244,214,0.85)'); mg.addColorStop(0.25, 'rgba(255,230,180,0.28)');
  mg.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = mg; ctx.fillRect(1020, 0, 260, 240);
  ctx.fillStyle = '#fdf3d8';
  ctx.beginPath(); ctx.arc(1172, 92, 30, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(190,170,140,0.5)';
  [[1160, 82, 6], [1184, 104, 4], [1170, 70, 3]].forEach(([x, y, r]) => {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  });
  // stars fading near the top
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % W, y = (i * 97) % 240;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // distant headland + lighthouse beam
  ctx.fillStyle = '#0d3038';
  ctx.beginPath();
  ctx.moveTo(0, 452); ctx.quadraticCurveTo(180, 396, 360, 438);
  ctx.lineTo(430, 470); ctx.lineTo(0, 470); ctx.closePath(); ctx.fill();
  const beam = 0.5 + 0.5 * Math.sin(t * 0.45);
  ctx.fillStyle = `rgba(255,236,180,${0.10 + beam * 0.16})`;
  ctx.beginPath();
  ctx.moveTo(238, 404); ctx.lineTo(560, 372 + beam * 26); ctx.lineTo(560, 412 + beam * 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#123c44'; ctx.fillRect(230, 402, 15, 44);
  ctx.fillStyle = '#ffe9b0'; ctx.fillRect(232, 396, 11, 9);
  // sea
  const sg = ctx.createLinearGradient(0, 452, 0, 580);
  sg.addColorStop(0, '#1a5a63'); sg.addColorStop(1, '#0a2e38');
  ctx.fillStyle = sg; ctx.fillRect(0, 452, W, 130);
  ctx.strokeStyle = 'rgba(255,205,140,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 462 + i * 4.4;
    const x = 1010 + Math.sin(i * 7.3 + t * 1.4) * (14 + i * 2.2);
    ctx.globalAlpha = 0.5 - i * 0.014;
    ctx.beginPath(); ctx.moveTo(x - 16 - i, y); ctx.lineTo(x + 16 + i, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(190,235,230,0.28)';
  for (let i = 0; i < 34; i++) {
    const x = ((i * 211 + t * (14 + (i % 5) * 6)) % (W + 80)) - 40;
    const y = 466 + ((i * 53) % 104);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 22 + (i % 4) * 9, y); ctx.stroke();
  }
}

function glassWall(ctx, t) {
  // mullions: verticals + arch ribs
  ctx.strokeStyle = 'rgba(10,38,44,0.92)'; ctx.lineWidth = 9;
  for (let x = 84; x <= 1210; x += 140.5) {
    ctx.beginPath(); ctx.moveTo(x, 120); ctx.lineTo(x, 584); ctx.stroke();
  }
  ctx.lineWidth = 8;
  [196, 322, 448].forEach((y) => { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(1240, y); ctx.stroke(); });
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(40, 584); ctx.lineTo(40, 210);
  ctx.quadraticCurveTo(640, -120, 1240, 210); ctx.lineTo(1240, 584); ctx.stroke();
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,38,44,0.75)';
  for (let i = 0; i <= 8; i++) {
    const x = 84 + i * 140.5;
    ctx.beginPath(); ctx.moveTo(x, 150 - Math.sin((i / 8) * Math.PI) * 96);
    ctx.quadraticCurveTo(640, -60, 640, -60); ctx.stroke();
  }
  // glass sheen + rain streaks running down
  const sheen = ctx.createLinearGradient(0, 0, W, 560);
  sheen.addColorStop(0, 'rgba(190,240,235,0.10)');
  sheen.addColorStop(0.45, 'rgba(190,240,235,0.02)');
  sheen.addColorStop(1, 'rgba(255,190,120,0.07)');
  ctx.fillStyle = sheen; ctx.fillRect(40, 40, 1200, 544);
  ctx.strokeStyle = 'rgba(210,245,245,0.4)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 46; i++) {
    const x = 60 + ((i * 271) % 1160);
    const speed = 60 + (i % 5) * 34;
    const y = ((i * 389 + t * speed) % 560) + 30;
    ctx.globalAlpha = 0.16 + (i % 4) * 0.09;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 26 + (i % 3) * 12); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // side walls
  ctx.fillStyle = '#0c2b31'; ctx.fillRect(0, 0, 40, H); ctx.fillRect(1240, 0, 40, H);
  ctx.fillStyle = '#12363d'; ctx.fillRect(36, 0, 5, H); ctx.fillRect(1239, 0, 5, H);
}

function floor(ctx, S, t) {
  ctx.fillStyle = '#2a1d16'; ctx.fillRect(0, 584, W, H - 584);
  for (let i = 0; i < 9; i++) {
    const y = 584 + i * 16;
    ctx.fillStyle = i % 2 ? '#33241b' : '#2e2018';
    ctx.fillRect(0, y, W, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, y + 14, W, 2);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let x = 90; x < W; x += 170) {
    ctx.beginPath(); ctx.moveTo(x, 584); ctx.lineTo(x - 60, H); ctx.stroke();
  }
  // rising tide water over the boards
  const depth = S.drained ? Math.max(0, 26 - S.drainAnim * 26) : 8 + S.water * 54;
  if (depth > 1) {
    const wg = ctx.createLinearGradient(0, H - depth, 0, H);
    wg.addColorStop(0, 'rgba(64,180,190,0.42)'); wg.addColorStop(1, 'rgba(16,80,96,0.66)');
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 32) {
      ctx.lineTo(x, H - depth + Math.sin(x * 0.02 + t * 2.2) * 2.4);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(200,250,250,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = H - depth + Math.sin(x * 0.02 + t * 2.2) * 2.4;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function plant(ctx, x, y, s, hue, t, sway = 1) {
  ctx.strokeStyle = '#1d5c3a'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.34 + Math.sin(t * 0.9 + i + x) * 0.03 * sway;
    const len = (44 + (i % 3) * 16) * s;
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.6, ex, ey);
    ctx.stroke();
    ctx.fillStyle = hue;
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(a + 0.7);
    ctx.beginPath(); ctx.ellipse(0, 0, 13 * s, 5.5 * s, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
}

function pot(ctx, x, y, w, blooms, t, seed) {
  ctx.fillStyle = '#8a4a2e';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y);
  ctx.lineTo(x + w / 2 - 7, y + 34); ctx.lineTo(x - w / 2 + 7, y + 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a55a36'; ctx.fillRect(x - w / 2 - 3, y - 8, w + 6, 11);
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x - w / 2 + 2, y - 6, w - 4, 5);
  plant(ctx, x, y - 4, w / 62, '#2e7d4f', t);
  // blooms — count them: they are the clue
  for (let i = 0; i < blooms; i++) {
    const a = -Math.PI / 2 + (i - (blooms - 1) / 2) * 0.42;
    const len = 52 + ((i * 37 + seed) % 22);
    const bx = x + Math.cos(a) * len, by = y - 6 + Math.sin(a) * len;
    ctx.strokeStyle = '#2e7d4f'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x, y - 4);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y - 6 + Math.sin(a) * len * 0.6, bx, by);
    ctx.stroke();
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2 + seed;
      ctx.fillStyle = '#f2b8c6';
      ctx.beginPath();
      ctx.ellipse(bx + Math.cos(pa) * 6, by + Math.sin(pa) * 6, 6.5, 4.4, pa, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = '#f7c948';
    ctx.beginPath(); ctx.arc(bx, by, 4, 0, 7); ctx.fill();
  }
}

function shelfAndCat(ctx, S, t) {
  // bloom shelf, centre stage
  ctx.fillStyle = '#4a3220'; ctx.fillRect(596, 262, 300, 12);
  ctx.fillStyle = '#5d3f28'; ctx.fillRect(596, 262, 300, 4);
  ctx.fillStyle = '#33241a';
  ctx.fillRect(612, 274, 10, 24); ctx.fillRect(870, 274, 10, 24);
  const xs = [648, 722, 796, 862];
  xs.forEach((x, i) => pot(ctx, x, 254, 56, BLOOMS[i], t, i * 3 + 1));
  // small brass plaque under the shelf
  ctx.fillStyle = '#c9a24b'; rr(ctx, 700, 280, 92, 17, 3); ctx.fill();
  text(ctx, '· BLOOMS ·', 746, 289, 11, '#4a3410', 'center', 700, 'Georgia, serif');
  // cat asleep on the lower shelf
  ctx.fillStyle = '#4a3220'; ctx.fillRect(596, 392, 190, 10);
  const breathe = Math.sin(t * 1.6) * 1.6;
  ctx.fillStyle = '#26313a';
  ctx.beginPath(); ctx.ellipse(668, 380 + breathe * 0.3, 44, 17 + breathe * 0.4, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(706, 372 + breathe * 0.3, 15, 0, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(696, 362); ctx.lineTo(700, 348); ctx.lineTo(708, 360);
  ctx.moveTo(710, 360); ctx.lineTo(718, 348); ctx.lineTo(720, 363);
  ctx.fill();
  ctx.strokeStyle = '#26313a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(628, 386);
  ctx.quadraticCurveTo(600, 396, 606, 374 + Math.sin(t * 2.2) * 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,235,230,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(710, 374, 5, 0.2, 2.6); ctx.stroke();
  text(ctx, 'z', 728, 352 - (t * 9) % 16, 13, 'rgba(220,240,240,0.7)', 'center', 700);
  // books + jar on lower shelf
  ['#7a3b2e', '#2e5a6b', '#c9a24b', '#3f6b4f'].forEach((c, i) => {
    ctx.fillStyle = c; ctx.fillRect(736 + i * 13, 362, 11, 30);
  });
}

function deskAndChart(ctx, S, t) {
  // tide chart pinned above the desk
  ctx.save();
  ctx.translate(238, 318); ctx.rotate(-0.015);
  ctx.fillStyle = '#e9dcbc'; rr(ctx, -96, -78, 192, 156, 4); ctx.fill();
  ctx.fillStyle = '#d9c89e'; rr(ctx, -96, -78, 192, 20, 4); ctx.fill();
  text(ctx, 'KEEPER’S TIDE CHART', 0, -67, 12.5, '#5a4622', 'center', 700);
  ctx.strokeStyle = '#7a9aa8'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = -82; x <= 82; x += 6) {
    const y = 6 + Math.sin(x * 0.045) * 26;
    x === -82 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(122,154,168,0.4)'; ctx.lineWidth = 1;
  [-40, 0, 40].forEach((y) => { ctx.beginPath(); ctx.moveTo(-82, y); ctx.lineTo(82, y); ctx.stroke(); });
  text(ctx, 'HIGH 19:42', -46, -38, 12, '#33566b', 'center', 700, 'ui-monospace, monospace');
  text(ctx, 'LOW 01:17', 52, 66, 12, '#33566b', 'center', 700, 'ui-monospace, monospace');
  text(ctx, '“the safe remembers', 0, 30, 13.5, '#6b4a2a', 'center', 600);
  text(ctx, 'what blooms”', 0, 48, 13.5, '#6b4a2a', 'center', 600);
  ctx.fillStyle = '#b03a2e';
  ctx.beginPath(); ctx.arc(-88, -70, 5, 0, 7); ctx.arc(88, -70, 5, 0, 7); ctx.fill();
  ctx.restore();
  // desk
  ctx.fillStyle = '#4a3220'; ctx.fillRect(108, 486, 330, 16);
  ctx.fillStyle = '#5d3f28'; ctx.fillRect(108, 486, 330, 5);
  ctx.fillStyle = '#3a2818';
  ctx.fillRect(122, 502, 16, 92); ctx.fillRect(408, 502, 16, 92);
  ctx.fillStyle = '#43301e'; ctx.fillRect(150, 512, 120, 62);
  ctx.strokeStyle = '#2c1e12'; ctx.lineWidth = 2; ctx.strokeRect(158, 520, 104, 46);
  ctx.fillStyle = '#c9a24b'; ctx.beginPath(); ctx.arc(210, 543, 5, 0, 7); ctx.fill();
  // lamp with warm pool of light
  const lg = ctx.createRadialGradient(392, 430, 6, 392, 430, 190);
  lg.addColorStop(0, 'rgba(255,196,110,0.5)'); lg.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = lg; ctx.fillRect(190, 230, 410, 380);
  ctx.strokeStyle = '#8a6a30'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(392, 486); ctx.lineTo(392, 448); ctx.stroke();
  ctx.fillStyle = '#2e5a4f';
  ctx.beginPath(); ctx.moveTo(362, 448); ctx.lineTo(422, 448); ctx.lineTo(406, 414); ctx.lineTo(378, 414);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.ellipse(392, 448, 28, 6, 0, 0, 7); ctx.fill();
  // open logbook, mug, trowel (until taken)
  ctx.fillStyle = '#efe3c4';
  ctx.beginPath(); ctx.moveTo(196, 486); ctx.lineTo(196, 466); ctx.lineTo(246, 460);
  ctx.lineTo(246, 486); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(296, 486); ctx.lineTo(296, 466); ctx.lineTo(246, 460);
  ctx.lineTo(246, 486); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,40,0.55)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(206, 470 + i * 6); ctx.lineTo(238, 466 + i * 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(254, 466 + i * 6); ctx.lineTo(288, 470 + i * 6); ctx.stroke();
  }
  ctx.fillStyle = '#b03a2e'; rr(ctx, 318, 464, 22, 22, 3); ctx.fill();
  ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(344, 475, 7, -1.2, 1.2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(326, 458);
  ctx.quadraticCurveTo(322 + Math.sin(t * 3) * 3, 446, 328, 436); ctx.stroke();
  if (!S.inv.includes('trowel')) drawTrowel(ctx, 150, 476, 1);
}

export function drawTrowel(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5); ctx.scale(s, s);
  ctx.fillStyle = '#b8c4c9';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, -7); ctx.lineTo(38, 0); ctx.lineTo(30, 7);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a8a90'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-12, 0); ctx.stroke();
  ctx.fillStyle = '#8a5a34'; rr(ctx, -30, -5, 19, 10, 5); ctx.fill();
  ctx.restore();
}

function safe(ctx, S, t) {
  const x = 462, y = 436, w = 128, h = 158;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + 8, w / 2 + 8, 10, 0, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#2c4a52'); g.addColorStop(1, '#17323a');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#0d2229'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 10); ctx.stroke();
  if (S.safeOpen) {
    ctx.fillStyle = '#08181d'; rr(ctx, x + 12, y + 12, w - 24, h - 24, 7); ctx.fill();
    if (!S.inv.includes('crank')) drawCrank(ctx, x + w / 2, y + 78, 1.1, 0.6);
    ctx.fillStyle = '#e9dcbc'; rr(ctx, x + 26, y + 112, w - 52, 30, 3); ctx.fill();
    text(ctx, 'EBB 3 · FLOW 7', x + w / 2, y + 127, 12, '#5a4622', 'center', 700, 'ui-monospace, monospace');
    // swung-open door
    ctx.save(); ctx.translate(x + 6, y); ctx.transform(0.32, 0.06, 0, 1, 0, 0);
    ctx.fillStyle = '#22404a'; rr(ctx, -118, 6, 118, h - 12, 9); ctx.fill();
    ctx.strokeStyle = '#0d2229'; rr(ctx, -118, 6, 118, h - 12, 9); ctx.stroke();
    ctx.restore();
  } else {
    ctx.strokeStyle = 'rgba(160,210,215,0.35)'; ctx.lineWidth = 2;
    rr(ctx, x + 10, y + 10, w - 20, h - 20, 8); ctx.stroke();
    // keypad glow
    ctx.fillStyle = '#0a1e24'; rr(ctx, x + 34, y + 26, 60, 26, 4); ctx.fill();
    text(ctx, S.keypad ? '•'.repeat(S.keypad.length).padEnd(4, '–') : '––––',
      x + w / 2, y + 40, 17, '#7fe8d8', 'center', 700, 'ui-monospace, monospace');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      ctx.fillStyle = '#31565f';
      rr(ctx, x + 36 + c * 20, y + 62 + r * 20, 16, 16, 3); ctx.fill();
    }
    ctx.fillStyle = '#c9a24b';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 138, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#17323a';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 138, 4, 0, 7); ctx.fill();
  }
  text(ctx, 'KEEPER’S SAFE', x + w / 2, y - 14, 11, 'rgba(220,240,238,0.75)', 'center', 700);
}

export function drawCrank(ctx, x, y, s, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 0); ctx.lineTo(26, -20); ctx.stroke();
  ctx.fillStyle = '#8a5a34'; rr(ctx, 18, -34, 16, 18, 6); ctx.fill();
  ctx.fillStyle = '#e8c97a'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a4622'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawKey(ctx, x, y, s, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.strokeStyle = '#e8c97a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(-14, 0, 9, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(24, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(16, 9); ctx.moveTo(24, 0); ctx.lineTo(24, 11); ctx.stroke();
  ctx.restore();
}

function telescope(ctx, S, t) {
  const x = 700, y = 470;
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  [[x - 52, 600], [x + 8, 604], [x + 58, 598]].forEach(([lx, ly]) => {
    ctx.beginPath(); ctx.moveTo(x, y + 26); ctx.lineTo(lx, ly); ctx.stroke();
  });
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.62);
  const g = ctx.createLinearGradient(0, -16, 0, 16);
  g.addColorStop(0, '#d9b45f'); g.addColorStop(0.5, '#a87f34'); g.addColorStop(1, '#7a5a22');
  ctx.fillStyle = g; rr(ctx, -78, -15, 168, 30, 12); ctx.fill();
  ctx.fillStyle = '#8a6a30'; rr(ctx, 62, -19, 30, 38, 8); ctx.fill();
  ctx.fillStyle = '#bfe8ef'; ctx.beginPath(); ctx.ellipse(92, 0, 6, 15, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a4622'; rr(ctx, -96, -7, 20, 14, 5); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#c9a24b'; ctx.beginPath(); ctx.arc(x, y + 24, 10, 0, 7); ctx.fill();
}

function gauges(ctx, S, t) {
  // pipe run + two pressure dials left of the door
  ctx.strokeStyle = '#31565f'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(806, 584); ctx.lineTo(806, 300);
  ctx.quadraticCurveTo(806, 262, 848, 262); ctx.stroke();
  ctx.strokeStyle = '#3f6b74'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(802, 584); ctx.lineTo(802, 302); ctx.stroke();
  const dial = (cx, cy, val, label) => {
    ctx.fillStyle = '#c9a24b'; ctx.beginPath(); ctx.arc(cx, cy, 37, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2ead2'; ctx.beginPath(); ctx.arc(cx, cy, 31, 0, 7); ctx.fill();
    for (let i = 0; i <= 9; i++) {
      const a = Math.PI * 0.75 + (i / 9) * Math.PI * 1.5;
      ctx.strokeStyle = '#5a4622'; ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
      ctx.lineTo(cx + Math.cos(a) * 29, cy + Math.sin(a) * 29);
      ctx.stroke();
    }
    const a = Math.PI * 0.75 + (val / 9) * Math.PI * 1.5;
    ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 25, cy + Math.sin(a) * 25); ctx.stroke();
    ctx.fillStyle = '#5a4622'; ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, 7); ctx.fill();
    text(ctx, label, cx, cy + 20, 10.5, '#5a4622', 'center', 700);
    text(ctx, String(val), cx, cy - 17, 14, '#33566b', 'center', 700, 'ui-monospace, monospace');
  };
  dial(770, 330, S.dials[0], 'EBB');
  dial(852, 330, S.dials[1], 'FLOW');
  // drain lever
  const lx = 811, ly = 430;
  ctx.fillStyle = '#22404a'; rr(ctx, lx - 16, ly - 34, 32, 84, 8); ctx.fill();
  ctx.strokeStyle = '#0d2229'; ctx.lineWidth = 2; rr(ctx, lx - 16, ly - 34, 32, 84, 8); ctx.stroke();
  const pulled = S.drained ? 1 : S.leverAnim;
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(lx, ly + 8);
  ctx.lineTo(lx + Math.sin(-0.7 + pulled * 1.4) * 44, ly + 8 - Math.cos(-0.7 + pulled * 1.4) * 44);
  ctx.stroke();
  ctx.fillStyle = S.drained ? '#3fae6a' : '#b03a2e';
  ctx.beginPath();
  ctx.arc(lx + Math.sin(-0.7 + pulled * 1.4) * 48, ly + 8 - Math.cos(-0.7 + pulled * 1.4) * 48, 11, 0, 7);
  ctx.fill();
  text(ctx, 'DRAIN', lx, ly + 66, 11, 'rgba(220,240,238,0.8)', 'center', 700);
  if (S.drained) {
    ctx.fillStyle = '#3fae6a';
    ctx.beginPath(); ctx.arc(811, 272, 6, 0, 7); ctx.fill();
    text(ctx, 'PRESSURE EQUAL', 811, 252, 11, '#8fe8b0', 'center', 700);
  }
}

function tideDoor(ctx, S, t) {
  const x = 920, y = 196, w = 216, h = 404;
  // stone surround
  ctx.fillStyle = '#1c3a42';
  ctx.beginPath();
  ctx.moveTo(x - 26, y + h); ctx.lineTo(x - 26, y + 90);
  ctx.quadraticCurveTo(x + w / 2, y - 96, x + w + 26, y + 90);
  ctx.lineTo(x + w + 26, y + h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0d2229'; ctx.lineWidth = 3; ctx.stroke();
  // door leaf (slides open on win)
  const open = S.doorOpenAnim;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 84);
  ctx.quadraticCurveTo(x + w / 2, y - 66, x + w, y + 84);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.clip();
  if (open > 0) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#ffe3ae'); g.addColorStop(0.6, '#f7b96a'); g.addColorStop(1, '#c96f3b');
    ctx.fillStyle = g; ctx.fillRect(x, y - 70, w, h + 70);
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + 60, y + 250);
    ctx.lineTo(x + 130, y + h); ctx.closePath(); ctx.fill();
  }
  ctx.translate(-open * (w - 26), 0);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#2e5a63'); g.addColorStop(1, '#173a42');
  ctx.fillStyle = g; ctx.fillRect(x, y - 70, w, h + 70);
  ctx.strokeStyle = 'rgba(10,30,36,0.65)'; ctx.lineWidth = 3;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * (w / 5), y - 40); ctx.lineTo(x + i * (w / 5), y + h); ctx.stroke();
  }
  [y + 120, y + 300].forEach((by) => {
    ctx.fillStyle = '#22404a'; ctx.fillRect(x, by, w, 26);
    ctx.fillStyle = '#c9a24b';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + 20 + i * 36, by + 13, 4.5, 0, 7); ctx.fill(); }
  });
  // porthole with sea + moonlight
  const px = x + w / 2, py = y + 108;
  ctx.fillStyle = '#c9a24b'; ctx.beginPath(); ctx.arc(px, py, 47, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(px, py, 39, 0, 7); ctx.clip();
  const pg = ctx.createLinearGradient(0, py - 39, 0, py + 39);
  pg.addColorStop(0, '#c96f3b'); pg.addColorStop(0.55, '#1a5a63'); pg.addColorStop(1, '#0a2e38');
  ctx.fillStyle = pg; ctx.fillRect(px - 39, py - 39, 78, 78);
  ctx.strokeStyle = 'rgba(255,220,160,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const wy = py + 4 + i * 8;
    ctx.beginPath(); ctx.moveTo(px - 18 + Math.sin(t * 2 + i) * 5, wy);
    ctx.lineTo(px + 18 + Math.cos(t * 1.7 + i) * 5, wy); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#5a4622';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(px + Math.cos(a) * 43, py + Math.sin(a) * 43, 3.4, 0, 7); ctx.fill();
  }
  // wheel
  const wx = x + w / 2, wy = y + 262;
  ctx.save(); ctx.translate(wx, wy); ctx.rotate(S.wheelRot);
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.stroke();
  ctx.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62); ctx.stroke();
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath(); ctx.arc(Math.cos(a) * 66, Math.sin(a) * 66, 8, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#e8c97a'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fill();
  ctx.restore();
  // crank socket + keyhole plate
  ctx.fillStyle = '#0d2229'; ctx.beginPath(); ctx.arc(wx, wy, 8, 0, 7); ctx.fill();
  if (S.crankFitted) drawCrank(ctx, wx, wy, 1.15, S.wheelRot);
  const kx = x + w - 34, ky = y + 262;
  ctx.fillStyle = '#c9a24b'; rr(ctx, kx - 13, ky - 26, 26, 52, 12); ctx.fill();
  ctx.fillStyle = '#17323a';
  ctx.beginPath(); ctx.arc(kx, ky - 6, 6, 0, 7); ctx.fill();
  ctx.fillRect(kx - 3, ky - 6, 6, 16);
  if (S.keyTurned) drawKey(ctx, kx, ky - 6, 0.85, 0.5);
  ctx.restore();
  text(ctx, 'THE TIDE DOOR', x + w / 2, y - 66, 13, 'rgba(255,227,174,0.9)', 'center', 700);
  // pressure lamp
  ctx.fillStyle = S.drained ? '#3fae6a' : '#e05a4e';
  const pulse = S.drained ? 0 : Math.sin(t * 4) * 0.35;
  ctx.globalAlpha = 0.75 + pulse;
  ctx.beginPath(); ctx.arc(x + w / 2, y - 44, 7, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x + w / 2, y - 44, 10, 0, 7); ctx.stroke();
}

function planter(ctx, S, t) {
  // big foreground planter, right — something glints in the soil
  const x = 1186, y = 520;
  plant(ctx, x, y - 58, 2.1, '#2e7d4f', t);
  plant(ctx, x - 44, y - 40, 1.5, '#35915c', t);
  ctx.fillStyle = '#7a4028';
  ctx.beginPath();
  ctx.moveTo(x - 78, y - 62); ctx.lineTo(x + 78, y - 62);
  ctx.lineTo(x + 58, y + 66); ctx.lineTo(x - 58, y + 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#93512f'; ctx.fillRect(x - 84, y - 76, 168, 17);
  ctx.fillStyle = '#33241a'; ctx.fillRect(x - 76, y - 72, 152, 9);
  if (S.dug) {
    ctx.fillStyle = '#241811';
    ctx.beginPath(); ctx.ellipse(x - 22, y - 66, 30, 8, 0, 0, 7); ctx.fill();
  } else {
    const glint = 0.5 + 0.5 * Math.sin(t * 3.2);
    ctx.fillStyle = `rgba(255,230,150,${0.35 + glint * 0.6})`;
    ctx.save(); ctx.translate(x - 22, y - 66); ctx.rotate(0.7);
    ctx.fillRect(-9, -1.6, 18, 3.2); ctx.fillRect(-1.6, -9, 3.2, 18);
    ctx.restore();
  }
  // watering can
  ctx.fillStyle = '#3f7a72';
  rr(ctx, 1052, 548, 52, 40, 7); ctx.fill();
  ctx.strokeStyle = '#3f7a72'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1054, 556); ctx.lineTo(1022, 532); ctx.stroke();
  ctx.beginPath(); ctx.arc(1078, 544, 17, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#2e5a54'; ctx.beginPath(); ctx.arc(1020, 530, 8, 0, 7); ctx.fill();
}

function hangingAndLights(ctx, t) {
  // string lights across the arch
  ctx.strokeStyle = 'rgba(20,40,44,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(60, 150);
  ctx.quadraticCurveTo(640, 268, 1220, 140); ctx.stroke();
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const x = (1 - u) * (1 - u) * 60 + 2 * (1 - u) * u * 640 + u * u * 1220;
    const y = (1 - u) * (1 - u) * 150 + 2 * (1 - u) * u * 268 + u * u * 140;
    const warm = i % 3 !== 1;
    const glow = ctx.createRadialGradient(x, y + 12, 1, x, y + 12, 26);
    glow.addColorStop(0, warm ? 'rgba(255,205,130,0.75)' : 'rgba(150,240,225,0.6)');
    glow.addColorStop(1, 'rgba(255,205,130,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 26, y - 14, 52, 52);
    ctx.strokeStyle = 'rgba(20,40,44,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 7); ctx.stroke();
    ctx.fillStyle = warm ? '#ffd98a' : '#a8ecdc';
    ctx.beginPath(); ctx.arc(x, y + 12, 5, 0, 7); ctx.fill();
  }
  // hanging ferns
  [[170, 120], [470, 84]].forEach(([x, y], k) => {
    ctx.strokeStyle = 'rgba(20,40,44,0.85)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x, y - 70); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath(); ctx.moveTo(x - 26, y); ctx.lineTo(x + 26, y);
    ctx.lineTo(x + 17, y + 30); ctx.lineTo(x - 17, y + 30); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2e7d4f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + k;
      const sway = Math.sin(t * 0.8 + i + k * 2) * 5;
      ctx.beginPath(); ctx.moveTo(x, y + 4);
      ctx.quadraticCurveTo(x + Math.cos(a) * 34, y + 26,
        x + Math.cos(a) * 44 + sway, y + 58 + (i % 3) * 14);
      ctx.stroke();
    }
  });
}

export function drawRoom(ctx, S, t) {
  sky(ctx, t);
  glassWall(ctx, t);
  floor(ctx, S, t);
  hangingAndLights(ctx, t);
  deskAndChart(ctx, S, t);
  safe(ctx, S, t);
  shelfAndCat(ctx, S, t);
  telescope(ctx, S, t);
  gauges(ctx, S, t);
  tideDoor(ctx, S, t);
  planter(ctx, S, t);
  // vignette
  const v = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,14,18,0.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
