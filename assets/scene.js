// Cashelock site scene: two procedural phones (Android and iPhone) that follow the scroll.
// three.js is served from this repository; the page makes no third-party requests.
import * as THREE from "./vendor/three.module.min.js";

const canvas = document.getElementById("scene");
const stops = [...document.querySelectorAll("[data-pose]")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const base = new URL("./shots/", import.meta.url).href;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
} catch (error) {
  document.documentElement.classList.add("no-webgl");
}

if (renderer) start();

function start() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const FOV = 30;
  const DIST = 10;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  camera.position.z = DIST;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2140, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(3, 5, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa78bfa, 3.2);
  rim.position.set(-5, 1, -4);
  scene.add(rim);
  const fill = new THREE.PointLight(0x7c3aed, 30, 20);
  fill.position.set(-3, -2, 4);
  scene.add(fill);

  // Textures
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const cache = new Map();
  function shot(mode, name) {
    const id = `${mode}-${name}`;
    if (!cache.has(id)) {
      const texture = loader.load(`${base}${id}.webp`);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = maxAniso;
      cache.set(id, texture);
    }
    return cache.get(id);
  }

  function roundedRect(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function flatShape(w, h, r) {
    const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 24);
    const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    return g;
  }

  const W = 1, H = 1.93, D = 0.085, BEVEL = 0.014;

  function buildPhone(kind) {
    const ios = kind === "ios";
    const group = new THREE.Group();
    const radius = ios ? 0.165 : 0.115;
    const frame = new THREE.MeshStandardMaterial({ color: ios ? 0xb7b1a6 : 0x2b2932, metalness: 0.55, roughness: ios ? 0.32 : 0.42 });
    const black = new THREE.MeshBasicMaterial({ color: 0x050506 });

    const bodyGeo = new THREE.ExtrudeGeometry(roundedRect(W, H, radius), { depth: D, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 4, curveSegments: 28 });
    bodyGeo.translate(0, 0, -D / 2);
    group.add(new THREE.Mesh(bodyGeo, frame));

    const front = D / 2 + BEVEL;
    const bezel = new THREE.Mesh(flatShape(W - 0.012, H - 0.012, radius - 0.004), black);
    bezel.position.z = front + 0.0008;
    group.add(bezel);

    const screenMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const screen = new THREE.Mesh(flatShape(W - 0.07, H - 0.07, radius - 0.03), screenMat);
    screen.position.z = front + 0.0016;
    group.add(screen);

    const cut = ios
      ? new THREE.Mesh(flatShape(0.27, 0.074, 0.037), black)
      : new THREE.Mesh(new THREE.CircleGeometry(0.019, 32), black);
    cut.position.set(0, H / 2 - (ios ? 0.095 : 0.078), front + 0.0024);
    group.add(cut);

    // Side buttons
    const button = (y, h, side) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, h, 0.028), frame);
      m.position.set(side * (W / 2 + BEVEL + 0.003), y, 0);
      group.add(m);
    };
    button(0.36, 0.2, 1);
    if (ios) { button(0.44, 0.13, -1); button(0.25, 0.13, -1); button(0.62, 0.06, -1); } else { button(0.62, 0.26, 1); }

    // Back: camera module
    const back = -(D / 2 + BEVEL);
    const bumpMat = new THREE.MeshStandardMaterial({ color: ios ? 0xa9a399 : 0x1d1b23, metalness: 0.5, roughness: 0.3 });
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x08080c, metalness: 0.9, roughness: 0.12 });
    const ringMat = new THREE.MeshStandardMaterial({ color: ios ? 0x8d877d : 0x3a3744, metalness: 0.8, roughness: 0.25 });
    const bumpW = ios ? 0.44 : 0.26, bumpH = ios ? 0.44 : 0.6;
    const bump = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRect(bumpW, bumpH, ios ? 0.12 : 0.11), { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 16 }), bumpMat);
    const bx = W / 2 - bumpW / 2 - 0.07, by = H / 2 - bumpH / 2 - 0.07;
    bump.rotation.y = Math.PI;
    bump.position.set(-bx, by, back);
    group.add(bump);
    const lenses = ios ? [[-0.1, 0.1], [-0.1, -0.1], [0.1, 0]] : [[0, 0.18], [0, 0], [0, -0.18]];
    for (const [lx, ly] of lenses) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.016, 32), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-bx + lx, by + ly, back - 0.034);
      group.add(ring);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 32), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(-bx + lx, by + ly, back - 0.036);
      group.add(lens);
    }

    scene.add(group);
    return { group, screenMat, mode: ios ? "dark" : "light", spinDir: ios ? -1 : 1, cur: null, shotId: "", drag: 0, dragV: 0 };
  }

  const phones = [buildPhone("android"), buildPhone("ios")];

  // Poses: x and y are fractions of the viewport, z is world depth, s is a scale factor.
  function poses(name, narrow) {
    if (narrow) {
      const table = {
        hero: [{ x: -0.08, y: 0.17, z: 0, rx: 0.1, ry: -0.42, rz: 0.04, s: 0.62 }, { x: 0.24, y: 0.14, z: -1.6, rx: 0.06, ry: -0.2, rz: -0.07, s: 0.62 }],
        right: [{ x: 0, y: 0.19, z: 0, rx: 0.06, ry: -0.2, rz: 0, s: 0.64 }, { x: 0.3, y: 0.16, z: -2, rx: 0.04, ry: -0.5, rz: -0.05, s: 0.6 }],
        left: [{ x: 0, y: 0.19, z: 0, rx: 0.06, ry: 0.2, rz: 0, s: 0.64 }, { x: -0.3, y: 0.16, z: -2, rx: 0.04, ry: 0.5, rz: 0.05, s: 0.6 }],
        flat: [{ x: -0.12, y: 0.22, z: 0, rx: -0.95, ry: 0, rz: 0.45, s: 0.55 }, { x: 0.2, y: 0.25, z: -1, rx: -0.95, ry: 0, rz: -0.3, s: 0.55 }],
        away: [{ x: -1.1, y: 0.2, z: 0, rx: 0, ry: 0.9, rz: 0, s: 0.6 }, { x: 1.1, y: 0.2, z: -1, rx: 0, ry: -0.9, rz: 0, s: 0.6 }],
      };
      return table[name] || table.away;
    }
    const table = {
      hero: [{ x: 0.17, y: -0.03, z: 0, rx: 0.08, ry: -0.5, rz: 0.04, s: 1 }, { x: 0.385, y: -0.06, z: -1.5, rx: 0.05, ry: -0.22, rz: -0.07, s: 1 }],
      right: [{ x: 0.2, y: -0.02, z: 0, rx: 0.04, ry: -0.3, rz: 0, s: 1.04 }, { x: 0.4, y: -0.05, z: -1.8, rx: 0.03, ry: -0.55, rz: -0.04, s: 0.96 }],
      left: [{ x: -0.2, y: -0.02, z: 0, rx: 0.04, ry: 0.3, rz: 0, s: 1.04 }, { x: -0.4, y: -0.05, z: -1.8, rx: 0.03, ry: 0.55, rz: 0.04, s: 0.96 }],
      flat: [{ x: 0.2, y: -0.04, z: 0, rx: -1.02, ry: 0, rz: 0.5, s: 0.86 }, { x: 0.37, y: 0.1, z: -0.8, rx: -1.02, ry: 0, rz: -0.32, s: 0.86 }],
      away: [{ x: 0.95, y: 0, z: 0, rx: 0, ry: -1.2, rz: 0, s: 0.9 }, { x: -0.95, y: 0, z: -1, rx: 0, ry: 1.2, rz: 0, s: 0.9 }],
    };
    return table[name] || table.away;
  }

  let vw = 1, vh = 1, viewH = 1, viewW = 1, narrow = false;
  function resize() {
    vw = innerWidth; vh = innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    viewH = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * DIST;
    viewW = viewH * camera.aspect;
    narrow = vw < 900;
  }
  addEventListener("resize", resize);
  resize();

  // Spin bookkeeping: a phone turns once between two stops that show different screens.
  const spinBase = [];
  stops.forEach((el, i) => {
    spinBase[i] = i === 0 ? 0 : spinBase[i - 1] + (el.dataset.shot && el.dataset.shot !== stops[i - 1].dataset.shot ? 1 : 0);
  });

  const pointer = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => {
    pointer.x = (e.clientX / vw) * 2 - 1;
    pointer.y = (e.clientY / vh) * 2 - 1;
    if (dragging) {
      const dx = e.clientX - dragging.lastX;
      dragging.lastX = e.clientX;
      dragging.phone.drag += dx * 0.012;
      dragging.phone.dragV = dx * 0.012 * 60;
    } else if (e.pointerType === "mouse") {
      document.documentElement.classList.toggle("can-grab", !!hit(e));
    }
  });

  // Drag a phone with the mouse to turn it. Touch keeps scrolling the page.
  const ray = new THREE.Raycaster();
  let dragging = null;
  function hit(e) {
    if (e.target.closest("a, button, input, label, iframe, .device")) return null;
    ray.setFromCamera(new THREE.Vector2((e.clientX / vw) * 2 - 1, -((e.clientY / vh) * 2 - 1)), camera);
    for (const phone of phones) if (ray.intersectObject(phone.group, true).length) return phone;
    return null;
  }
  addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const phone = hit(e);
    if (!phone) return;
    dragging = { phone, lastX: e.clientX };
    document.documentElement.classList.add("grabbing");
    e.preventDefault();
  });
  addEventListener("pointerup", () => {
    dragging = null;
    document.documentElement.classList.remove("grabbing");
  });

  const smooth = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;

  function target() {
    // Find the two stops around the middle of the viewport.
    const mid = vh / 2;
    let i = 0;
    const centers = stops.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    while (i < stops.length - 2 && centers[i + 1] < mid) i++;
    let t = (mid - centers[i]) / (centers[i + 1] - centers[i] || 1);
    t = smooth(Math.min(1, Math.max(0, t)));
    return { i, t };
  }

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;
    const { i, t } = target();
    const from = poses(stops[i].dataset.pose, narrow);
    const to = poses(stops[i + 1].dataset.pose, narrow);
    const shotEl = t < 0.5 ? stops[i] : stops[i + 1];
    const spin = reduced ? 0 : lerp(spinBase[i], spinBase[i + 1], t) * Math.PI * 2;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 7);
    const unit = (0.66 * viewH) / H;
    let visible = false;

    phones.forEach((phone, n) => {
      const a = from[n], b = to[n];
      const goal = {
        x: lerp(a.x, b.x, t) * viewW,
        y: lerp(a.y, b.y, t) * viewH,
        z: lerp(a.z, b.z, t),
        rx: lerp(a.rx, b.rx, t),
        ry: lerp(a.ry, b.ry, t) + spin * phone.spinDir,
        rz: lerp(a.rz, b.rz, t),
        s: lerp(a.s, b.s, t) * unit,
      };
      if (!phone.cur) phone.cur = { ...goal };
      const c = phone.cur;
      for (const key of Object.keys(goal)) c[key] = lerp(c[key], goal[key], k);

      if (!dragging || dragging.phone !== phone) {
        phone.drag += phone.dragV * dt;
        phone.dragV *= Math.exp(-dt * 2.5);
        phone.drag = lerp(phone.drag, 0, 1 - Math.exp(-dt * 1.6));
      }

      const bob = reduced ? 0 : Math.sin(time * 0.9 + n * 1.7) * 0.035;
      const px = reduced ? 0 : pointer.x * 0.12, py = reduced ? 0 : pointer.y * 0.07;
      phone.group.position.set(c.x, c.y + bob, c.z);
      phone.group.rotation.set(c.rx + py, c.ry + px + phone.drag, c.rz);
      phone.group.scale.setScalar(c.s);

      const name = shotEl.dataset.shot;
      if (name && phone.shotId !== name) {
        phone.shotId = name;
        phone.screenMat.map = shot(phone.mode, name);
        phone.screenMat.needsUpdate = true;
      }
      if (Math.abs(c.x) < viewW * 0.75) visible = true;
    });

    canvas.style.visibility = visible ? "visible" : "hidden";
    if (visible) renderer.render(scene, camera);
  }
  frame();
  document.documentElement.classList.add("scene-on");
}
