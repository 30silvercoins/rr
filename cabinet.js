import * as THREE from "three";

export function cabinet(el, names, open) {
  const W = el.clientWidth, H = el.clientHeight, small = W < 700;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.setSize(W, H);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; el.append(r.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, W / H, .1, 100);
  const dist = 19;

  // procedural grain, reused for surface relief and roughness
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d"); g.fillStyle = "#aaa"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${i % 2 ? "0,0,0" : "255,255,255"},${Math.random() * .2})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 40, 1); }
  const grain = new THREE.CanvasTexture(c);
  const mat = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, roughnessMap: grain, bumpMap: grain, bumpScale: .8 });
  const steel = mat("#8e998a", .6, .55), face = mat("#a3ad9c", .55, .5), dark = mat("#23292a", .7, .6), chrome = mat("#d5d8d4", .25, 1);
  const manila = mat("#dcc47f", 1), red = mat("#b5251d", .85), floor = new THREE.ShadowMaterial({ opacity: .18 });
  const box = (w, h, d, m, x, y, z, to = scene) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o;
  };
  box(40, .2, 30, floor, 0, -4.55, 0);
  box(4.3, .6, 4, dark, 0, -4.15, 0);
  box(.15, 7.6, 4.1, steel, -2.15, -.05, 0); box(.15, 7.6, 4.1, steel, 2.15, -.05, 0);
  box(4.3, 7.6, .15, steel, 0, -.05, -2); box(4.45, .25, 4.2, steel, 0, 3.85, 0);
  for (const y of [-3.8, -1.3, 1.2]) box(4.3, .1, 4.1, dark, 0, y, 0);
  box(.06, .5, .4, chrome, -2.25, 2.4, 1);

  const drawers = names.map((name, i) => {
    const d = new THREE.Group(); d.position.y = 2.45 - i * 2.5; d.userData = { name, i };
    box(4.05, 2.35, .2, face, 0, 0, 2.1, d);
    for (const x of [-1.95, 1.95]) box(.08, 1.4, 3.8, steel, x, -.4, .1, d);
    box(3.9, .08, 3.8, steel, 0, -1.08, .1, d);
    for (let k = 0; k < 14; k++) {
      const z = 1.8 - k * .25;
      box(3.7, 1.7, .04, manila, 0, -.2, z, d);
      box(.9, .3, .04, k % 3 ? manila : red, ((k % 4) - 1.5) * .85, .78, z, d);
    }
    const l = document.createElement("canvas"); l.width = 512; l.height = 160;
    const t = l.getContext("2d"); t.fillStyle = "#eee5ca"; t.fillRect(0, 0, 512, 160);
    t.fillStyle = "#1c1a16"; t.textAlign = "center"; t.font = "bold 58px 'Courier Prime', monospace";
    t.fillText(name.toUpperCase(), 256, 78, 480); t.font = "30px monospace"; t.fillText("DRAWER 0" + (i + 1) + "", 256, 130);
    const tex = new THREE.CanvasTexture(l); tex.colorSpace = THREE.SRGBColorSpace;
    box(1.9, .68, .06, chrome, 0, .45, 2.23, d);
    d.userData.lamp = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: "#ffd9a0", emissiveIntensity: 0, roughness: .9 });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.76, .55), d.userData.lamp); plate.position.set(0, .45, 2.27); d.add(plate);
    const curve = new THREE.CatmullRomCurve3([[-.75, -.25, 2.2], [-.65, -.35, 2.55], [.65, -.35, 2.55], [.75, -.25, 2.2]].map(p => new THREE.Vector3(...p)));
    const h = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .09, 12), chrome); h.castShadow = true; d.add(h);
    scene.add(d); return d;
  });

  scene.add(new THREE.HemisphereLight("#fff4dc", "#3a3428", 1.3));
  const sun = new THREE.DirectionalLight("#fff0d0", 2.6); sun.position.set(-7, 10, 12);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8 }); scene.add(sun);
  const rim = new THREE.DirectionalLight("#7fd8cc", 1.5); rim.position.set(9, 3, -5); scene.add(rim);

  const ray = new THREE.Raycaster(), m = new THREE.Vector2(); let hot, picked, px = 0, py = 0;
  const pick = e => {
    const b = r.domElement.getBoundingClientRect();
    m.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    ray.setFromCamera(m, cam);
    let o = ray.intersectObjects(drawers, true)[0]?.object;
    while (o && !o.userData.name) o = o.parent;
    return o;
  };
  r.domElement.onpointermove = e => { hot = pick(e); r.domElement.style.cursor = hot ? "pointer" : ""; r.domElement.title = hot ? "Open " + hot.userData.name : ""; px = m.x; py = m.y; };
  r.domElement.onclick = e => { const d = pick(e); if (!d) return; picked = d; open(d.userData.i); };
  r.setAnimationLoop(() => {
    if (!el.offsetParent) return;
    for (const d of drawers) {
      const goal = d === picked ? 2.8 : d === hot ? .45 : 0;
      d.position.z += (goal - d.position.z) * (calm ? 1 : .1);
      d.userData.lamp.emissiveIntensity = d === hot || d === picked ? .35 : 0;
    }
    const a = calm ? .55 : .55 + px * .08;
    cam.position.set(Math.sin(a) * dist, 7 + 0, Math.cos(a) * dist); cam.lookAt(0, -.4, .8);
    r.render(scene, cam);
  });
  new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; cam.aspect = w / h; cam.zoom = Math.min(1, cam.aspect / .8); cam.updateProjectionMatrix(); r.setSize(w, h); }).observe(el);
  return i => { picked = drawers[i] || null; };
}
