import * as THREE from "three";

export function cabinet(el, names, open) {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  el.append(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 100);
  cam.position.set(-13, 12, 18); cam.lookAt(0, -.3, 1);
  const mat = c => new THREE.MeshLambertMaterial({ color: c });
  const shell = mat("#b9c0ae"), face = mat("#c8cdbb"), dark = mat("#2f4245"), metal = mat("#dfe3dc"), manila = mat("#ecd590"), red = mat("#c62f22");
  const ink = new THREE.LineBasicMaterial({ color: "#2b2a26" });
  const add = (geo, m, x, y, z, to = scene) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
    o.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), ink)); to.add(o); return o;
  };
  const box = (w, h, d, m, x, y, z, to) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, to);
  box(4.3, .7, 4, dark, 0, -4.2, 0);
  box(.15, 7.7, 4.1, shell, -2.15, 0, 0); box(.15, 7.7, 4.1, shell, 2.15, 0, 0);
  box(4.3, 7.7, .1, shell, 0, 0, -2); box(4.45, .25, 4.2, shell, 0, 3.95, 0);
  box(1.8, .03, 1.6, face, .7, 4.1, .6); box(1.6, .08, .15, metal, .7, 4.14, 1.6);
  box(.1, .5, .42, metal, -2.27, 2.5, .9);
  for (const y of [-.6, -1.6]) box(.05, .12, .12, dark, -2.24, y, .2);

  const drawers = names.map((name, i) => {
    const d = new THREE.Group(); d.position.set(0, 2.5 - i * 2.5, .9); d.userData = { name, i };
    box(4.05, 2.3, .22, face, 0, 0, 2.15, d);
    for (const x of [-1.93, 1.93]) { box(.06, 1.1, 3.9, shell, x, -.55, .1, d); box(.1, .14, 3.9, metal, x * 1.02, -.35, .1, d); }
    box(3.8, .06, 3.9, shell, 0, -1.08, .1, d);
    for (let k = 0; k < 12; k++) {
      const z = 1.85 - k * .3;
      box(3.6, 1.7, .05, manila, 0, -.22, z, d);
      if (k % 2) box(1.1, .36, .06, k % 3 ? red : metal, ((k % 3) - 1) * 1.1, .8, z, d);
    }
    const c = document.createElement("canvas"); c.width = 512; c.height = 128;
    const t = c.getContext("2d"); t.fillStyle = "#f3ead0"; t.fillRect(0, 0, 512, 128);
    t.fillStyle = "#1c1a16"; t.textAlign = "center"; t.textBaseline = "middle"; t.font = "bold 62px 'Courier Prime', monospace";
    t.fillText(name.toUpperCase(), 256, 68, 490);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    box(2.7, .78, .06, metal, 0, .45, 2.29, d);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .62), new THREE.MeshBasicMaterial({ map })); label.position.set(0, .45, 2.33); d.add(label);
    const curve = new THREE.CatmullRomCurve3([[-.8, -.3, 2.25], [-.65, -.45, 2.62], [.65, -.45, 2.62], [.8, -.3, 2.25]].map(p => new THREE.Vector3(...p)), false, "catmullrom", .2);
    add(new THREE.TubeGeometry(curve, 40, .1, 10), metal, 0, 0, 0, d);
    scene.add(d); return d;
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .2, color: "#3a4a60" }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -4.56; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight("#fffaf0", "#7c8a86", 2.2));
  const sun = new THREE.DirectionalLight("#fff3da", 1.4); sun.position.set(4, 12, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); scene.add(sun);

  const ray = new THREE.Raycaster(), m = new THREE.Vector2(); let hot, picked;
  const pick = e => {
    const b = r.domElement.getBoundingClientRect();
    m.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(m, cam);
    let o = ray.intersectObjects(drawers, true).find(h => h.object.isMesh)?.object;
    while (o && !o.userData.name) o = o.parent;
    return o;
  };
  r.domElement.onpointermove = e => { hot = pick(e); r.domElement.style.cursor = hot ? "pointer" : ""; r.domElement.title = hot ? "Open " + hot.userData.name : ""; };
  r.domElement.onpointerleave = () => hot = null;
  r.domElement.onclick = e => { const d = pick(e); if (d) open(d.userData.i); };
  r.setAnimationLoop(() => {
    if (!el.offsetParent) return;
    for (const d of drawers) { const goal = d === picked ? 3.1 : d === hot ? 1.45 : .9; d.position.z += (goal - d.position.z) * (calm ? 1 : .12); }
    r.render(scene, cam);
  });
  new ResizeObserver(() => {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    const half = Math.max(5.7, 4.6 * h / w);
    Object.assign(cam, { left: -half * w / h, right: half * w / h, top: half, bottom: -half }); cam.updateProjectionMatrix(); r.setSize(w, h);
  }).observe(el);
  return i => { picked = drawers[i] || null; };
}
