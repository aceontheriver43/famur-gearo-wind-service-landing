// Proceduralny, poglądowy model turbiny wiatrowej (gondola z układem napędowym).
// To NIE jest konstrukcja żadnego urządzenia FAMUR Gearo ani innego producenta. Docelowo model można podmienić na zatwierdzony plik GLB.
import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, EdgesGeometry, ExtrudeGeometry, Group, LatheGeometry, LineBasicMaterial,
  LineSegments, Mesh, MeshLambertMaterial, Object3D, Shape, SphereGeometry, Vector2, Vector3,
} from 'three';

export type GroupId = 'gearbox' | 'shaft' | 'bearings' | 'hss' | 'generator' | 'blades' | 'tower' | 'cms' | 'nacelle';
export const GROUP_IDS: GroupId[] = ['gearbox', 'shaft', 'bearings', 'hss', 'generator', 'blades', 'tower', 'cms', 'nacelle'];

const STYLE: Record<GroupId, { fill: string; line: string; lineOpacity: number }> = {
  gearbox: { fill: '#e3ebef', line: '#00405e', lineOpacity: 0.85 },
  shaft: { fill: '#e3ebef', line: '#00405e', lineOpacity: 0.85 },
  bearings: { fill: '#c9d8df', line: '#00405e', lineOpacity: 0.85 },
  hss: { fill: '#e3ebef', line: '#00405e', lineOpacity: 0.85 },
  generator: { fill: '#d4e0e6', line: '#00405e', lineOpacity: 0.85 },
  blades: { fill: '#0d5f86', line: '#52c3f1', lineOpacity: 0.8 },
  tower: { fill: '#0b5276', line: '#52c3f1', lineOpacity: 0.55 },
  cms: { fill: '#52c3f1', line: '#00324a', lineOpacity: 0.9 },
  nacelle: { fill: '#9fb6c2', line: '#00405e', lineOpacity: 0.7 },
};
export const HL_FILL = new Color('#52c3f1');
export const HL_LINE = new Color('#00324a');

export interface GroupMats { fills: MeshLambertMaterial[]; lines: LineBasicMaterial[]; baseFill: Color; baseLine: Color; baseLineOpacity: number }
export interface Shell { fill: MeshLambertMaterial; line: LineBasicMaterial; group: GroupId | 'cover'; lineBase: number }
export interface Part { obj: Object3D; base: Vector3; dir: Vector3; kind: 'gb' | 'sh' }
export interface TurbineModel {
  root: Group; rotor: Group; groups: Record<GroupId, GroupMats>; shells: Shell[]; parts: Part[]; anchors: Record<string, Vector3>;
  dispose: () => void;
}

const cz = (r: number, len: number, seg = 36) => { const g = new CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); return g; };
const ring = (rIn: number, rOut: number, len: number, seg = 40) => {
  const g = new LatheGeometry([new Vector2(rIn, -len / 2), new Vector2(rOut, -len / 2), new Vector2(rOut, len / 2), new Vector2(rIn, len / 2), new Vector2(rIn, -len / 2)], seg);
  g.rotateX(Math.PI / 2);
  return g;
};

export function buildTurbine(): TurbineModel {
  const root = new Group();
  const rotor = new Group();
  rotor.position.set(0, 0, 4.6);
  root.add(rotor);

  const groups = {} as Record<GroupId, GroupMats>;
  for (const id of GROUP_IDS) {
    const s = STYLE[id];
    groups[id] = { fills: [], lines: [], baseFill: new Color(s.fill), baseLine: new Color(s.line), baseLineOpacity: s.lineOpacity };
  }
  const shells: Shell[] = [];
  const parts: Part[] = [];
  const geoms: BufferGeometry[] = [];
  const mats: (MeshLambertMaterial | LineBasicMaterial)[] = [];

  const solidMat = new Map<GroupId, { fill: MeshLambertMaterial; line: LineBasicMaterial }>();
  const matsFor = (g: GroupId, shell = false) => {
    if (!shell && solidMat.has(g)) return solidMat.get(g)!;
    const s = STYLE[g];
    const fill = new MeshLambertMaterial({ color: s.fill, side: DoubleSide, transparent: true, opacity: 1 });
    const line = new LineBasicMaterial({ color: s.line, transparent: true, opacity: s.lineOpacity });
    mats.push(fill, line);
    groups[g].fills.push(fill);
    groups[g].lines.push(line);
    if (shell) shells.push({ fill, line, group: g, lineBase: s.lineOpacity });
    else solidMat.set(g, { fill, line });
    return { fill, line };
  };

  function add(parent: Object3D, geom: BufferGeometry, group: GroupId, pos: [number, number, number], o: { shell?: boolean; explode?: [number, number, number]; kind?: 'gb' | 'sh'; edge?: number } = {}) {
    geoms.push(geom);
    const m = matsFor(group, o.shell);
    const mesh = new Mesh(geom, m.fill);
    mesh.position.set(...pos);
    const eg = new EdgesGeometry(geom, o.edge ?? 28);
    geoms.push(eg);
    mesh.add(new LineSegments(eg, m.line));
    parent.add(mesh);
    if (o.explode) parts.push({ obj: mesh, base: mesh.position.clone(), dir: new Vector3(...o.explode), kind: o.kind! });
    return mesh;
  }

  // ---------- Wieża i gondola ----------
  const towerTop = -1.7, towerH = 18;
  add(root, new CylinderGeometry(0.95, 1.5, towerH, 40), 'tower', [0, towerTop - towerH / 2, 0], { edge: 40 });
  for (const f of [0, 0.34, 0.67]) {
    const y = towerTop - 0.06 - f * towerH; const r = 0.95 + (f * towerH / towerH) * 0.55 + 0.08;
    add(root, new CylinderGeometry(r, r, 0.14, 40), 'tower', [0, y, 0]);
  }
  add(root, new CylinderGeometry(1.15, 1.15, 0.3, 40), 'nacelle', [0, -1.55, 0]);
  add(root, new BoxGeometry(2.9, 0.3, 8.4), 'nacelle', [0, -1.2, -0.9]);
  add(root, new BoxGeometry(0.22, 0.4, 8.4), 'nacelle', [1.15, -0.95, -0.9]);
  add(root, new BoxGeometry(0.22, 0.4, 8.4), 'nacelle', [-1.15, -0.95, -0.9]);

  // Obudowa gondoli: półprzezroczysta, kontrolowana parametrem "cover"
  {
    const geom = new BoxGeometry(3.5, 3.2, 8.6);
    geoms.push(geom);
    const fill = new MeshLambertMaterial({ color: '#0a5578', side: DoubleSide, transparent: true, opacity: 1, depthWrite: false });
    const line = new LineBasicMaterial({ color: '#52c3f1', transparent: true, opacity: 0.9 });
    mats.push(fill, line);
    const mesh = new Mesh(geom, fill);
    mesh.position.set(0, 0.35, -0.9);
    mesh.renderOrder = 10;
    const eg = new EdgesGeometry(geom);
    geoms.push(eg);
    mesh.add(new LineSegments(eg, line));
    root.add(mesh);
    shells.push({ fill, line, group: 'cover', lineBase: 0.9 });
  }

  // ---------- Wirnik ----------
  {
    const spinner = new SphereGeometry(1.45, 40, 24);
    spinner.scale(1, 1, 1.25);
    add(rotor, spinner, 'blades', [0, 0, 0.55], { edge: 60 });
    const L = 11;
    const sh = new Shape();
    sh.moveTo(-0.5, 0);
    sh.lineTo(0.5, 0);
    sh.bezierCurveTo(0.95, 1.4, 0.85, 3.2, 0.5, 5.6);
    sh.lineTo(0.14, L);
    sh.lineTo(-0.1, L);
    sh.bezierCurveTo(-0.55, 5.2, -1.0, 2.4, -0.5, 0);
    const bg = new ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false, curveSegments: 14 });
    bg.translate(0, 1.2, -0.1);
    geoms.push(bg);
    for (let i = 0; i < 3; i++) {
      const holder = new Group();
      holder.rotation.z = (i * Math.PI * 2) / 3;
      rotor.add(holder);
      add(holder, bg.clone(), 'blades', [0, 0, 0], { edge: 20 });
    }
  }

  // ---------- Układ napędowy (oś Z, wirnik w stronę +Z) ----------
  // Wał główny
  add(root, cz(0.45, 2.5, 32), 'shaft', [0, 0, 2.05]);
  add(root, cz(0.85, 0.25, 36), 'shaft', [0, 0, 3.25]);
  // Pasy napawania (miejsca regeneracji) na gniazdach łożysk
  for (const z of [2.6, 1.5]) add(root, cz(0.47, 0.5, 32), 'shaft', [0, 0, z]);
  // Łożyska i obudowa
  add(root, ring(0.5, 0.8, 0.5), 'bearings', [0, 0, 2.6], { explode: [0, 0, 1.5], kind: 'sh' });
  add(root, ring(0.5, 0.8, 0.5), 'bearings', [0, 0, 1.5], { explode: [0, 0, -0.9], kind: 'sh' });
  add(root, new BoxGeometry(1.9, 0.85, 1.9), 'bearings', [0, 0.52, 2.05], { shell: true, explode: [0, 1.9, 0], kind: 'sh' });
  add(root, new BoxGeometry(1.9, 0.85, 1.9), 'bearings', [0, -0.52, 2.05], { shell: true, explode: [0, -1.1, 0], kind: 'sh' });

  // Przekładnia główna: stopień planetarny
  add(root, cz(1.1, 0.2, 40), 'gearbox', [0, 0, 0.9], { shell: true, explode: [0, 0, 2.8], kind: 'gb' });
  add(root, cz(0.8, 0.15, 36), 'gearbox', [0, 0, 0.7], { explode: [0, 0, 2.0], kind: 'gb' });
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    add(root, cz(0.3, 0.5, 28), 'gearbox', [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.35], { explode: [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 2.0], kind: 'gb' });
  }
  add(root, cz(0.2, 0.8, 24), 'gearbox', [0, 0, 0.25], { explode: [0, 0, 0.9], kind: 'gb' });
  add(root, ring(1.0, 1.15, 1.0, 44), 'gearbox', [0, 0, 0.15], { shell: true, explode: [0, 0, 1.2], kind: 'gb' });
  // Stopień walcowy
  add(root, new BoxGeometry(1.9, 0.85, 1.0), 'gearbox', [0, -0.55, -0.9], { shell: true });
  add(root, new BoxGeometry(1.9, 0.85, 1.0), 'gearbox', [0, 0.45, -0.9], { shell: true, explode: [0, 2.6, 0], kind: 'gb' });
  add(root, cz(0.65, 0.25, 40), 'gearbox', [0, -0.55, -1.0], { explode: [0, 1.5, -0.2], kind: 'gb' });
  add(root, cz(0.25, 0.4, 28), 'gearbox', [0, 0, -1.0], { explode: [0, 0.9, 0.2], kind: 'gb' });
  add(root, new BoxGeometry(1.8, 1.6, 0.2), 'gearbox', [0, -0.05, -1.5], { shell: true, explode: [0, 0, -0.6], kind: 'gb' });

  // Wał szybkoobrotowy HSS, hamulec, sprzęgło
  add(root, cz(0.14, 1.2, 20), 'hss', [0, 0, -2.1]);
  add(root, cz(0.62, 0.07, 40), 'hss', [0, 0, -1.9]);
  add(root, new BoxGeometry(0.2, 0.42, 0.3), 'hss', [0, 0.72, -1.9]);
  add(root, cz(0.3, 0.3, 28), 'hss', [0, 0, -2.5]);
  // Generator
  add(root, cz(0.95, 1.9, 44), 'generator', [0, 0, -3.65]);
  add(root, new BoxGeometry(0.5, 0.35, 0.8), 'generator', [0, 1.05, -3.65]);

  // Monitoring stanu (CMS): czujniki na łożysku, przekładni i generatorze oraz szafa
  for (const [x, y, z] of [[0, 0.98, 2.1], [0, 1.0, -0.6], [0, 1.12, -3.65]] as [number, number, number][]) add(root, new BoxGeometry(0.3, 0.2, 0.3), 'cms', [x, y, z]);
  add(root, new BoxGeometry(0.7, 1.3, 0.5), 'cms', [1.05, -0.45, -1.3]);

  const anchors: Record<string, Vector3> = {
    blades: new Vector3(0, 1.9, 4.9),
    'main-bearing': new Vector3(0, 1.25, 2.6),
    'main-shaft': new Vector3(0, 0.5, 3.15),
    gearbox: new Vector3(0, 1.45, 0.0),
    hss: new Vector3(0, 0.35, -2.1),
    generator: new Vector3(0, 1.45, -3.65),
    tower: new Vector3(0, -8, 0),
    cms: new Vector3(1.4, -0.45, -1.3),
  };

  return {
    root, rotor, groups, shells, parts, anchors,
    dispose() { geoms.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); },
  };
}
