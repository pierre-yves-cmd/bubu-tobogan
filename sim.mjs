export const dt = 1 / 120,
  clamp = (x, l = -1, h = 1) => Math.max(l, Math.min(x, h));
const { sin, cos, PI, abs, min, max } = Math;
export function track(d, u = 0) {
  let t = clamp((d + 800) / 120, 0, 6),
    i = Math.min(5, Math.floor(t)),
    p = t - i,
    s = i % 2 ? -1 : 1,
    a = [34, -43, 39, -32, 41, -37][i];
  let x = a * sin(PI * p) ** 2,
    y =
      80 - 0.34 * d + (d < -80 ? 4 * sin(t * PI) ** 2 : 0.0048 * (d + 80) ** 2);
  return {
    x: x + u,
    y: y + 0.046 * u * u + 0.24 * u * s * sin(PI * p) ** 2,
    goal: -s * 3 * sin(PI * p) ** 2,
    i,
  };
}
export function sector(i, seed) {
  let z = (i + 1) * 731 + seed,
    r = () => (z = (Math.imul(z, 1664525) + 1013904223) >>> 0) / 4294967296,
    list = [];
  function add(k, x, d, y, w, h, b = 0) {
    list.push({ k, x, d, y, w, h, b });
  }
  let D = i * 300;
  for (let j = 0; j < 34; j++) {
    let x = Math.floor(r() * 17 - 8) * 23,
      d = D + Math.floor(j / 3) * 26;
    if (
      abs(x + 92) < 12 ||
      x === 69 ||
      list.some((o) => o.x === x && o.d === d)
    )
      continue;
    let city = abs(x) < 65 && D >= 300,
      tree = !city && r() < 0.67;
    let h = tree ? 10 : city ? 20 + r() * min(135, 35 + D / 15) : 9;
    add(tree ? "pine" : "house", x, d, h / 2, tree ? 5 : 15, h);
  }
  if (i >= 0) {
    if (i % 2 === 0)
      add("wind", i === 0 ? -49 : -92 + 15 * sin(i), D + 145, 90, 30, 180);
    if (i % 2) add("pad", 69, D + 135, 18, 21, 36);
    add(i % 2 ? "crane" : "mill", i % 2 ? 34 : -135, D + 245, 32, 2, 64);
    add("balloon", r() * 120 - 60, D + 90, 62 + r() * 90, 20, 24);
    add(i % 3 ? "drone" : "bird", 0, D + 210, 45 + r() * 80, 9, 3);
  }
  return list;
}
export function start() {
  return {
    d: -800,
    v: 25,
    y: 352,
    x: 0,
    u: 0,
    l: 0,
    w: 0,
    t: 0,
    flow: 0,
    grades: [],
    err: 0,
    n: 0,
    near: 0,
    bounces: 0,
    boost: 0,
    trace: [],
    ticks: 0,
  };
}
export function action(g) {
  if (g.d < 0) {
    if (g.d > -80 && g.jump == null)
      g.jump = clamp(1 - abs(g.d + 11) / 30, 0, 1);
  } else if (g.flow >= 100) {
    g.flow = 0;
    g.boost = 1.35;
  }
}
export const pos = (o, t) =>
  o.x + (["drone", "bird"].includes(o.k) ? 52 * sin(t * 0.8) : 0);
export function step(g, steer, pitch, objects, event = () => {}) {
  if (g.end) return;
  g.t += dt;
  if (g.ticks++ % 12 === 0) g.trace.push([g.x, g.y, g.d]);
  const flow = (n) => (g.flow = clamp(g.flow + n, 0, 100)),
    prev = g.d,
    oldY = g.y;
  if (prev < 0) {
    let a = track(prev),
      wall = abs(g.u) > 5.85;
    g.l += (steer * 13 - g.l) * dt * 6;
    g.u = clamp(g.u + dt * g.l, -6, 6);
    let error = abs(g.u - a.goal);
    g.v = clamp(
      g.v +
        dt *
          (9.81 * (a.y - track(prev + 1).y) -
            0.00038 * g.v * g.v -
            0.49 * error -
            (wall ? 11 : 0)),
      19,
      85,
    );
    g.d = min(0, prev + (dt * g.v) / Math.hypot(1, track(prev + 1).x - a.x));
    let b = track(g.d, g.u);
    g.x = b.x;
    g.y = b.y + 0.65;
    g.err += error + abs(g.l) * 0.035 + (wall ? 4 : 0);
    g.n++;
    if (g.d >= -680 + 120 * g.grades.length && g.grades.length < 6) {
      let e = g.err / g.n,
        q = e < 0.85 ? 3 : e < 1.38 ? 2 : e < 2.55 ? 1 : 0;
      g.grades.push(q);
      g.err = g.n = 0;
      g.v += q * 1.1;
      flow([0, 5, 16, 20][q]);
      event(q);
    }
    if (!g.d) {
      g.exit = g.v;
      g.w = g.v * (0.21 + 0.23 * (g.jump || 0));
      g.v *= 0.96 + 0.08 * (g.jump || 0);
      event("launch");
    }
    return;
  }
  g.l += (steer * 0.48 - g.l) * dt * 3;
  g.boost = max(0, g.boost - dt);
  let lift = clamp((g.v - 17) / 20, 0, 1);
  g.stall = lift < 0.65 && pitch > 0.2;
  let target = -4.5 - 12 * (1 - lift) + pitch * (pitch > 0 ? 18 * lift : 25);
  g.w += (target - g.w) * dt * 1.35;
  // Exchange height for kinetic energy, then subtract drag.
  let drag =
    0.8 + 0.00034 * g.v * g.v + abs(g.l) * 1.6 + 0.5 * abs(pitch) + g.d / 3500;
  g.v = clamp(
    g.v + dt * ((g.boost ? 20 : 0) - drag - (9.81 * g.w) / max(18, g.v)),
    12,
    100,
  );
  g.y += dt * g.w;
  g.x = clamp(g.x + g.l * g.v * dt, -180, 180);
  g.d += dt * g.v * Math.sqrt(1 - g.l * g.l);
  for (let o of objects) {
    if (o.done || abs(o.d - g.d) > o.w / 2 + 6) continue;
    let dx = abs(g.x - pos(o, g.t)) - o.w / 2,
      dz = abs(g.d - o.d) - o.w / 2,
      dy = abs(g.y - o.y) - o.h / 2;
    if (o.k === "mill" || o.k === "crane") {
      let theta = o.k === "mill" ? g.t * 0.9 : 0,
        X = g.x - o.x,
        Y = g.y - 64;
      let along = clamp(
        X * cos(theta) + Y * sin(theta),
        o.k === "mill" ? -18 : -12.5,
        o.k === "mill" ? 18 : 12.5,
      );
      if (
        Math.hypot(
          X - along * cos(theta),
          Y - along * sin(theta),
          g.d - o.d + 1,
        ) < 1.9
      ) {
        g.end = o.k;
        break;
      }
    }
    if (o.k === "wind") {
      if (max(dx, dz, dy) < 0) {
        o.done = true;
        g.w += 36;
        g.v += 5;
        event("wind");
      }
      continue;
    }
    let gap = Math.hypot(max(0, dx), max(0, dy), max(0, dz));
    o.gap = min(o.gap ?? 100, gap);
    if (gap < 0.85) {
      o.done = true;
      if (o.k === "pad" && oldY >= 36 && g.w < 0) {
        g.w = min(36, 12 + g.v * 0.2 - g.w * 0.45);
        g.v += 6;
        g.bounces++;
        flow(24);
        event("bounce");
      } else if (
        o.k === "drone" ||
        o.k === "bird" ||
        (gap > 0.5 && min(dx, dy, dz) > -2)
      ) {
        g.v *= 0.71;
        flow(-35);
        event("hit");
      } else {
        g.end = o.k;
        break;
      }
    } else if (g.d > o.d + o.w / 2 + 3 && o.gap < 3) {
      o.done = true;
      g.near++;
      flow(14);
      g.v += 3;
      event("near");
    }
  }
  if (g.y <= 0.8) g.end = "ground";
}
