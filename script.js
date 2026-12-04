"use strict";

// Draw the title from square pixels so the cartridge has no font or image dependencies.
const glyphs = {
  B: ["11110","11001","11001","11110","11001","11001","11110"],
  R: ["11110","11001","11001","11110","11100","11010","11001"],
  E: ["11111","11000","11000","11110","11000","11000","11111"],
  A: ["01110","11011","11011","11111","11011","11011","11011"],
  K: ["11001","11011","11110","11100","11110","11011","11001"],
  O: ["01110","11011","11011","11011","11011","11011","01110"],
  U: ["11011","11011","11011","11011","11011","11011","01110"],
  T: ["11111","11111","00100","00100","00100","00100","00100"]
};
const $ = id => document.getElementById(id);
let titlePath = "";
[..."BREAKOUT"].forEach((letter, i) => glyphs[letter].forEach((row, y) => {
  [...row].forEach((bit, x) => { if (bit === "1") titlePath += `M${i * 6 + x} ${y}h1v1h-1z`; });
}));
$("title-art").innerHTML = `<path fill="currentColor" d="${titlePath}"/>`;

const canvas = $("game"), ctx = canvas.getContext("2d");
const H = 420, R = 5, PY = H - 31, COLS = 10, ROWS = 5;
const colors = ["#fc7298", "#ff9c6d", "#f7d169", "#66dfc4", "#9d96fc"];
const keys = new Set();
const ball = { x: 0, y: 0, vx: 0, vy: 0 };
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const readBest = () => {
  try { return Math.max(0, Number(localStorage.getItem("bitcade.breakout.best")) || 0); }
  catch { return 0; }
};
let W = 900, paddle = W / 2, pw = 99, bricks = [], particles = [];
let state = "ready", score = 0, best = readBest(), lives = 3, remaining = 0;
let sound = false, audio, last = 0, accumulator = 0, trail = [], trailClock = 0;
const heart = '<path d="M1 1h3v1h2V1h3v1h1v3H9v1H8v1H7v1H6v1H4V8H3V7H2V6H1V5H0V2h1z"/>';
function updateHud() {
  $("score").textContent = String(score).padStart(5, "0");
  $("best").textContent = String(best).padStart(5, "0");
  $("hearts").innerHTML = Array.from({length: 3}, (_, i) =>
    `<svg viewBox="0 0 10 10" aria-hidden="true" class="${i < lives ? "" : "empty"}">${heart}</svg>`).join("");
  $("hearts").setAttribute("aria-label", `${lives} ${lives === 1 ? "life" : "lives"}`);
}
function setState(next, message = "") {
  state = next;
  const labels = {ready: "Launch ball", paused: "Paused · Resume", won: "Grid cleared! · Play again", lost: "Game over · Try again"};
  $("pause").disabled = next !== "playing" && next !== "paused";
  $("pause").textContent = next === "paused" ? "Resume" : "Pause";
  $("prompt").hidden = next === "playing";
  $("prompt-text").textContent = labels[next] || "";
  $("announcement").textContent = message || labels[next] || "Ball launched.";
}
function placeBricks() {
  const margin = Math.round(W * .043), gap = W < 600 ? 5 : 7;
  const bw = (W - margin * 2 - gap * (COLS - 1)) / COLS;
  bricks.forEach((b, i) => {
    b.x = margin + (i % COLS) * (bw + gap);
    b.y = 34 + Math.floor(i / COLS) * 28;
    b.w = bw; b.h = 22;
  });
}
function dock() {
  ball.x = paddle; ball.y = PY - R - 1;
  ball.vx = 0; ball.vy = 0; trail = [];
}
function resize() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const prev = W;
  W = H * rect.width / rect.height;
  pw = clamp(W * .138, 72, 108);
  paddle = clamp(paddle * W / prev, pw / 2, W - pw / 2);
  ball.x = clamp(ball.x * W / prev, R, W - R);
  if (state === "ready") dock();
  trail = []; particles = [];
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  placeBricks();
  draw();
}
function reset() {
  bricks = Array.from({length: COLS * ROWS}, (_, i) => ({alive: true, color: colors[Math.floor(i / COLS)]}));
  remaining = bricks.length; particles = []; trailClock = 0;
  lives = 3; score = 0; paddle = W / 2;
  keys.clear(); placeBricks(); dock(); updateHud(); setState("ready");
}
function tone(freq, duration = .07, end = freq) {
  if (!sound || !audio || audio.state !== "running") return;
  const osc = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
  osc.type = "triangle"; osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(end, now + duration);
  gain.gain.setValueAtTime(.055, now); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
  osc.connect(gain); gain.connect(audio.destination); osc.start(now); osc.stop(now + duration);
}
function activate() {
  if (state === "lost" || state === "won") reset();
  if (state === "ready") {
    const angle = (.23 + Math.random() * .28) * (Math.random() < .5 ? -1 : 1);
    ball.vx = Math.sin(angle) * 315; ball.vy = -Math.cos(angle) * 315;
    setState("playing"); tone(360, .09, 580);
  } else if (state === "paused") setState("playing", "Resumed.");
  else setState("paused");
}
function movePaddle(x) {
  paddle = clamp(x, pw / 2, W - pw / 2);
  if (state === "ready") dock();
}
function point(event) {
  const rect = canvas.getBoundingClientRect();
  if (state === "playing" || state === "ready") movePaddle((event.clientX - rect.left) * W / rect.width);
}
canvas.addEventListener("pointermove", event => { if (event.isPrimary) point(event); });
canvas.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;
  canvas.focus({preventScroll: true}); canvas.setPointerCapture(event.pointerId);
  if (state === "playing" && event.pointerType === "touch") {
    point(event);
    return;
  }
  if (state === "ready") point(event);
  activate();
});
$("prompt").addEventListener("click", () => { activate(); canvas.focus({preventScroll: true}); });
$("pause").addEventListener("click", () => { activate(); canvas.focus({preventScroll: true}); });
$("restart").addEventListener("click", () => { reset(); canvas.focus({preventScroll: true}); });
$("sound").addEventListener("click", () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  sound = !sound;
  if (sound) {
    audio ||= new Audio();
    audio.resume().then(() => tone(480, .08, 620)).catch(() => {});
  }
  $("sound").setAttribute("aria-pressed", String(sound));
  $("sound").querySelector("span").textContent = sound ? "Sound on" : "Sound off";
});
window.addEventListener("keydown", e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === "Space" && !e.target.closest("button, a")) {
    e.preventDefault(); if (!e.repeat) activate();
  }
  if (e.code === "ArrowLeft" || e.code === "ArrowRight") { e.preventDefault(); keys.add(e.code); }
});
window.addEventListener("keyup", e => keys.delete(e.code));
function autoPause() {
  keys.clear(); accumulator = 0; last = 0;
  if (state === "playing") setState("paused");
}
window.addEventListener("blur", autoPause);
document.addEventListener("visibilitychange", () => { if (document.hidden) autoPause(); });

function hitBrick(b) {
  b.alive = false; remaining--; score += 10;
  if (score > best) {
    best = score;
    try { localStorage.setItem("bitcade.breakout.best", String(best)); } catch { /* Storage is optional. */ }
  }
  for (let i = 0; i < 13; i++) particles.push({
    x: b.x + Math.random() * b.w, y: b.y + b.h / 2,
    vx: (Math.random() - .5) * 155, vy: -25 - Math.random() * 95,
    life: .26 + Math.random() * .2, color: b.color
  });
  updateHud(); tone(440 + (ROWS - Math.floor((b.y - 34) / 28)) * 65, .075, 340);
  if (!remaining) setState("won", `Grid cleared! Final score ${score}.`);
}
function tick(dt) {
  if (state === "ready" || state === "playing") {
    const dir = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    if (dir) movePaddle(paddle + dir * 590 * dt);
  }
  if (state === "paused") return;
  particles = particles.filter(p => p.life > 0);
  for (const p of particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 210 * dt; }
  if (state !== "playing") return;
  const prevX = ball.x, prevY = ball.y;
  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  if (ball.x < R || ball.x > W - R) {
    ball.x = clamp(ball.x, R, W - R); ball.vx *= -1; tone(175, .035);
  }
  if (ball.y < R) { ball.y = R; ball.vy = Math.abs(ball.vy); tone(200, .035); }
  if (ball.vy > 0 && prevY <= PY - R && ball.y >= PY - R &&
      Math.abs(ball.x - paddle) <= pw / 2 + R) {
    const offset = clamp((ball.x - paddle) / (pw / 2), -1, 1);
    const angle = offset * Math.PI * .36;
    const speed = Math.min(490, Math.hypot(ball.vx, ball.vy) + 6);
    ball.vx = Math.sin(angle) * speed; ball.vy = -Math.cos(angle) * speed;
    ball.y = PY - R; tone(255, .055, 405);
  }
  for (const b of bricks) {
    if (!b.alive) continue;
    const dx = ball.x - clamp(ball.x, b.x, b.x + b.w);
    const dy = ball.y - clamp(ball.y, b.y, b.y + b.h);
    if (dx * dx + dy * dy > R * R) continue;
    if ((prevY <= b.y - R || prevY >= b.y + b.h + R) || Math.abs(dy) >= Math.abs(dx)) {
      ball.vy *= -1; ball.y = prevY;
    } else { ball.vx *= -1; ball.x = prevX; }
    hitBrick(b); break;
  }
  if (ball.y - R > H) {
    lives--; updateHud(); dock(); tone(220, .16, 75);
    setState(lives ? "ready" : "lost", lives ? `${lives} lives left. Launch again.` : `Game over. Final score ${score}.`);
  } else if ((trailClock += dt) >= .016) {
    trailClock = 0; trail.unshift({x: ball.x, y: ball.y}); trail.length = Math.min(trail.length, 7);
  }
}

function draw() {
  ctx.fillStyle = "#0b111f"; ctx.fillRect(0, 0, W, H);
  ctx.lineWidth = .65; ctx.strokeStyle = "#192236"; ctx.beginPath();
  for (let x = W / 2 % 26; x < W; x += 26) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = 6; y < H; y += 26) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();
  ctx.strokeStyle = "#303f54"; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = W / 2 % 104; x < W; x += 104) for (let y = 58; y < H; y += 104) {
    ctx.moveTo(x - 2, y); ctx.lineTo(x + 2, y); ctx.moveTo(x, y - 2); ctx.lineTo(x, y + 2);
  }
  ctx.stroke();
  for (const b of bricks) {
    if (!b.alive) continue;
    const {x,y,w,h} = b;
    // Clipped corners and a single bright bevel give each brick a pixel-tile silhouette.
    ctx.fillStyle = b.color; ctx.beginPath(); ctx.moveTo(x + 2,y); ctx.lineTo(x+w-2,y);
    ctx.lineTo(x+w,y+2); ctx.lineTo(x+w,y+h-2); ctx.lineTo(x+w-2,y+h);
    ctx.lineTo(x+2,y+h); ctx.lineTo(x,y+h-2); ctx.lineTo(x,y+2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff54"; ctx.fillRect(x+2,y+1,w-4,2);
    ctx.fillStyle = "#17122533"; ctx.fillRect(x+2,y+h-4,w-4,3);
    ctx.fillStyle = "#ffffff45"; ctx.fillRect(x+4,y+5,2,2);
  }
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life * 3,0,1); ctx.fillStyle = p.color; ctx.fillRect(p.x,p.y,3,3);
  }
  ctx.globalAlpha = 1;
  const px = paddle - pw / 2;
  ctx.shadowBlur = 12; ctx.shadowColor = "#6ef7d877"; ctx.fillStyle = "#80f8da";
  ctx.fillRect(px+2,PY,pw-4,11); ctx.shadowBlur = 0;
  ctx.fillRect(px,PY+2,pw,7); ctx.fillStyle = "#c8fff2"; ctx.fillRect(px+3,PY+1,pw-6,2);
  ctx.fillStyle = "#459f96"; ctx.fillRect(px+3,PY+9,pw-6,2);
  for (const x of [px+8,px+12,px+pw-10,px+pw-14]) ctx.fillRect(x,PY+3,2,5);
  if (state !== "lost" && state !== "won") {
    if (state !== "ready") for (let i = trail.length-1; i >= 0; i--) {
      ctx.globalAlpha = (1-i/7)*.23; ctx.fillStyle = "#9cece1"; ctx.beginPath();
      ctx.arc(trail[i].x,trail[i].y,R*(1-i/9),0,Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.fillStyle = "#f3fffc"; ctx.shadowColor = "#b4ffe1"; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(ball.x,ball.y,R,0,Math.PI*2); ctx.fill(); ctx.shadowBlur = 0;
  }
}
function frame(time) {
  accumulator += last ? Math.min((time-last)/1000, .05) : 0;
  last = time;
  while (accumulator >= 1/120) { tick(1/120); accumulator -= 1/120; }
  draw(); requestAnimationFrame(frame);
}
reset(); resize();
new ResizeObserver(resize).observe(canvas);
requestAnimationFrame(frame);
