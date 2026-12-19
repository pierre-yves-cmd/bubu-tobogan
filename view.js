import * as T from "./three.js";
import { track, sector, pos, clamp } from "./sim.mjs";
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(64, 1, 0.1, 3100),
  renderer = new T.WebGLRenderer({ antialias: true });
document.body.prepend(renderer.domElement);
scene.fog = new T.FogExp2(0xffebce, 0.00092);
scene.add(new T.HemisphereLight(0xfffaff, 0xacc5ff, 1.75));
const sun = new T.DirectionalLight(0xffebc3, 2.1);
sun.position.set(-5, 9, 3);
scene.add(sun);
const sky = new T.Mesh(
  new T.SphereGeometry(2500, 32, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader:
      "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;void main(){vec3 n=normalize(v);float d=distance(n,normalize(vec3(.48,.16,-1.)));gl_FragColor=vec4(mix(vec3(1.,.92,.8),vec3(.11,.64,1.),smoothstep(-.13,.48,n.y))+vec3(1.,.68,.22)*(.034/max(.02,d)+step(d,.061)),1.);}`,
  }),
);
scene.add(sky);
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(0.5, 12, 9),
  cone = new T.ConeGeometry(0.5, 1, 7),
  rock = new T.DodecahedronGeometry(0.5),
  white = 0xfff8de,
  red = 0xff492b,
  dark = 0x142344,
  gold = 0xffc02b;
function part(parent, x, y, z, w, h, b, color, geo = cube) {
  let m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color, flatShading: true }),
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, b);
  parent.add(m);
  return m;
}
const hero = new T.Group();
scene.add(hero);
const cocoa = 0x391d20,
  cream = 0xfffaf7,
  round = new T.SphereGeometry(0.5, 32, 24);
function puff(parent, x, y, z, w, h, b, color = cream) {
  const m = part(parent, x, y, z, w, h, b, color, round);
  m.material.flatShading = false;
  m.material.emissive.set(color).multiplyScalar(0.17);
  return m;
}
const head = new T.Group(),
  arms = [],
  feet = [],
  eyes = [];
hero.add(head);
head.position.set(0, 1.76, 0);
puff(hero, 0, 0.68, 0, 1.23, 1.32, 1);
puff(hero, 0, 0.52, -0.5, 0.38, 0.38, 0.38);
puff(head, 0, 0, 0, 2.1, 1.76, 1.64);
for (const s of [-1, 1]) {
  puff(head, s * 0.77, 0.62, 0, 0.47, 0.47, 0.38, cocoa);
  eyes.push(puff(head, s * 0.403, -0.121, 0.755, 0.145, 0.16, 0.098, cocoa));
  puff(head, s * 0.635, -0.315, 0.574, 0.34, 0.26, 0.09, 0xff899c).rotation.set(
    0.32,
    s * 0.55,
    0,
    "YXZ",
  );
  puff(hero, s * 0.118, 1.014, 0.444, 0.31, 0.22, 0.17, cocoa).rotation.z =
    s * 0.3;
  const pivot = new T.Group();
  pivot.position.set(s * 0.48, 0.86, 0);
  hero.add(pivot);
  arms.push(pivot);
  puff(pivot, s * 0.305, 0, 0, 0.76, 0.36, 0.4);
  feet.push(puff(hero, 0.326 * s, 0.19, 0.09, 0.46, 0.45, 0.56));
}
puff(head, 0, -0.224, 0.81, 0.19, 0.24, 0.05, cocoa);
puff(head, 0, -0.244, 0.835, 0.125, 0.158, 0.024, 0xff7582);
for (const s of [-1, 1]) {
  const arc = new T.QuadraticBezierCurve3(
    new T.Vector3(0, -0.11, 0.84),
    new T.Vector3(s * 0.066, -0.207, 0.84),
    new T.Vector3(s * 0.128, -0.11, 0.827),
  );
  head.add(
    new T.Mesh(
      new T.TubeGeometry(arc, 10, 0.019, 6),
      new T.MeshBasicMaterial({ color: cocoa }),
    ),
  );
}
function pose(time, air = false) {
  const dance = time !== null,
    beat = dance ? ((time - 0.04) * Math.PI) / 0.489 : 0;
  const sway = Math.sin(beat),
    hop = Math.sin(beat * 2);
  head.rotation.z = dance ? -0.21 * sway : 0;
  head.rotation.x = air ? -1.06 : dance ? 0.09 * hop : 0;
  arms.forEach((arm, i) => {
    const s = i * 2 - 1;
    arm.rotation.z = air
      ? 0
      : dance
        ? s * (0.34 + 0.85 * Math.sin(beat + s * 1.17) + 0.25 * hop)
        : s * -0.54;
    arm.rotation.y = dance ? -s * 0.48 : 0;
    feet[i].position.y = 0.19 + (dance ? 0.27 * Math.max(0, s * sway) : 0);
    feet[i].position.z = dance ? 0.17 + 0.19 * s * sway : 0.09;
    eyes[i].scale.y = dance && Math.sin(beat * 0.5) > 0.988 ? 0.035 : 0.16;
  });
}
const stage = new T.Scene(),
  lens = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
stage.add(sun.clone(), new T.HemisphereLight(0xfffaff, 0xffd7df, 1.6));
lens.position.z = 10;
const halo = new T.Mesh(
  new T.CircleGeometry(1.95, 64),
  new T.MeshBasicMaterial({ color: 0xffdd94 }),
);
stage.add(halo);
const confetti = Array.from({ length: 74 }, (_, i) =>
  part(
    stage,
    0,
    0,
    -2,
    0.075,
    0.16,
    0.05,
    [0xff6a91, 0xfef5b5, 0x63ffe4, 0xffffff][i % 4],
  ),
);
export function celebrate(time, quiet) {
  const portrait = innerWidth <= 680 && innerHeight > 520;
  const h = portrait ? Math.max(8.7, 6100 / innerHeight) : 5.25,
    w = h * camera.aspect;
  Object.assign(lens, {
    left: -w / 2,
    right: w / 2,
    top: h / 2,
    bottom: -h / 2,
  });
  lens.updateProjectionMatrix();
  if (hero.parent !== stage) stage.add(hero);
  wings.visible = false;
  trails.forEach((m) => (m.visible = false));
  const x = portrait ? 0 : w * 0.225,
    y = portrait ? h * 0.205 : 0;
  const beat = ((time - 0.04) * Math.PI) / 0.489;
  const sway = Math.sin(beat),
    amp = quiet ? 0.22 : 1;
  pose(time);
  hero.position.set(
    x + 0.26 * sway * amp,
    y - 1.42 + 0.18 * Math.abs(sway) * amp,
    0,
  );
  hero.rotation.set(0, 0.35 * sway * amp, 0.105 * sway * amp);
  halo.position.set(x, y, -3);
  confetti.forEach((m, i) => {
    m.position.set(
      w * (((i * 0.618) % 1) - 0.5),
      h * (0.5 - ((i * 0.371 + time * (quiet ? 0.03 : 0.24)) % 1)),
      -2,
    );
    m.rotation.set(time + i, 0, i + time * 3);
  });
  stage.background = new T.Color(0x6641ab);
  renderer.render(stage, lens);
}
const wings = part(hero, 0, 0.8, 0.02, 5, 0.19, 1.2, gold, ball);
const trails = [-1, 1].map((s) =>
  part(hero, 2 * s, -2.2, 0, 0.08, 0.08, 6, 0xfffcde),
);
const ghost = part(scene, 0, 0, 0, 1.4, 2, 1.4, 0xffffff, ball);
ghost.material.transparent = true;
ghost.material.opacity = 0.34;
const shadow = part(scene, 0, 0, 0, 1.75, 0.04, 2.5, 0x0862ac, ball);
const line = part(scene, 0, 0, 0, 370, 0.8, 1, gold);
function strip(l, r, color, offset = 0) {
  let pts = [],
    colors = [];
  for (let d = -820; d <= 0; d++) {
    let a = track(d),
      c = new T.Color(color(d));
    for (let u of [l, r]) {
      let b = track(d, u ?? a.goal);
      pts.push(b.x, b.y + offset, -d);
      colors.push(c.r, c.g, c.b);
    }
  }
  let geo = new T.BufferGeometry(),
    idx = [];
  for (let i = 0; i < 1640; i += 2)
    idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  scene.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true }),
    ),
  );
}
for (let j = -10; j < 10; j++)
  strip(j * 0.8, (j + 1) * 0.8, (d) =>
    Math.abs(j + 0.5) > 9
      ? Math.floor(d / 7) % 2
        ? red
        : white
      : Math.abs(j + 0.5) > 8
        ? dark
        : d > -21 && d < -5
          ? gold
          : d % 25 === 0
            ? 0xacfaff
            : Math.abs(j + 0.5) > 6
              ? 0x008adc
              : 0x00c8ee,
  );
// Follow the racing line with a luminous ribbon.
let ribbon = [];
for (let d = -800; d <= 0; d++) {
  let a = track(d),
    b = track(d, a.goal);
  ribbon.push(new T.Vector3(b.x, b.y + 0.08, -d));
}
scene.add(
  new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(ribbon), 800, 0.17, 6),
    new T.MeshBasicMaterial({ color: 0xfaff42 }),
  ),
);
const chunks = new Map(),
  mat = new T.MeshLambertMaterial({ flatShading: true });
let seed,
  objects = [];
export function world(d, key) {
  let i = Math.floor(d / 300);
  for (let [j, m] of chunks)
    if (key !== seed || j < i - 1 || j > i + 6) {
      m.group.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        else {
          o.material?.dispose();
          if (o.geometry?.type === "TorusGeometry") o.geometry.dispose();
        }
      });
      scene.remove(m.group);
      chunks.delete(j);
    }
  seed = key;
  for (let j = i - 1; j <= i + 6; j++)
    if (!chunks.has(j)) {
      let group = new T.Group(),
        bins = new Map(),
        list = sector(j, key),
        D = j * 300;
      scene.add(group);
      chunks.set(j, { group, list });
      function put(x, y, d, w, h, b, c, geo = cube) {
        if (!bins.has(geo)) bins.set(geo, []);
        bins
          .get(geo)
          .push([
            new T.Matrix4().makeScale(w, h, b).setPosition(x, y, -d),
            new T.Color(c),
          ]);
      }
      let land = D > 4900 ? 0xda8462 : D > 2900 ? 0xffd480 : 0x91ce67;
      put(0, -2, D + 150, 2800, 4, 300, land);
      put(69, 0.04, D + 150, D > 2900 ? 74 : 31, 0.06, 300, 0x28c6de);
      put(-35, 0.05, D + 150, 9, 0.08, 300, 0x617485);
      for (let k = 0; k < 20; k++) {
        put(-35, 0.11, D + k * 15, 0.55, 0.04, 6, white);
        for (let s of [-1, 1]) {
          let x = s * (240 + (k % 5) * 96),
            d = D + 30 * Math.floor(k / 5) * 2.5;
          put(
            x,
            0.02,
            d,
            94,
            0.06,
            73,
            [0xa4db65, 0xffcf57, 0x66bc75][(k + 30 + Math.abs(j)) % 3],
          );
          if (k % 4 === 0) {
            let h = 210 + 155 * Math.sin(j + k) + (D > 4900 ? 260 : 0);
            put(
              s * (400 + k * 31),
              0,
              D + k * 18,
              510,
              h * 2,
              440,
              k % 4 ? 0x508994 : 0x5482a4,
              cone,
            );
            put(
              s * (400 + k * 31),
              h * 0.81,
              D + k * 18,
              102,
              h * 0.4,
              88,
              white,
              cone,
            );
          }
        }
      }
      for (let k = 0; k < 4; k++)
        put(
          290 * Math.sin(7 * j) + k * 28,
          390 + 70 * Math.cos(j) + 12 * Math.sin(k),
          D + 60,
          108,
          38,
          64,
          white,
          rock,
        );
      if (D < 0)
        for (let k = 0; k < 300; k += 50) {
          let d = D + k,
            a = track(d);
          put(a.x, a.y / 2 - 1, d, 3, a.y, 4, 0x395583);
        }
      for (let o of list) {
        let { x, y, d, w, h, k } = o;
        if (k === "wind") {
          for (let n = 0; n < 8; n++) {
            let ring = part(
              group,
              x,
              20 * n,
              -d,
              1,
              1,
              1,
              0x58fffd,
              new T.TorusGeometry(14, 0.55, 5, 24),
            );
            ring.rotation.x = Math.PI / 2;
            ring.material.emissive.set(0x20ffee);
            ring.userData.n = n;
          }
          continue;
        }
        if (k === "bird") {
          o.mesh = part(group, x, y, -d, 7, 0.8, 2, dark, ball);
          continue;
        }
        if (k === "crane") {
          put(x, y, d, 2, h, 2, gold);
          put(x, h, d, 25, 2, 2, gold);
          put(x - 9, h - 2, d, 5, 4, 3, dark);
          continue;
        }
        if (k === "mill") {
          put(x, y, d, 2, h, 2, white);
          o.rotor = part(group, x, h, -d + 1, 36, 2, 1, white);
          put(x, h, d - 2, 4, 4, 3, red, ball);
          continue;
        }
        if (k === "drone") {
          o.mesh = part(group, x, y, -d, 9, 3, 7, red, rock);
          continue;
        }
        put(x + 2, 0.13, d + 1, w, 0.1, w, 0x57916e);
        if (k === "pine") {
          put(x, y, d, w, h, w, 0x117b68, cone);
          continue;
        }
        if (k === "balloon") {
          put(x, y + 2, d, 20, 21, 20, red, ball);
          put(x, y + 2, d, 20.6, 9, 20.6, gold, ball);
          put(x, y - 9, d, 5, 6, 5, dark);
          continue;
        }
        put(x, y, d, w, h, w, h > 19 ? 0x487694 : white);
        put(
          x,
          h,
          d,
          w + 0.4,
          1,
          w + 0.4,
          k === "pad" ? 0xff128a : h < 19 ? red : white,
        );
        if (k === "pad") put(x, h + 0.56, d, 13, 0.2, 13, gold);
        for (let n = 4; n < h - 2; n += 6)
          put(x, n, d, w + 0.2, 2, w + 0.2, 0x95e3ff);
      }
      for (let [geo, items] of bins) {
        let batch = new T.InstancedMesh(geo, mat, items.length);
        items.forEach(([m, c], n) => {
          batch.setMatrixAt(n, m);
          batch.setColorAt(n, c);
        });
        group.add(batch);
      }
    }
  objects = [...chunks.values()].flatMap((m) => m.list);
  return objects;
}
export function reset() {
  seed = null;
}
onresize = () => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, 1500 / innerWidth));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
};
onresize();
export function render(g, menu, best, quiet) {
  let { x, y, d, v, t } = g,
    air = d >= 0,
    blend = clamp((d + 45) / 65, 0, 1),
    a = track(d),
    dx = track(d + 10).x - a.x;
  if (hero.parent !== scene) scene.add(hero);
  pose(null, air);
  hero.position.set(x, y - 0.53 + blend * 0.6, -d);
  hero.rotation.set(
    blend * 1.35 - Math.atan(g.w / v),
    -Math.atan(dx / 10),
    -g.l * (air ? 1 : 0.036),
    "YXZ",
  );
  if (menu) hero.rotation.set(-0.6, -0.21, 0.06, "YXZ");
  else hero.rotation.y += Math.PI;
  wings.visible = air;
  wings.scale.x = 5 * blend;
  for (let trail of trails) {
    trail.visible = air && !quiet;
    trail.position.y = g.boost ? -7.7 : -1.7;
    trail.rotation.x = Math.PI / 2;
    trail.scale.z = g.boost ? 17 : 5;
  }
  shadow.visible = !air;
  shadow.position.set(x, y - 0.53, -d);
  shadow.rotation.x = -0.31;
  let p = best.trace?.[Math.floor(t * 10)];
  ghost.visible = !!p && !menu;
  if (p) ghost.position.set(p[0], p[1] + 0.5, -p[2]);
  line.visible = !!best.score && air;
  line.position.set(0, y, -best.score);
  for (let o of objects) {
    if (o.mesh) {
      o.mesh.position.x = pos(o, t);
      if (o.k === "bird") o.mesh.rotation.z = Math.sin(t * 5) * 0.25;
    }
    if (o.rotor) o.rotor.rotation.z = t * 0.9;
  }
  for (let m of chunks.values())
    for (let c of m.group.children)
      if (c.userData.n != null)
        c.position.y = (t * 12 + c.userData.n * 20) % 160;
  let portrait = menu && camera.aspect < 1;
  let back = menu ? 7 : 7 + blend * 5;
  camera.position.set(
    x - dx * 0.53 - (menu && !portrait ? 2 : 0),
    y + (menu ? 6 : 5) + blend * 0.7,
    -d + back,
  );
  camera.lookAt(
    x + dx * 0.7 + (menu && !portrait ? -5 : 0),
    y - (portrait ? 21 : 3) + blend * (3 + g.w * 0.12),
    -d - 15,
  );
  camera.fov = (camera.aspect < 1 ? 76 : 60) + (quiet || menu ? 0 : v * 0.13);
  camera.updateProjectionMatrix();
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
}
