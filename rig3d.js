// rig3d.js — three.js scene over the quantized BP3D+Z-Anatomy model, with rig, clip player, heat map, picking.
// Requires: THREE + OrbitControls, body3d.js (window.BODY3D), muscles.js (window.MUSCLES), chains.js (window.CHAINS), rig.js (window.RIG)
(function () {
  const LAYER_COLOR = { skin: 0xe3b697, muscle: 0xb5453f, tendon: 0xefe6c8, ligament: 0x6fb6c4, bone: 0xe9dfc3, organ: 0xc9736b, nerve: 0xe8c53a, vessel: 0xc93a3a };
  const S = {
    ok: false, renderer: null, scene: null, cam: null, ctl: null,
    boneObjs: {}, meshes: [], meshMeta: [], // per mesh: {chain, color, muscle}
    clip: null, playing: false, speed: 1, t0: 0, time: 0,
    pickCb: null, heat: new Map(), sel: -1, chainHi: null,
    raf: 0, container: null,
  };
  function b64(s, T) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); }
  function decode(m) {
    const Q = b64(m.v, Int16Array), B = window.BODY3D;
    const p = new Float32Array(Q.length);
    for (let i = 0; i < Q.length; i += 3) { p[i] = Q[i] * B.q; p[i + 1] = Q[i + 1] * B.q; p[i + 2] = Q[i + 2] * B.q; }
    return p; // three.js model space
  }
  function chainOf(meshName) {
    const meta = (window.MUSCLES || []).find(x => x.n === meshName);
    if (!meta) return null;
    const e = (meta.e || meshName).toLowerCase();
    for (const c of window.CHAINS) if (c.patterns.some(p => new RegExp(p, 'i').test(e))) return c;
    return window.CHAIN_FALLBACK;
  }
  function init(container) {
    const B = window.BODY3D, R = window.RIG;
    if (!B || !window.THREE || !THREE.OrbitControls) return false;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return false; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(32, 1, 10, 20000);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 0.85));
    const dl = new THREE.DirectionalLight(0xffffff, 0.7); dl.position.set(200, 300, 400); scene.add(dl);
    S.renderer = renderer; S.scene = scene; S.cam = cam; S.container = container;
    // bones hierarchy
    const pos = Object.fromEntries(R.bones.map(b => [b.id, b.pos]));
    for (const b of R.bones) {
      const o = new THREE.Object3D();
      const p = b.parent ? pos[b.parent] : [0, 0, 0];
      o.position.set(b.pos[0] - p[0], b.pos[1] - p[1], b.pos[2] - p[2]);
      o.userData.restPos = b.pos.slice();
      if (b.parent) S.boneObjs[b.parent].add(o); else scene.add(o);
      S.boneObjs[b.id] = o;
    }
    // meshes
    B.meshes.forEach((m, i) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(decode(m), 3));
      g.setIndex(new THREE.BufferAttribute(b64(m.i, m.w === 4 ? Uint32Array : Uint16Array), 1));
      g.computeVertexNormals();
      const sk = m.l === 'skin';
      const mat = new THREE.MeshStandardMaterial({ color: LAYER_COLOR[m.l] || 0x999999, roughness: .7, metalness: .03, transparent: sk, opacity: sk ? .28 : 1, depthWrite: !sk });
      const mesh = new THREE.Mesh(g, mat);
      mesh.userData.i = i;
      const boneId = R.attach[i] || 'pelvis';
      const bp = pos[boneId];
      mesh.position.set(-bp[0], -bp[1], -bp[2]); // model space -> child of bone at joint
      S.boneObjs[boneId].add(mesh);
      S.meshes.push(mesh);
      const ch = m.l === 'muscle' ? chainOf(m.n) : null;
      S.meshMeta.push({ chain: ch, muscle: (window.MUSCLES || []).find(x => x.n === m.n) || null, layer: m.l, baseColor: mat.color.getHex() });
    });
    S.ctl = new THREE.OrbitControls(cam, renderer.domElement);
    S.ctl.enableDamping = true;
    face(1);
    // picking
    let dn = null;
    const ray = new THREE.Raycaster();
    renderer.domElement.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', e => {
      if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, cam);
      const hits = ray.intersectObjects(S.meshes.filter(m => m.visible), false);
      if (hits.length && S.pickCb) S.pickCb(hits[0].object.userData.i);
    });
    window.addEventListener('resize', size);
    size();
    S.ok = true;
    loop();
    return true;
  }
  function size() {
    const w = S.container.clientWidth, h = S.container.clientHeight;
    if (!w || !h) return;
    S.renderer.setSize(w, h, false);
    S.cam.aspect = w / h; S.cam.updateProjectionMatrix();
  }
  function face(s) { if (!S.ok) return;
    const B = window.BODY3D;
    S.cam.position.set(0, B.h * 0.02, s * B.h * 1.35);
    S.ctl.target.set(0, 0, 0); S.ctl.update();
  }
  function setView(v) { if (!S.ok) return;
    const B = window.BODY3D, h = B.h;
    if (v === 'front') S.cam.position.set(0, h * .05, h * 1.35);
    if (v === 'back') S.cam.position.set(0, h * .05, -h * 1.35);
    if (v === 'side') S.cam.position.set(h * 1.2, h * .05, 0);
    if (v === 'three4') S.cam.position.set(h * .8, h * .5, h * .95);
    S.ctl.target.set(0, 0, 0); S.ctl.update();
  }
  function setLayers(set) { if (!S.ok) return;
    S.meshes.forEach((m, i) => { m.visible = set.has(S.meshMeta[i].layer); });
  }
  function applyHeat() { if (!S.ok) return;
    S.meshes.forEach((m, i) => {
      const meta = S.meshMeta[i];
      const a = S.heat.get(i) || 0;
      const mat = m.material;
      if (meta.chain && a > 0.02) {
        const c = new THREE.Color(meta.chain.color);
        mat.emissive.copy(c).multiplyScalar(a * 0.9);
        mat.color.copy(c).lerp(new THREE.Color(meta.baseColor), 0.35);
      } else {
        mat.emissive.setHex(0);
        mat.color.setHex(meta.baseColor);
      }
      if (S.sel === i) { mat.emissive.setHex(0x0c8f9d); mat.emissiveIntensity = 1; }
      if (S.chainHi && meta.chain && meta.chain.id === S.chainHi) {
        mat.emissive.set(meta.chain.color); mat.emissiveIntensity = 0.55;
      }
      if (S.felt && S.felt.has(i)) { mat.emissive.setHex(0xffffff); mat.emissiveIntensity = 0.9; }
    });
  }
  function setHeat(map) { S.heat = map; applyHeat(); }
  function clearHeat() { S.heat.clear(); S.chainHi = null; applyHeat(); }
  function highlightChain(id) { S.chainHi = id; applyHeat(); }
  function select(i) { S.sel = i; applyHeat(); }
  // clip player
  function loadClip(clip) { S.clip = clip; S.time = 0; S.t0 = performance.now(); }
  function play() { S.playing = true; S.t0 = performance.now() - S.time * 1000; }
  function pause() { S.playing = false; }
  function setSpeed(x) { if (S.playing) { S.time = (performance.now() - S.t0) / 1000; S.t0 = performance.now(); } S.speed = x; }
  function sampleClip() { if (!S.ok) return;
    if (!S.clip) return;
    const c = S.clip, ph = ((S.time * S.speed) % c.duration + c.duration) % c.duration;
    for (const b in c.tracks) {
      const o = S.boneObjs[b]; if (!o) continue;
      const tr = c.tracks[b], ts = tr.t, qs = tr.q;
      let k = 0; while (k < ts.length - 2 && ts[k + 1] < ph / c.duration * (ts[ts.length - 1] || 1)) k++;
      // normalize phase: times are fractions 0..1 of duration in our clips
      const p = ph / c.duration;
      k = 0; while (k < ts.length - 2 && ts[k + 1] < p) k++;
      const t0 = ts[k], t1 = ts[k + 1] || t0 + 1, f = t1 > t0 ? Math.min(1, Math.max(0, (p - t0) / (t1 - t0))) : 0;
      const q = new THREE.Quaternion().setFromUnitVectors ? null : null;
      const qa = new THREE.Quaternion(...qs[k]), qb = new THREE.Quaternion(...qs[k + 1] || qs[k]);
      o.quaternion.copy(qa.slerp(qb, f));
    }
  }
  function applyLive() {
    if (!S.live) return;
    const a = S.live, d = x => x * Math.PI / 180 / 2;
    const set = (id, x) => { const o = S.boneObjs[id]; if (o) o.quaternion.set(Math.sin(d(x)), 0, 0, Math.cos(d(x))); };
    set('thigh.L', -a.thighFlex); set('thigh.R', -a.thighFlex);
    set('shin.L', a.thighFlex - a.shinFlex); set('shin.R', a.thighFlex - a.shinFlex);
    set('spine1', a.spineLean);
    set('upperarm.L', -a.armFlex); set('upperarm.R', -a.armFlex);
  }
  function loop() {
    S.raf = requestAnimationFrame(loop);
    if (S.playing && S.clip && !S.live) { S.time = (performance.now() - S.t0) / 1000; sampleClip(); }
    if (S.live) applyLive();
    if (S.frameCb) S.frameCb(S.clip && S.clip.duration ? (((S.time * S.speed) % S.clip.duration) + S.clip.duration) % S.clip.duration / S.clip.duration : 0);
    if (S.ctl) S.ctl.update();
    if (S.renderer) S.renderer.render(S.scene, S.cam);
  }
  window.SCENE3D = {
    init, size, face, setView, setLayers, setHeat, clearHeat, highlightChain, select,
    loadClip, play, pause, setSpeed,
    set onPick(cb) { S.pickCb = cb; },
    set onFrame(cb) { S.frameCb = cb; },
    markFelt(set) { S.felt = set; applyHeat(); },
    phase: () => S.clip && S.clip.duration ? (((S.time * S.speed) % S.clip.duration) + S.clip.duration) % S.clip.duration / S.clip.duration : 0,
    get ok() { return S.ok; },
    meshName: i => window.BODY3D.meshes[i].n,
    meta: i => S.meshMeta[i],
    meshCount: () => S.meshes.length,
    muscles: () => S.meshes.map((m, i) => i).filter(i => S.meshMeta[i].layer === 'muscle'),
    setTimePhase(p) { S.time = p * (S.clip ? S.clip.duration : 1) / Math.max(S.speed, 0.01); sampleClip(); },
    setLive(a) { S.live = a; if (!a && S.playing) S.t0 = performance.now() - S.time * 1000; },
    get playing() { return S.playing; },
  };
})();
