import assert from "node:assert/strict";
import { start, step, action, track, sector } from "./sim.mjs";
function run(skill, world, pitch = 0) {
  let g = start();
  while (!g.end && g.t < 180) {
    if (skill && g.d > -11 && g.d < 0) action(g);
    step(
      g,
      skill && g.d < 0 ? Math.tanh((track(g.d + 9).goal - g.u) * 0.6) : 0,
      pitch,
      world,
    );
  }
  assert(g.end);
  console.log(g.exit, g.d, g.t, g.end);
  return g;
}
let a = run(false, []),
  b = run(true, []);
assert(b.exit > a.exit && b.d > a.d && b.grades.every((q) => q === 3));
run(false, [], 1);
run(false, [], -1);
for (let skill of [false, true])
  run(skill, Array.from({ length: 8 }, (_, i) => sector(i, 42)).flat());
assert.deepEqual(sector(5, 42), sector(5, 42));
for (let k of ["pad", "wind", "drone", "house", "near"]) {
  let g = { ...start(), v: 95, d: 0, y: 37, w: -10 };
  let o = {
    k: k === "near" ? "house" : k,
    x: k === "near" ? 12 : 0,
    d: 10,
    y: 18,
    w: 20,
    h: 36,
  };
  for (let i = 0; i < 80; i++) step(g, 0, 0, [o]);
  if (k === "pad") assert.equal(g.bounces, 1);
  if (k === "near") assert.equal(g.near, 1);
  if (k === "wind") assert(g.y > 37);
  if (k === "house") assert.equal(g.end, k);
}
