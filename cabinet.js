import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export function cabinet(el, names, open) {
  const W = el.clientWidth, H = el.clientHeight, small = W < 700;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const r = new THREE.WebGLRenderer({ antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.setSize(W, H);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; el.append(r.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#cfc8b6"); scene.fog = new THREE.FogExp2("#cfc8b6", .018);
  const cam = new THREE.PerspectiveCamera(32, W / H, .1, 100);
  const dist = Math.max(17, 20 / (W / H));

  // procedural grain, reused for surface relief and roughness
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d"); g.fillStyle = "#aaa"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${i % 2 ? "0,0,0" : "255,255,255"},${Math.random() * .2})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 40, 1); }
  const grain = new THREE.CanvasTexture(c);
  const mat = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, roughnessMap: grain, bumpMap: grain, bumpScale: .8 });
  const steel = mat("#58645c", .75, .55), face = mat("#6d7a70", .7, .5), brass = mat("#b89a5a", .4, .9);
  const manila = mat("#d9c48a", 1), red = mat("#a8322a", .9), wood = mat("#4a3222", .8);
  const box = (w, h, d, m, x, y, z, to = scene) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o;
  };
  box(60, .2, 30, wood, 0, -3.9, 0);
  box(13.4, 7, .2, steel, 0, 0, -1.6);
  for (let i = 0; i <= 5; i++) box(.18, 7, 3.2, steel, -6.6 + i * 2.64, 0, 0);
  for (let j = 0; j <= 3; j++) box(13.6, .2, 3.3, steel, 0, -3.4 + j * 2.27, 0);
  box(14, .35, 3.6, wood, 0, 3.6, 0);

  const drawers = names.map((name, i) => {
    const d = new THREE.Group();
    d.position.set(-5.28 + (i % 5) * 2.64, 2.27 - Math.floor(i / 5) * 2.27, 0);
    d.userData = { name, rest: i % 4 === 1 ? .7 : 0 }; d.position.z = d.userData.rest;
    box(2.36, 1.96, .18, face, 0, 0, 1.6, d);
    box(.08, 1.2, 3, steel, -1.08, -.3, 0, d); box(.08, 1.2, 3, steel, 1.08, -.3, 0, d);
    box(2.2, .08, 3, steel, 0, -.9, 0, d);
    for (let k = 0; k < 9; k++) {
      const x = ((k % 3) - 1) * .62, z = 1.25 - k * .3;
      box(2, 1.3, .05, manila, 0, -.2, z, d);
      box(.6, .24, .05, k % 4 ? manila : red, x, .55, z, d);
    }
    const l = document.createElement("canvas"); l.width = 512; l.height = 128;
    const t = l.getContext("2d"); t.fillStyle = "#eee5ca"; t.fillRect(0, 0, 512, 128);
    t.fillStyle = "#1c1a16"; t.textAlign = "center"; t.font = "bold 40px 'Courier Prime', monospace";
    t.fillText(name.toUpperCase(), 256, 62, 490); t.font = "24px monospace"; t.fillText("REF. " + String(i + 1).padStart(3, "0"), 256, 105);
    const tex = new THREE.CanvasTexture(l); tex.colorSpace = THREE.SRGBColorSpace;
    box(2.02, .55, .05, brass, 0, .35, 1.7, d);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .47), new THREE.MeshStandardMaterial({ map: tex, roughness: .9 }));
    plate.position.set(0, .35, 1.73); d.add(plate);
    const h = new THREE.Mesh(new THREE.TorusGeometry(.36, .07, 12, 32, Math.PI), brass);
    h.rotation.z = Math.PI; h.position.set(0, -.25, 1.76); h.castShadow = true; d.add(h);
    d.userData.lamp = new THREE.MeshStandardMaterial({ color: "#332", emissive: "#ffb347", emissiveIntensity: 0 });
    box(.14, .14, .08, d.userData.lamp, .9, -.7, 1.72, d);
    scene.add(d); return d;
  });

  scene.add(new THREE.HemisphereLight("#fff4dc", "#3a3428", 1.3));
  const sun = new THREE.DirectionalLight("#fff0d0", 2.6); sun.position.set(-7, 10, 12);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8 }); scene.add(sun);
  const rim = new THREE.DirectionalLight("#7fd8cc", 1.5); rim.position.set(9, 3, -5); scene.add(rim);

  const fx = new EffectComposer(r); fx.addPass(new RenderPass(scene, cam));
  if (!small) { fx.addPass(new GTAOPass(scene, cam, W, H)); fx.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), .35, .4, .92)); }
  fx.addPass(new OutputPass());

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
  r.domElement.onclick = e => { const d = pick(e); if (!d || picked) return; picked = d; setTimeout(() => { picked = null; open(d.userData.name); }, calm ? 0 : 700); };
  r.setAnimationLoop(() => {
    if (!el.offsetParent) return;
    for (const d of drawers) {
      const goal = d === picked ? 2.4 : d === hot ? d.userData.rest + .5 : d.userData.rest;
      d.position.z += (goal - d.position.z) * (calm ? 1 : .1);
      d.userData.lamp.emissiveIntensity = d === hot || d === picked ? 3 : 0;
    }
    const a = calm ? .25 : .25 + px * .22;
    cam.position.set(Math.sin(a) * dist, 3 + (calm ? 0 : py), Math.cos(a) * dist); cam.lookAt(0, -.2, 0);
    fx.render();
  });
  addEventListener("resize", () => { const w = el.clientWidth, h = el.clientHeight; if (!w) return; cam.aspect = w / h; cam.updateProjectionMatrix(); r.setSize(w, h); fx.setSize(w, h); });
}
