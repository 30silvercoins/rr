import * as THREE from "three";

export function cabinet(el, names, fields, open, file) {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  el.append(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200);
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
    const d = new THREE.Group(), loose = new THREE.Group(); d.add(loose); d.position.set(0, 2.5 - i * 2.5, .9); d.userData = { name, i };
    box(4.05, 2.3, .22, face, 0, 0, 2.15, d);
    for (const x of [-1.93, 1.93]) { box(.06, 1.1, 3.9, shell, x, -.55, .1, d); box(.1, .14, 3.9, metal, x * 1.02, -.35, .1, d); }
    box(3.8, .06, 3.9, shell, 0, -1.08, .1, d);
    for (let k = 0; k < 12; k++) {
      const z = 1.85 - k * .3;
      box(3.6, 1.7, .05, manila, 0, -.22, z, loose);
      if (k % 2) box(1.1, .36, .06, k % 3 ? red : metal, ((k % 3) - 1) * 1.1, .8, z, loose);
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
    const n = fields[i].length;
    const files = fields[i].map((field, k) => {
      const g = new THREE.Group(), x = k % 2 ? .92 : -.92, s = new THREE.Shape();
      s.moveTo(-1.85, 0); s.lineTo(1.85, 0); s.lineTo(1.85, 1.3); s.lineTo(x + .87, 1.3);
      s.bezierCurveTo(x + .74, 1.3, x + .8, 1.74, x + .64, 1.74); s.lineTo(x - .64, 1.74);
      s.bezierCurveTo(x - .8, 1.74, x - .74, 1.3, x - .87, 1.3); s.lineTo(-1.85, 1.3); s.closePath();
      const skin = new THREE.MeshBasicMaterial({ color: "#f6efd9", polygonOffset: true, polygonOffsetFactor: 1 });
      const sheet = new THREE.Mesh(new THREE.ShapeGeometry(s), skin);
      g.add(sheet, new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(s.getPoints(10)), ink));
      const cv = document.createElement("canvas"); cv.width = 640; cv.height = 160;
      const q = cv.getContext("2d"); q.fillStyle = "#fff"; q.textBaseline = "middle"; q.font = "bold 50px 'Courier Prime', monospace";
      q.fillText((i + 1) * 100 + k + 1, 8, 82); q.textAlign = "right"; q.fillText(field, 632, 82, 500);
      const map = new THREE.CanvasTexture(cv); map.anisotropy = 8;
      const words = new THREE.MeshBasicMaterial({ map, transparent: true, color: "#111" });
      const text = new THREE.Mesh(new THREE.PlaneGeometry(1.36, .34), words); text.position.set(x, 1.5, .01); g.add(text);
      for (const o of [sheet, text]) o.userData = { file: field, g };
      g.userData = { skin, words };
      g.position.set(0, -1.03, -.9 + k * Math.min(.42, 2.9 / (n - 1))); g.rotation.x = -.6; g.visible = false; d.add(g); return g;
    });
    Object.assign(d.userData, { files, loose });
    scene.add(d); return d;
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .2, color: "#3a4a60" }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -4.56; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight("#fffaf0", "#7c8a86", 2.2));
  const sun = new THREE.DirectionalLight("#fff3da", 1.4); sun.position.set(4, 12, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); scene.add(sun);

  const ray = new THREE.Raycaster(), m = new THREE.Vector2(); let hot, hotFile, picked, down, moved = 0;
  let az = -.6, elev = .45; const born = performance.now();
  const now = { az, el: elev, dist: 30, t: new THREE.Vector3(0, -.3, 1) }, t = new THREE.Vector3();
  const hit = e => {
    const b = r.domElement.getBoundingClientRect();
    m.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(m, cam);
    if (picked) return ray.intersectObjects(picked.userData.files, true).find(h => h.object.userData.file)?.object.userData;
    let o = ray.intersectObjects(drawers, true).find(h => h.object.isMesh && !h.object.userData.file)?.object;
    while (o && !o.userData.name) o = o.parent;
    return o;
  };
  const cv = r.domElement; cv.style.touchAction = "pan-y";
  cv.onpointerdown = e => { down = [e.clientX, e.clientY]; moved = 0; };
  cv.onpointermove = e => {
    if (down && !picked) {
      const dx = e.clientX - down[0], dy = e.clientY - down[1]; moved += Math.abs(dx) + Math.abs(dy); down = [e.clientX, e.clientY];
      az = Math.max(-1.5, Math.min(1.5, az - dx * .008)); elev = Math.max(.1, Math.min(1.1, elev + dy * .006));
    }
    const h = hit(e); hot = picked ? null : h; hotFile = picked ? h?.g : null;
    cv.style.cursor = h ? "pointer" : picked ? "" : "grab"; cv.title = h ? h.file || "Open " + h.name : "";
  };
  cv.onpointercancel = () => down = null;
  cv.onpointerleave = () => { down = null; hot = hotFile = null; };
  cv.onpointerup = e => { down = null; if (moved > 8) return; const h = hit(e); if (h) picked ? file(h.file) : open(h.userData.i); };
  r.setAnimationLoop(time => {
    if (!el.offsetParent) return;
    const k = calm ? 1 : .1, a = cam.aspect, age = (time - born) / 1000;
    for (const d of drawers) {
      const on = d === picked, invite = !calm && !picked && age < 3 && Math.sin(Math.max(0, Math.min(1, age - 1 - d.userData.i * .3)) * Math.PI);
      const goal = on ? 4.4 : picked ? 0 : d === hot ? 1.5 : .9 + invite * .8;
      d.position.z += (goal - d.position.z) * k; d.userData.loose.visible = !on;
      for (const g of d.userData.files) {
        g.visible = on; const lit = g === hotFile;
        g.position.y += ((lit ? -.82 : -1.03) - g.position.y) * .2;
        g.userData.skin.color.set(lit ? "#111111" : "#f6efd9"); g.userData.words.color.set(lit ? "#ffffff" : "#111111");
      }
    }
    if (picked) t.set(0, picked.position.y - .4, 4.3); else t.set(0, -.3, 1);
    const half = picked ? Math.max(2.4, 2.15 / a) : Math.max(5.9, 4.4 / a);
    now.t.lerp(t, k); now.az += ((picked ? 0 : az) - now.az) * k; now.el += ((picked ? .98 : elev) - now.el) * k; now.dist += (half / .268 - now.dist) * k;
    cam.position.set(Math.sin(now.az) * Math.cos(now.el), Math.sin(now.el), Math.cos(now.az) * Math.cos(now.el)).multiplyScalar(now.dist).add(now.t);
    cam.lookAt(now.t); r.render(scene, cam);
  });
  new ResizeObserver(() => {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    cam.aspect = w / h; cam.updateProjectionMatrix(); r.setSize(w, h);
  }).observe(el);
  return i => { picked = drawers[i] || null; hot = hotFile = null; };
}
