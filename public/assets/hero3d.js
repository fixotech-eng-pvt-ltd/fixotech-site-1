import * as THREE from 'three';
import { RoomEnvironment } from '/vendor/RoomEnvironment.js';
/* ===================== 3D library (metres) ===================== */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
function tex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
function obH(g, cx, cy, w, h) { const r = h / 2; g.beginPath(); g.moveTo(cx - w / 2 + r, cy - r); g.lineTo(cx + w / 2 - r, cy - r); g.arc(cx + w / 2 - r, cy, r, -PI / 2, PI / 2); g.lineTo(cx - w / 2 + r, cy + r); g.arc(cx - w / 2 + r, cy, r, PI / 2, PI * 1.5); g.closePath(); g.fill(); }
// slot pitch 50 mm along the channel, slot 28 x 18 mm (obround) on the back face
const SLOT_A = tex(128, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; obH(g, w / 2, h / 2, 74, 28); }, false);
const RSLOT_A = tex(64, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.fillRect(w / 2 - 6, h / 2 - 38, 12, 76); }, false);
const TEETH_A = tex(64, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(i * 16, h); g.lineTo(i * 16 + 8, h * .45); g.lineTo(i * 16 + 16, h); } g.closePath(); g.fill(); }, false);
const BRAND = tex(1024, 128, (g, w, h) => { g.fillStyle = '#c9cfd6'; g.fillRect(0, 0, w, h); g.font = '900 86px Inter, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#a4abb4'; g.fillText('FIXOTECH', w / 2, h / 2 + 4); });
const THREAD = tex(16, 64, (g, w, h) => { for (let y = 0; y < h; y++) { const v = 150 + 70 * Math.sin(y / h * PI * 2 * 4); g.fillStyle = `rgb(${v},${v + 4},${v + 10})`; g.fillRect(0, y, w, 1); } });
const PERF_A = tex(64, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; obH(g, 32, 32, 40, 14); }, false);
const HOLE_A = tex(64, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.beginPath(); g.arc(32, 32, 11, 0, PI * 2); g.fill(); }, false);
const CONC = tex(256, 256, (g, w, h) => { g.fillStyle = '#c9ced5'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 180 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v + 2},${v + 6},.35)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });

const std = o => new THREE.MeshStandardMaterial(o);
const MAT = {
  st: std({ color: '#d3d9e0', metalness: .82, roughness: .3, side: THREE.DoubleSide }),
  st2: std({ color: '#c3c9d1', metalness: .78, roughness: .36 }),
  dk: std({ color: '#3b4049', metalness: .7, roughness: .38 }),
  rub: std({ color: '#16181c', roughness: .85 }),
  blue: std({ color: '#2260d0', roughness: .45 }),
  beam: std({ color: '#3a4a6a', metalness: .35, roughness: .5 }),
  wall: std({ color: '#d8dce2', map: CONC, roughness: .95 }),
  red: std({ color: '#C6211E', metalness: .25, roughness: .4 }),
  cu: std({ color: '#b87333', metalness: .8, roughness: .35 }),
  pv: std({ color: '#e8eaee', roughness: .5 }),
  navy: std({ color: '#2E4A88', metalness: .3, roughness: .45 }),
  amber: std({ color: '#F5A524', roughness: .4, emissive: '#F5A524', emissiveIntensity: .25 }),
  cab: ['#1d2433', '#C6211E', '#2E4A88', '#F5A524', '#e5e8ee'].map(c => std({ color: c, roughness: .6 })),
  dev: std({ color: '#e9ecf1', roughness: .4 })
};
const slotMat = (rep, map) => { const t = (map || SLOT_A).clone(); t.repeat.set(rep, 1); t.needsUpdate = true; return std({ color: '#d3d9e0', metalness: .82, roughness: .3, alphaMap: t, alphaTest: .5, side: THREE.DoubleSide }); };
const brandMat = L => { const t = BRAND.clone(); t.repeat.set(L / .5, 1); t.needsUpdate = true; return std({ map: t, metalness: .78, roughness: .32 }); };
function M(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; }
function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = M(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function cylX(r, L, mat, seg = 28) { const g = new THREE.CylinderGeometry(r, r, L, seg); g.rotateZ(PI / 2); return M(g, mat); }
function cylY(r, L, mat, seg = 24) { return M(new THREE.CylinderGeometry(r, r, L, seg), mat); }
function cylZ(r, L, mat, seg = 24) { const g = new THREE.CylinderGeometry(r, r, L, seg); g.rotateX(PI / 2); return M(g, mat); }
function grp(...xs) { const g = new THREE.Group(); xs.forEach(x => g.add(x)); return g; }
function setUV(geo, face, su, sv) { const uv = geo.attributes.uv; for (let i = face * 4; i < face * 4 + 4; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; }

/* ---- the Fixotech strut channel: 41 x 41 x 2.5, lips up (+y), slotted back (-y), brand on +z side ---- */
const CW = .041, CT = .0025;
function channel(L) {
  const g = new THREE.Group(), h = CW / 2;
  const back = new THREE.BoxGeometry(L, CT, CW); const bm = slotMat(L / .05); g.add(M(back, bm)).position.y = -h + CT / 2;
  const sA = box(L, CW, CT, MAT.st, 0, 0, -h + CT / 2); g.add(sA);
  const sB = M(new THREE.BoxGeometry(L, CW, CT), [MAT.st, MAT.st, MAT.st, MAT.st, brandMat(L), MAT.st]); sB.position.set(0, 0, h - CT / 2); g.add(sB);
  for (const s of [-1, 1]) {
    g.add(box(L, CT, .0095, MAT.st, 0, h - CT / 2, s * (h - .0095 / 2)));
    const tm = TEETH_A.clone(); tm.repeat.set(L / .006, 1); tm.needsUpdate = true;
    const r = M(new THREE.BoxGeometry(L, .0095, CT), std({ color: '#d3d9e0', metalness: .82, roughness: .3, alphaMap: tm, alphaTest: .5, side: THREE.DoubleSide }));
    r.position.set(0, h - CT - .0047, s * (h - .0095 + CT / 2)); g.add(r);
    const curl = cylX(.0016, L, MAT.st, 8); curl.position.set(0, h - CT - .0095, s * (h - .0095 + CT * .2)); g.add(curl);
  }
  g.userData.L = L; return g;
}
// helper: channel placed between two points with lips facing U
function chanAB(A, B, U = V(0, 1, 0)) {
  const d = new THREE.Vector3().subVectors(B, A), L = d.length(), x = d.clone().normalize();
  const y = U.clone().addScaledVector(x, -U.dot(x)).normalize(), z = new THREE.Vector3().crossVectors(x, y);
  const c = channel(L); const w = new THREE.Group(); w.add(c); c.position.x = 0;
  w.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); w.position.copy(A).addScaledVector(d, .5); return w;
}
function sqTube(L, s = .05, allFaces = false) { // along y; rectangular slots on the front/back faces (CAD st-150x150)
  const g = new THREE.Group(), t = .0022;
  for (const [x, z, rx, slot] of [[0, s / 2 - t / 2, 0, 1], [0, -s / 2 + t / 2, 0, 1], [s / 2 - t / 2, 0, 1, allFaces], [-s / 2 + t / 2, 0, 1, allFaces]]) {
    const geo = new THREE.BoxGeometry(rx ? t : s, L, rx ? s : t);
    let mat = MAT.st; if (slot) { const tm = RSLOT_A.clone(); tm.repeat.set(1, L / .05); tm.needsUpdate = true; mat = std({ color: '#d3d9e0', metalness: .82, roughness: .3, alphaMap: tm, alphaTest: .5, side: THREE.DoubleSide }); }
    const m = M(geo, mat); m.position.set(x, 0, z); g.add(m);
  }
  return g;
}
/* ---- formed sheet metal: centre-line polyline (x,y) offset by thickness, extruded across width (z) ---- */
function arcPts(cx, cy, r, a0, a1, n = 18) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; }
function strip(pts, t, w, mat = MAT.st) {
  const P = pts.map(p => new THREE.Vector2(p[0], p[1])), A = [], B = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(P.length - 1, i + 1)];
    const d1 = new THREE.Vector2().subVectors(b, a), d2 = new THREE.Vector2().subVectors(c, b);
    if (d1.lengthSq() < 1e-12) d1.copy(d2); if (d2.lengthSq() < 1e-12) d2.copy(d1);
    d1.normalize(); d2.normalize(); const n1 = new THREE.Vector2(-d1.y, d1.x), n2 = new THREE.Vector2(-d2.y, d2.x);
    const n = n1.clone().add(n2).normalize(); const k = t / 2 / Math.max(.3, n.dot(n1));
    A.push(b.clone().addScaledVector(n, k)); B.push(b.clone().addScaledVector(n, -k));
  }
  const sh = new THREE.Shape([...A, ...B.reverse()]);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 1 }); geo.translate(0, 0, -w / 2); geo.computeVertexNormals();
  return M(geo, mat);
}
function holeDisc(r = .0055, t = .004) { return M(new THREE.CylinderGeometry(r, r, t, 18), MAT.dk); }
function holeAt(g, p, axis, r = .0055, t = .0045) { const h = holeDisc(r, t); if (axis === 'x') h.rotation.z = PI / 2; if (axis === 'z') h.rotation.x = PI / 2; h.position.copy(p); g.add(h); return h; }
function hexBolt(len = .03) { // head at origin, shank toward -y
  const g = new THREE.Group();
  const hd = M(new THREE.CylinderGeometry(.0085, .0085, .0065, 6), MAT.dk); hd.position.y = .004; g.add(hd);
  g.add(M(new THREE.CylinderGeometry(.012, .012, .0016, 24), MAT.st2));
  const sh = M(new THREE.CylinderGeometry(.005, .005, len, 12), std({ map: THREAD, metalness: .8, roughness: .35 })); sh.position.y = -len / 2; g.add(sh);
  return g;
}
function hexNut() { return grp(M(new THREE.CylinderGeometry(.0095, .0095, .008, 6), MAT.dk)); }
function springNut() {
  const g = new THREE.Group();
  g.add(box(.036, .009, .02, MAT.st2));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) g.add(box(.002, .0015, .02, MAT.dk, s * (.015 - k * .003), .005, 0));
  const ring = M(new THREE.CylinderGeometry(.0055, .0055, .0095, 16), MAT.dk); g.add(ring);
  g.add(box(.022, .003, .022, MAT.blue, 0, .006, 0));
  const helix = new THREE.Curve(); helix.getPoint = (u, t = new THREE.Vector3()) => t.set(Math.cos(u * 28) * .0055, -.005 - u * .016, Math.sin(u * 28) * .0055);
  g.add(M(new THREE.TubeGeometry(helix, 120, .0009, 6, false), MAT.st2));
  return g;
}
function rodY(L) { const t = THREAD.clone(); t.repeat.set(1, L / .006); t.needsUpdate = true; return M(new THREE.CylinderGeometry(.005, .005, L, 12), std({ map: t, metalness: .82, roughness: .3 })); }
function iBeam(L, w = .14, h = .2) { return grp(box(L, .012, w, MAT.beam, 0, h / 2 - .006, 0), box(L, h - .024, .008, MAT.beam), box(L, .012, w, MAT.beam, 0, -h / 2 + .006, 0)); }
function plateHoles(w, d, t, holes, mat = MAT.st) { // flat plate (x,z) with dark hole discs
  const g = new THREE.Group(); g.add(box(w, t, d, mat));
  holes.forEach(([x, z]) => { const h = M(new THREE.CylinderGeometry(.0055, .0055, t * 1.05, 16), MAT.dk); h.position.set(x, 0, z); g.add(h); }); return g;
}
function pipeX(r, L, mat) { return cylX(r, L, mat, 32); }
function ladderTray(L, w = .3, h = .08) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { g.add(box(L, h, .003, MAT.st, 0, h / 2, s * w / 2)); g.add(box(L, .003, .025, MAT.st, 0, h, s * (w / 2 - .0125))); g.add(box(L, .003, .03, MAT.st, 0, .0015, s * (w / 2 - .015))); }
  for (let x = -L / 2 + .15; x < L / 2; x += .3) g.add(box(.035, .015, w - .006, MAT.st, x, .0075, 0));
  return g;
}
function perfTray(L, w = .3, h = .06) {
  const g = new THREE.Group(); const t = PERF_A.clone(); t.repeat.set(L / .05, w / .04); t.needsUpdate = true;
  g.add(M(new THREE.BoxGeometry(L, .002, w), std({ color: '#d3d9e0', metalness: .8, roughness: .32, alphaMap: t, alphaTest: .5, side: THREE.DoubleSide })));
  for (const s of [-1, 1]) { g.add(box(L, h, .002, MAT.st, 0, h / 2, s * w / 2)); g.add(box(L, .002, .02, MAT.st, 0, h, s * (w / 2 - .01))); }
  return g;
}
function cables(L, w, n, y = .012, r = .01) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const c = cylX(r, L * .98, MAT.cab[i % 5], 14); c.position.set(0, y + (i % 2) * r * 1.6, (i - (n - 1) / 2) * (w * .8 / n)); g.add(c); } return g; }

/* ===================== per-product fitting scenes (models follow Fixotech CAD + product photos) ===================== */
const Q = (from, to) => new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
function bolt(pos, dir, len = .03) { const b = hexBolt(len); b.quaternion.copy(Q(V(0, -1, 0), dir)); b.position.copy(pos); b.userData.dir = dir.clone().normalize(); return b; }
function nutAt(pos, dir) { const n = hexNut(); n.quaternion.copy(Q(V(0, 1, 0), dir)); n.position.copy(pos); n.userData.dir = dir.clone().normalize(); return n; }
const UP = V(0, 1, 0), DN = V(0, -1, 0), PX = V(1, 0, 0), NX = V(-1, 0, 0), PZ = V(0, 0, 1), NZ = V(0, 0, -1);
const TOP = CW / 2;                               // top of a lips-up channel lying on its axis at y=0
function floorSlab(w = .9, d = .7, y = 0) { return box(w, .04, d, MAT.wall, 0, y - .02, 0); }
function ceilSlab(y, w = .9, d = .6) { return box(w, .05, d, MAT.wall, 0, y + .025, 0); }
function wallZ(z, w = .9, h = .8, y = .3) { return box(w, h, .04, MAT.wall, 0, y, z - .02); }
const hexCoupler = () => M(new THREE.CylinderGeometry(.008, .008, .03, 6), MAT.dk);

/* ---------- product models ---------- */
// RCC-4 channel connector: inverted U sleeve with 4 holes on top (CAD RBS-26-1054)
function rcc4(L = .16) {
  const g = new THREE.Group(), w = CW + .006, t = .003, h = .03;
  g.add(strip([[-w / 2, -h], [-w / 2, -.004], ...arcPts(-w / 2 + .004, -.004, .004, PI, PI / 2, 6), ...arcPts(w / 2 - .004, -.004, .004, PI / 2, 0, 6), [w / 2, -h]], t, L));
  g.children[0].rotation.y = PI / 2;
  [-.06, -.02, .02, .06].forEach(x => holeAt(g, V(x, 0, 0), 'y', .0055, t * 1.4));
  return g;
}
// RMB U41 mounting bracket: omega with feet (CAD)
function rmb() {
  const g = new THREE.Group(), w = CW + .004, h = CW + .002, f = .035, t = .004;
  g.add(strip([[-w / 2 - f, 0], [-w / 2, 0], [-w / 2, h], [w / 2, h], [w / 2, 0], [w / 2 + f, 0]], t, .04));
  holeAt(g, V(-w / 2 - f / 2, 0, 0), 'y', .006); holeAt(g, V(w / 2 + f / 2, 0, 0), 'y', .006); holeAt(g, V(0, h, 0), 'y', .0065);
  return g;
}
// SC 50D swivel loop hanger: teardrop band + top block with stud (CAD); rubber lining optional
function sc50(r = .032, rubber = false) {
  const g = new THREE.Group(), t = .0025, w = .028, top = r * 2.6;
  const pts = [[-.012, top], ...arcPts(0, 0, r, PI - .35, 2 * PI + .35, 30).reverse().reverse(), [.012, top]];
  // left leg from block down to circle, around the bottom, back up
  const P = [[-.012, top], [-r * Math.cos(.35) , r * Math.sin(.35)], ...arcPts(0, 0, r, PI - .35, 2 * PI + .35, 30), [.012, top]];
  g.add(strip(P, t, w));
  if (rubber) { const rb = M(new THREE.TorusGeometry(r - .004, .003, 8, 40), MAT.rub); g.add(rb); }
  g.add(box(.04, .012, w + .004, MAT.dk, 0, top + .004, 0));
  const stud = cylY(.006, .022, MAT.st2); stud.position.y = top + .02; g.add(stud);
  return g;
}
// U strap 168 (CAD): semicircle + straight legs + eared feet
function ustrap(r = .05) {
  const g = new THREE.Group(), t = .003, w = .025, leg = r, e = .025;
  g.add(strip([[-r - e, 0], [-r, 0], [-r, leg], ...arcPts(0, leg, r, PI, 0, 28), [r, 0], [r + e, 0]], t, w));
  holeAt(g, V(-r - e / 2, 0, 0), 'y', .005); holeAt(g, V(r + e / 2, 0, 0), 'y', .005);
  return g;
}
// RDBS-25-1017 channel post base: plate with end slots + U upstand with 2+2 holes (CAD)
function postBase() {
  const g = new THREE.Group(), t = .005, iw = CW + .003, h = .1;
  g.add(box(.17, t, .075, MAT.st, 0, t / 2, 0));
  for (const sx of [-1, 1]) { const s = box(.022, t * 1.2, .01, MAT.dk, sx * .068, t / 2, 0); g.add(s); }
  const u = strip([[-iw / 2, h], [-iw / 2, 0], [iw / 2, 0], [iw / 2, h]], .004, iw + .004); u.rotation.x = 0; u.position.y = 0; // U opens up
  const U2 = new THREE.Group(); U2.add(box(.004, h, iw + .006, MAT.st, -iw / 2 - .002, h / 2 + t, 0), box(.004, h, iw + .006, MAT.st, iw / 2 + .002, h / 2 + t, 0), box(iw + .008, h, .004, MAT.st, 0, h / 2 + t, -iw / 2 - .002));
  g.add(U2);
  for (const sx of [-1, 1]) for (const y of [.035, .08]) for (const z of [-.009, .009]) holeAt(g, V(sx * (iw / 2 + .002), y + t, z), 'x', .0045, .0055);
  return g;
}
// RDBS-25-1019 wall channel bracket: wall plate with 4 holes + projecting U holder (CAD)
function wallBracket() {
  const g = new THREE.Group(), t = .005, iw = CW + .003;
  g.add(box(.11, .18, t, MAT.st, 0, 0, t / 2));
  for (const x of [-.04, .04]) for (const y of [-.07, .07]) holeAt(g, V(x, y, t / 2), 'z', .006, t * 1.3);
  for (const sx of [-1, 1]) g.add(box(.004, .07, .09, MAT.st, sx * (iw / 2 + .002), 0, .05));
  g.add(box(iw + .008, .004, .09, MAT.st, 0, -.035, .05));
  for (const sx of [-1, 1]) for (const z of [.03, .07]) for (const y of [-.016, .016]) holeAt(g, V(sx * (iw / 2 + .002), y, z), 'x', .0045, .0055);
  return g;
}
// R3DR 3D bracket: two inverted-U saddles at 90° + vertical L angle (CAD)
function r3dr() {
  const g = new THREE.Group(), w = CW + .006, t = .004, h = .03, L = .055;
  const sad = () => { const s = new THREE.Group(); s.add(strip([[-w / 2, -h], [-w / 2, 0], [w / 2, 0], [w / 2, -h]], t, L)); holeAt(s, V(0, 0, 0), 'y', .006); holeAt(s, V(-w / 2, -h / 2, 0), 'x', .0055); holeAt(s, V(w / 2, -h / 2, 0), 'x', .0055); return s; };
  const a = sad(); a.rotation.y = PI / 2; a.position.set(L / 2 + w / 2, 0, 0); g.add(a);
  const b = sad(); b.position.set(0, 0, L / 2 + w / 2); g.add(b);
  g.add(box(w, w / 2, w, MAT.st, 0, -w / 4 + t / 2, 0));
  const vA = box(w, .09, t, MAT.st, 0, .045, -w / 2), vB = box(t, .09, w, MAT.st, -w / 2, .045, 0); g.add(vA, vB);
  for (const y of [.025, .065]) { holeAt(g, V(0, y, -w / 2), 'z', .0055); holeAt(g, V(-w / 2, y, 0), 'x', .0055); }
  return g;
}
// beam clamp: C frame, set screw down through top arm, tapped hole for rod in bottom arm (photo)
function beamClamp() {
  const g = new THREE.Group(), d = .04;
  g.add(box(.014, .07, d, MAT.st, -.026, 0, 0));          // spine
  g.add(box(.05, .014, d, MAT.st, -.008, .028, 0));        // top arm
  g.add(box(.05, .02, d, MAT.st, -.008, -.025, 0));        // bottom arm
  holeAt(g, V(-.026, .036, 0), 'y', .0065, .002);
  return g;
}
// clevis hanger: wide U band + upper strap + cross bolt (photo)
function clevis(r = .035) {
  const g = new THREE.Group(), t = .003, w = .03, legH = r * 1.1;
  g.add(strip([[-r - .002, legH], ...arcPts(0, 0, r + .002, PI, 2 * PI, 24), [r + .002, legH]], t, w));
  g.add(strip([[-r + .004, legH - .004], [-.008, legH + .045], [.008, legH + .045], [r - .004, legH - .004]], t, w * .7));
  const cb = cylX(.005, 2 * r + .03, MAT.st2); cb.position.y = legH - .006; g.add(cb);
  const n = M(new THREE.CylinderGeometry(.008, .008, .007, 6), MAT.dk); n.rotation.z = PI / 2; n.position.set(r + .012, legH - .006, 0); g.add(n);
  const n2 = n.clone(); n2.position.x = -r - .012; g.add(n2);
  return g;
}
// rubber-lined clamp: two half bands with ears, EPDM liner, top coupling nut (photo)
function rubberClamp(r = .032) {
  const g = new THREE.Group(), w = .022, t = .003;
  const half = s => { const h = new THREE.Group(); h.add(strip([[-r - .018, 0], [-r - .002, 0], ...arcPts(0, 0, r + .002, PI, 0, 24).map(([x, y]) => [x, y]), [r + .002, 0], [r + .018, 0]], t, w)); const rb = M(new THREE.TorusGeometry(r - .002, .0035, 8, 40, PI), MAT.rub); h.add(rb); if (s < 0) h.rotation.x = PI; return h; };
  const top = half(1), bot = half(-1); g.add(top, bot);
  for (const sx of [-1, 1]) { const sc = cylY(.0035, .02, MAT.st2); sc.position.set(sx * (r + .01), 0, 0); g.add(sc); }
  const cp = hexCoupler(); cp.position.y = r + .018; g.add(cp);
  g.userData.top = top; g.userData.bot = bot; return g;
}
// pipe saddle strap: flat strap with half-round hump, holes at both ends (photo)
function saddleStrap(r = .03) {
  const g = new THREE.Group(), t = .003, w = .025, a = .06;
  g.add(strip([[-r - a, 0], [-r, 0], [-r, r * .9], ...arcPts(0, r * .9, r, PI, 0, 24), [r, r * .9], [r, 0], [r + a, 0]], t, w));
  holeAt(g, V(-r - a * .6, 0, 0), 'y', .0055); holeAt(g, V(r + a * .6, 0, 0), 'y', .0055);
  return g;
}
// U-bolt clamp: top plate with bent lip + U-bolt + 2 nuts (photo)
function uBoltClamp(r = .03) {
  const g = new THREE.Group(), sp = r + .006;
  g.add(strip([[-.06, 0], [.045, 0], [.065, -.015]], .004, .04));
  for (const sx of [-1, 1]) { const leg = cylY(.005, .1, MAT.st2); leg.position.set(sx * sp, -.045, 0); g.add(leg); g.add(nutAt(V(sx * sp, .006, 0), UP)); }
  const u = M(new THREE.TorusGeometry(sp, .005, 10, 30, PI), MAT.st2); u.rotation.z = PI; u.position.y = -.095; g.add(u);
  return g;
}
// angle bracket: base plate + 45° triangular loop with big hole (photo)
function angleBracket() {
  const g = new THREE.Group(), t = .004, w = .045;
  g.add(strip([[-.09, 0], [0, 0], [.045, .045], [.075, 0], [.075, -.001]], t, w));
  holeAt(g, V(-.06, 0, 0), 'y', .006);
  const hb = holeDisc(.009, .006); hb.rotation.z = -PI / 4; hb.position.set(.0225, .0225, 0); g.add(hb);
  return g;
}
// tray hinge bracket: two L-section plates with slots, pivot at rounded ends (photo)
function hingePlate() { const g = new THREE.Group(); g.add(strip([[0, 0], [0, .045], [.012, .045]], .003, .1)); g.children[0].rotation.y = PI / 2; for (const x of [-.03, .01]) { const s = box(.022, .009, .004, MAT.dk, x, .02, 0); g.add(s); } return g; }
// cantilever bracket: slotted channel arm + back plate with 2 slots (photo)
function cantilever(L = .3) {
  const g = new THREE.Group();
  g.add(box(.06, .16, .006, MAT.st, 0, 0, .003));
  for (const y of [-.055, .055]) g.add(box(.012, .025, .008, MAT.dk, 0, y, .003));
  const arm = chanAB(V(0, 0, .006), V(0, 0, L), UP); g.add(arm);
  return g;
}
// tapered shelf bracket: tapering lipped arm with slots + back flange (photo)
function shelfBracket(L = .3) {
  const g = new THREE.Group(), w = .04, hW = .07, hT = .022;
  for (const sx of [-1, 1]) { const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(L, 0), new THREE.Vector2(L, -hT), new THREE.Vector2(0, -hW)]); const geo = new THREE.ExtrudeGeometry(sh, { depth: .003, bevelEnabled: false }); const m = M(geo, MAT.st); m.rotation.y = -PI / 2; m.position.set(sx * w / 2 - (sx > 0 ? .003 : 0) + .0015, 0, 0); g.add(m); }
  const tp = slotMat(L / .05); const top = M(new THREE.BoxGeometry(w, .003, L), tp); top.position.set(0, 0, L / 2); top.geometry = setUV(new THREE.BoxGeometry(L, .003, w), 2, 1, 1); top.rotation.y = PI / 2; g.add(top);
  g.add(box(w + .03, .14, .004, MAT.st, 0, -.03, .002));
  for (const y of [.01, -.07]) g.add(box(.01, .022, .006, MAT.dk, 0, y, .002));
  return g;
}
// tray collar: square sleeve with drilled flanges (photo)
function trayCollar(s = .3, d = .12) {
  const g = new THREE.Group(), t = .003;
  for (const [x, y, w, h] of [[0, s / 2, s, t], [0, -s / 2, s, t], [s / 2, 0, t, s], [-s / 2, 0, t, s]]) g.add(box(t > w ? t : w, h, d, MAT.st, x, y, 0));
  const fl = .045;
  for (const [x, y, w, h] of [[0, s / 2 + fl / 2, s + 2 * fl, fl], [0, -s / 2 - fl / 2, s + 2 * fl, fl], [s / 2 + fl / 2, 0, fl, s], [-s / 2 - fl / 2, 0, fl, s]]) { g.add(box(w, h, t, MAT.st, x, y, -d / 2)); }
  return g;
}


/* ===================== Scroll-driven installation scene (landing 2 hero) =====================
   Scroll progress p (0..1) assembles a real-scale Fixotech installation:
   ceiling anchors → threaded rods → strut trapezes → ladder tray → cables → lower tier + perforated tray
   → pipes on rubber-lined clamps → floor-standing square-tube frame. Units: metres. */
const canvas = document.getElementById('hero3d');
const stage = document.querySelector('.h3d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
const DPR = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.5 : 1.75);
renderer.setPixelRatio(DPR);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#2a2f37');
scene.fog = new THREE.Fog('#2a2f37', 6, 16);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture;
const cam = new THREE.PerspectiveCamera(36, 1, .05, 40);

// lights
scene.add(new THREE.HemisphereLight('#dfe6f0', '#3a3f47', .5));
const sun = new THREE.DirectionalLight('#fff3e2', 1.5);
sun.position.set(2.6, 4.2, 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -1.2, near: .5, far: 9 });
scene.add(sun);

// building: floor, ceiling slab, back wall (concrete), a steel beam
const H = 2.25;                                   // underside of ceiling slab
const conc = (c, rough = .95) => std({ color: c, map: CONC, roughness: rough });
const floor = box(14, .08, 6, std({ color: '#5d636c', map: CONC, roughness: .32, metalness: .1 }), 0, -.04, 0); scene.add(floor);
const slab = box(14, .16, 6, conc('#7d838b'), 0, H + .08, .3); scene.add(slab);
const wall = box(14, H + .2, .08, conc('#625f5a'), 0, H / 2, -1.25); scene.add(wall);
// hanging LED battens: emissive bodies + soft pools of light (real plant-room look)
const ledMat = std({ color: '#ffffff', emissive: '#fff8ee', emissiveIntensity: 2.2 });
[[-2.2, -.72], [0, -.72], [2.2, -.72]].forEach(([x, z]) => {
  const body = box(.9, .03, .06, std({ color: '#d9dde2', metalness: .5, roughness: .35 }), x, 1.98, z); scene.add(body);
  scene.add(box(.88, .008, .045, ledMat, x, 1.965, z));
  [-.4, .4].forEach(dx => scene.add(box(.004, H - 2.0, .004, MAT.dk, x + dx, (H + 2.0) / 2, z)));
  const pl = new THREE.PointLight('#fff4e6', 1.8, 4.5, 1.6); pl.position.set(x, 1.85, z + .3); scene.add(pl);
});
const fill = new THREE.PointLight('#cfe0ff', 1.2, 6, 1.5); fill.position.set(-2, 1.4, 2.5); scene.add(fill);
const skirting = box(14, .1, .02, std({ color: '#5c6470', roughness: .6 }), 0, .05, -1.2); scene.add(skirting);
const beam = iBeam(14, .16, .22); beam.position.set(0, H - .11, -.95); scene.add(beam);
[slab, wall, floor, skirting].forEach(m => { m.castShadow = false; m.receiveShadow = true; }); beam.traverse(m => { m.castShadow = false; });

const X = [-.85, .85];                            // trapeze stations along the run (x)
const ZR = [-.24, .24];                           // rod positions across the run (z)
const Y1 = 1.62, Y2 = 1.2;                        // upper and lower strut tiers
const parts = [];                                 // {obj, a, b, fn}
const anim = (obj, a, b, fn) => { parts.push({ obj, a, b, fn }); return obj; };
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);

// 1. ceiling anchors + 2. threaded rods (grow down from the slab)
X.forEach((x, i) => ZR.forEach((z, j) => {
  const plate = grp(box(.07, .008, .07, MAT.st2), hexNut()); plate.position.set(x, H - .004, z); scene.add(plate);
  anim(plate, .04 + i * .02, .12 + i * .02, (o, e) => o.scale.setScalar(Math.max(.001, e)));
  const L = H - Y2 + .07;
  const rod = rodY(L); rod.geometry.translate(0, -L / 2, 0);
  const r = grp(rod); r.position.set(x, H, z); scene.add(r);
  anim(r, .1 + i * .03 + j * .01, .22 + i * .03 + j * .01, (o, e) => { o.scale.y = Math.max(.001, e); });
  [Y1, Y2].forEach((y, k) => {
    const nb = grp(hexNut()); nb.position.set(x, y - CW / 2 - .006, z); scene.add(nb);
    const nt = grp(hexNut()); nt.position.set(x, y + CW / 2 + .006, z); scene.add(nt);
    const a0 = k ? .44 : .26;
    [nb, nt].forEach(n => anim(n, a0 + .04, a0 + .08, (o, e) => o.scale.setScalar(Math.max(.001, e))));
  });
}));

// 3. strut-channel trapezes (slide in across the run), two tiers
X.forEach((x, i) => [Y1, Y2].forEach((y, k) => {
  const c = channel(.62); c.rotation.y = PI / 2; c.position.set(x, y, 0); scene.add(c);
  const a = (k ? .42 : .24) + i * .03;
  anim(c, a, a + .1, (o, e) => { o.position.z = (1 - e) * 1.6; o.visible = e > .001; });
}));

// 4. ladder tray on the upper tier + 5. cables
const ladder = ladderTray(3.4, .3, .085); ladder.position.set(0, Y1 + CW / 2 + .002, -.05); scene.add(ladder);
anim(ladder, .32, .46, (o, e) => { o.position.x = -(1 - e) * 4.2; o.visible = e > .001; });
const cab = cables(3.36, .3, 9, .016, .012); cab.position.copy(ladder.position); scene.add(cab);
anim(cab, .44, .54, (o, e) => { o.scale.x = Math.max(.001, e); o.position.x = -(1 - e) * 1.7; o.visible = e > .001; });

// 6. perforated tray on the lower tier (one side) — data/control cables
const perf = perfTray(3.4, .2, .06); perf.position.set(0, Y2 + CW / 2 + .002, -.13); scene.add(perf);
anim(perf, .5, .6, (o, e) => { o.position.x = (1 - e) * 4.2; o.visible = e > .001; });
const cab2 = cables(3.36, .2, 6, .01, .007); cab2.position.copy(perf.position); scene.add(cab2);
anim(cab2, .56, .63, (o, e) => { o.scale.x = Math.max(.001, e); o.visible = e > .001; });

// 7. pipes hung below the lower tier on rubber-lined clamps
const PIPES = [{ z: .02, r: .045, m: MAT.red }, { z: .25, r: .032, m: std({ color: '#2f6fd6', metalness: .2, roughness: .4 }) }];
PIPES.forEach((p, n) => {
  const yc = Y2 - CW / 2 - .06 - p.r;
  X.forEach((x, i) => {
    const cl = rubberClamp(p.r); cl.rotation.y = PI / 2; cl.position.set(x, yc, p.z); scene.add(cl);
    const drop = rodY(.06); drop.position.set(x, Y2 - CW / 2 - .03, p.z); scene.add(drop);
    [cl, drop].forEach(o => anim(o, .6 + n * .03, .68 + n * .03, (q, e) => { q.scale.setScalar(Math.max(.001, e)); }));
  });
  const pipe = pipeX(p.r, 3.4, p.m); pipe.position.set(0, yc, p.z); scene.add(pipe);
  anim(pipe, .66 + n * .03, .76 + n * .03, (o, e) => { o.position.x = (n ? 1 : -1) * (1 - e) * 4.2; o.visible = e > .001; });
});

// 8. floor-standing frame: slotted square-tube posts on base plates + strut crossbar + floor tray
const FX = [-.35, .35], FZ = .55, FH = .62;
FX.forEach((x, i) => {
  const base = postBase(); base.position.set(x, 0, FZ); scene.add(base);
  anim(base, .74, .79, (o, e) => o.scale.setScalar(Math.max(.001, e)));
  const post = sqTube(FH, .041); post.children.forEach(m => m.geometry.translate(0, FH / 2, 0)); post.position.set(x, .005, FZ); scene.add(post);
  anim(post, .77 + i * .02, .85 + i * .02, (o, e) => { o.scale.y = Math.max(.001, e); });
});
const bar = channel(1.0); bar.position.set(0, FH, FZ); scene.add(bar);
anim(bar, .84, .9, (o, e) => { o.position.y = FH + (1 - e) * .6; o.visible = e > .001; });
const fpipe = pipeX(.03, 1.5, MAT.cu); fpipe.position.set(0, FH + CW / 2 + .032, FZ); fpipe.rotation.y = PI / 2; scene.add(fpipe);
const fclamp = rubberClamp(.03); fclamp.position.set(0, FH + CW / 2 + .032, FZ); scene.add(fclamp);
[fpipe, fclamp].forEach(o => anim(o, .88, .95, (q, e) => { q.scale.setScalar(Math.max(.001, e)); }));

// camera path (position, target) keyed on p
const K = [
  [0.00, [2.0, 1.45, 2.4], [-.2, 1.75, -.4]],
  [0.12, [1.0, 1.7, 1.3], [-.6, 2.0, -.2]],
  [0.26, [1.25, 1.8, 1.45], [-.4, 1.6, 0]],
  [0.40, [.2, 2.0, 2.3], [-.5, 1.6, 0]],
  [0.52, [-.9, 2.12, 1.0], [-.4, 1.66, 0]],
  [0.62, [1.2, 1.45, 1.45], [-.2, 1.22, .1]],
  [0.74, [-1.1, .95, 1.5], [-.3, 1.05, .15]],
  [0.86, [1.05, 1.0, 1.75], [0, .45, .5]],
  [1.00, [2.3, 1.9, 2.8], [0, 1.2, .1]]
].map(([t, p, q]) => [t, V(...p), V(...q)]);
const lerpK = p => {
  let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const [t0, p0, q0] = K[i], [t1, p1, q1] = K[i + 1], e = ease((p - t0) / (t1 - t0));
  return [p0.clone().lerp(p1, e), q0.clone().lerp(q1, e)];
};

// scroll → progress, render on demand
let target = 0, cur = -1, raf = 0, portrait = false;
const steps = [...document.querySelectorAll('.h3d-step')];
function readScroll() {
  const r = stage.getBoundingClientRect(), total = stage.offsetHeight - innerHeight;
  target = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
  if (!raf) raf = requestAnimationFrame(tick);
}
function apply(p) {
  parts.forEach(({ obj, a, b, fn }) => fn(obj, ease((p - a) / (b - a))));
  const [pos, tgt] = lerpK(p);
  if (portrait) pos.sub(tgt).multiplyScalar(1.75).add(tgt);
  cam.position.copy(pos); cam.lookAt(tgt);
  steps.forEach(s => { const a = +s.dataset.a, b = +s.dataset.b; s.classList.toggle('on', p >= a && p < b); });
  stage.style.setProperty('--p', p.toFixed(4));
  renderer.render(scene, cam);
}
function tick() {
  raf = 0;
  const d = target - cur; cur = Math.abs(d) < .0005 ? target : cur + d * .14;
  apply(cur);
  if (cur !== target) raf = requestAnimationFrame(tick);
}
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); cam.aspect = w / h;
  const narrow = w < 1060; portrait = w / h < .9;
  cam.fov = w / h < .8 ? 54 : 36;
  if (narrow) cam.setViewOffset(w, h, 0, h * .16, w, h); else cam.setViewOffset(w, h, -w * .17, 0, w, h);
  cam.updateProjectionMatrix(); cur = -1; readScroll();
}
addEventListener('scroll', readScroll, { passive: true });
addEventListener('resize', resize);
resize();
stage.classList.add('ready');
window.__fx3d = { setP: p => { target = cur = p; apply(p); } };
