import { start, step, action, dt, clamp } from "./sim.mjs";
import { celebrate, render, reset, world } from "./view.js";
const $ = (s) => document.querySelector(s),
  menu = $("main"),
  hud = $("aside"),
  nav = $("nav"),
  hint = $("#hint"),
  flash = $("#flash"),
  power = $("#power");
function load(k, f) {
  try {
    return JSON.parse(localStorage.getItem("hs2" + k)) ?? f;
  } catch {
    return f;
  }
}
function save(k, v) {
  try {
    localStorage.setItem("hs2" + k, JSON.stringify(v));
  } catch {}
}
let fr = load("fr", navigator.language.startsWith("fr")),
  sound = load("sound", true),
  quiet = load("quiet", matchMedia("(prefers-reduced-motion: reduce)").matches);
let top = [];
let mode = "home",
  daily = false,
  key,
  best,
  g,
  sector,
  objects,
  last = 0,
  acc = 0,
  msg = 0,
  ctx,
  keys = {},
  sx = 0,
  sy = 0,
  finger,
  record = false;
const tr = (a, b) => (fr ? a : b);
const words = () => [
  tr("Raté", "Miss"),
  tr("Correct", "Fair"),
  "Excellent",
  tr("Parfait", "Perfect"),
];
function tone(f, len = 0.2, vol = 0.065) {
  if (!ctx || !sound) return;
  let a = ctx.createOscillator(),
    b = ctx.createGain();
  a.type = "triangle";
  a.frequency.value = f;
  a.connect(b);
  b.connect(ctx.destination);
  b.gain.value = vol;
  b.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + len);
  a.start();
  a.stop(ctx.currentTime + len);
}
function notify(k) {
  flash.textContent =
    words()[k] ||
    {
      hit: tr("Impact", "Hit"),
      wind: tr("Ascendance", "Updraft"),
      bounce: tr("Rebond", "Bounce"),
      near: "Near miss",
      launch: launch(),
      pb: tr("Nouveau record", "New best"),
      boost: "FLOW ⚡",
    }[k];
  msg = g.t + 1;
  tone([110, 330, 494, 660][k] || (k === "hit" ? 90 : 880), 0.45);
}
function launch() {
  return g.jump == null ? "Auto" : words()[Math.round(g.jump * 3)];
}
let song, source, volume, started, clock, duration;
function victory() {
  clock = ctx && ctx.state === "running" ? ctx : null;
  started = clock ? clock.currentTime : performance.now() / 1000;
  duration = song?.duration ?? 8.07;
  if (!clock || !song) return;
  source = clock.createBufferSource();
  source.buffer = song;
  volume = clock.createGain();
  volume.gain.value = sound ? 0.8 : 0;
  source.connect(volume).connect(clock.destination);
  source.start(started);
}
function init() {
  source?.stop();
  source = null;
  key = daily
    ? Number(new Date().toISOString().slice(0, 10).replaceAll("-", ""))
    : 42;
  best = load(key, { score: 0 });
  if (!Number.isFinite(best.score) || !Array.isArray(best.trace))
    best = { score: 0 };
  top = load("top" + key, []);
  if (!Array.isArray(top)) top = [];
  top = top.filter(Number.isFinite).slice(0, 3);
  g = start();
  reset();
  sector = null;
  record = false;
  msg = 0;
  acc = 0;
  flash.textContent = "";
}
function play() {
  if (mode !== "pause") init();
  try {
    ctx ??= new AudioContext();
    ctx.resume();
    if (!song)
      fetch("./bubu.mp3")
        .then((r) => r.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => (song = buffer))
        .catch(console.warn);
  } catch {}
  mode = "run";
  tone(440);
  ui();
}
addEventListener("resize", () => delete menu.dataset.drawn);
function ui() {
  delete menu.dataset.drawn;
  document.documentElement.lang = fr ? "fr" : "en";
  const run = mode === "run",
    home = mode === "home",
    end = mode === "end";
  menu.classList.toggle("victory", end && record);
  keys = {};
  finger = null;
  sx = sy = 0;
  $("i").style.transform = "";
  hud.hidden = !run;
  menu.hidden = run;
  nav.innerHTML = run
    ? '<button id="pause" aria-label="Pause">II</button>'
    : '<button id="lang">' +
      (fr ? "EN" : "FR") +
      '</button><button id="sound">' +
      tr("Son", "Sound") +
      (sound ? " ✓" : " ×") +
      '</button><button id="motion">' +
      tr("Caméra", "Camera") +
      (quiet ? " −" : " +") +
      "</button>";
  if (run) {
    $("#pause").onclick = pause;
    return;
  }
  $("#lang").onclick = () => {
    save("fr", (fr = !fr));
    ui();
  };
  $("#sound").onclick = () => {
    save("sound", (sound = !sound));
    if (volume) volume.gain.value = sound ? 0.8 : 0;
    ui();
  };
  $("#motion").onclick = () => {
    save("quiet", (quiet = !quiet));
    ui();
  };
  let label = daily
    ? tr("Défi du jour", "Daily challenge") + " · " + key
    : tr("Vol libre", "Free flight");
  let cause = {
    mill: tr("Éolienne", "Wind turbine"),
    crane: tr("Grue", "Crane"),
    ground: tr("Atterrissage", "Landing"),
    house: tr("Bâtiment", "Building"),
    balloon: tr("Montgolfière", "Balloon"),
    pine: tr("Arbre", "Tree"),
    pad: tr("Quai", "Platform"),
  };
  menu.innerHTML =
    "<small>/// &nbsp; " +
    label +
    "</small>" +
    (home
      ? "<h1>HYPER<b>SLIDE</b></h1><p>" +
        tr(
          "Six virages. Une rampe. Jusqu’où iras-tu ?",
          "Six turns. One ramp. How far can you fly?",
        ) +
        "</p>"
      : end
        ? "<h2>" +
          Math.floor(g.d) +
          " m</h2><p><b>" +
          (record ? tr("Nouveau record · ", "New best · ") : "") +
          cause[g.end] +
          "</b><br>" +
          tr("Sortie", "Exit") +
          " " +
          Math.round(g.exit * 3.6) +
          " km/h · " +
          tr("Envol", "Launch") +
          " " +
          launch() +
          "<br>" +
          g.grades.map((n) => words()[n]).join(" · ") +
          "<br>Near miss × " +
          g.near +
          " · " +
          tr("Rebonds", "Bounces") +
          " × " +
          g.bounces +
          "</p>"
        : "<h2>Pause</h2><p>" +
          tr(
            "← → Diriger · ↑ Plonger · ↓ Remonter<br>Espace pour sauter ou activer le FLOW. Vise les anneaux turquoise et les toits roses.",
            "← → Steer · ↑ Dive · ↓ Climb<br>Space to jump or use FLOW. Aim for cyan rings and pink rooftops.",
          ) +
          "</p>") +
    "<p>★ &nbsp; " +
    tr("Record", "Best") +
    " &nbsp; <b>" +
    best.score +
    " m</b>" +
    (top.length ? "<br>Top 3 · " + top.join(" / ") : "") +
    (best.score >= 1000
      ? "<br>★ " + tr("Club du kilomètre", "Kilometre club")
      : "") +
    '</p><button id="play">' +
    (home
      ? tr("Jouer", "Play")
      : end
        ? tr("Rejouer", "Retry")
        : tr("Reprendre", "Resume")) +
    '<span style="float:right">▶︎</span></button><button id="other">' +
    (home
      ? daily
        ? tr("Vol libre", "Free flight")
        : tr("Défi du jour", "Daily challenge")
      : tr("Accueil", "Home")) +
    "</button>";
  $("#play").onclick = play;
  $("#other").onclick = () => {
    if (home) daily = !daily;
    mode = "home";
    init();
    ui();
  };
}
function pause() {
  if (mode === "run") {
    mode = "pause";
    ui();
  } else if (mode === "pause") play();
}
function trigger() {
  if (mode !== "run") return;
  let full = g.flow === 100 && g.d >= 0;
  action(g);
  if (full) notify("boost");
}
onkeydown = (e) => {
  let k = e.key.toLowerCase();
  keys[k] = true;
  if (e.repeat) return;
  if (k === "escape") pause();
  if (k === " ") {
    e.preventDefault();
    mode === "run" ? trigger() : play();
  }
};
onkeyup = (e) => (keys[e.key.toLowerCase()] = false);
onblur = () => {
  if (mode === "run") pause();
};
power.onpointerdown = trigger;
hud.onpointerdown = (e) => {
  if (finger || e.target === power) return;
  finger = e;
  hud.setPointerCapture(e.pointerId);
};
hud.onpointermove = (e) => {
  if (finger?.pointerId !== e.pointerId) return;
  sx = clamp((e.clientX - finger.clientX) / 46);
  sy = clamp((e.clientY - finger.clientY) / 46);
  $("i").style.transform = "translate(" + sx * 26 + "px," + sy * 26 + "px)";
};
hud.onlostpointercapture = (e) => {
  if (finger?.pointerId === e.pointerId) {
    finger = null;
    sx = sy = 0;
    $("i").style.transform = "";
  }
};
function frame(now) {
  acc += Math.min(0.15, (now - last) / 1000);
  last = now;
  let run = mode === "run";
  if (sector !== Math.floor(g.d / 300)) {
    sector = Math.floor(g.d / 300);
    objects = world(g.d, key);
  }
  if (run) {
    let x =
        keys.arrowleft || keys.a || keys.q
          ? -1
          : keys.arrowright || keys.d
            ? 1
            : sx,
      y =
        keys.arrowup || keys.w || keys.z
          ? -1
          : keys.arrowdown || keys.s
            ? 1
            : sy;
    while (acc >= dt && !g.end) {
      step(g, x, y, objects, notify);
      acc -= dt;
      if (g.ticks % 32 === 0)
        tone(
          [165, 220, 330, 247, 165, 294, 330, 440][(g.ticks / 32) % 8],
          0.35,
          0.028,
        );
      if (best.score && g.d >= best.score + 1 && !record) {
        record = true;
        notify("pb");
      }
    }
    let air = g.d >= 0,
      jump = !air && g.d > -80;
    if (g.t > msg) flash.textContent = "";
    power.className =
      (g.flow === 100 && air) || (jump && g.d > -21 && g.d < -5) ? "ready" : "";
    power.textContent = air ? "FLOW" : tr("Saut", "Jump");
    hint.textContent = !air
      ? jump
        ? g.jump != null
          ? "✓"
          : tr("Saute sur le jaune · Espace", "SPACE · Jump on yellow")
        : navigator.maxTouchPoints
          ? tr(
              "Glisse pour suivre la ligne jaune",
              "Drag to follow the yellow line",
            )
          : tr("← → Suis la ligne jaune", "← → Follow the yellow line")
      : g.stall
        ? tr("Décrochage ! Plonge ↑", "Stall! Dive ↑")
        : g.flow === 100
          ? tr("FLOW · Espace", "SPACE · Use FLOW")
          : tr(
              "↑ Plonge   ↓ Remonte   ◎ Courant ascendant",
              "↑ Dive   ↓ Climb   ◎ Updraft",
            );
    $("#stats").innerHTML =
      "<strong>" +
      (air
        ? Math.floor(g.d) + " m"
        : tr("Virage ", "Turn ") + Math.min(6, g.grades.length + 1) + "/6") +
      "</strong> &nbsp; " +
      Math.round(g.v * 3.6) +
      " km/h · ALT " +
      Math.round(g.y) +
      ' m<br>FLOW <progress max="100" value="' +
      g.flow +
      '"></progress> ' +
      g.flow +
      " &nbsp; ★ " +
      (Math.max(0, Math.floor(g.d)) - best.score) +
      " m";
    if (g.end) {
      record = Math.floor(g.d) > best.score;
      top.push(Math.floor(g.d));
      top.sort((a, b) => b - a);
      top = top.slice(0, 3);
      save("top" + key, top);
      if (record) {
        best = { score: Math.floor(g.d), trace: g.trace };
        save(key, best);
      }
      mode = "end";
      if (record) victory();
      else tone(146, 0.7);
      ui();
    }
  } else acc = 0;
  if (mode === "end" && record) {
    const elapsed =
      (clock ? clock.currentTime : performance.now() / 1000) - started;
    if (elapsed < duration || !menu.dataset.drawn) {
      celebrate(Math.min(elapsed, duration), quiet);
      menu.dataset.drawn = 1;
    }
  } else if (run || !menu.dataset.drawn) {
    menu.dataset.drawn = 1;
    render(g, mode === "home", best, quiet);
  }
  requestAnimationFrame(frame);
}
init();
ui();
requestAnimationFrame(frame);
