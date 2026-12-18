// Scena 3D: renderer, kamera, interpolacja między stanami. Bez zależności od DOM strony (poza kontenerem).
import { AmbientLight, Color, DirectionalLight, GridHelper, LineBasicMaterial, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { buildTurbine, GROUP_IDS, HL_FILL, HL_LINE, type GroupId, type TurbineModel } from './turbine-model';
import { HERO_STATE, HOTSPOT_GROUP, STATES, type SceneState } from './states';

export interface SceneConfig { immediate?: boolean; allowSoftware?: boolean; noIdle?: boolean }
const cfg = (): SceneConfig => ((window as unknown as { __fgSceneConfig?: SceneConfig }).__fgSceneConfig) || {};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const WHITE = new Color('#ffffff');

/** Czy da się uruchomić WebGL w rozsądnej wydajności: bez renderowania programowego (SwiftShader, llvmpipe) i bez bardzo słabego sprzętu. */
export function webglAvailable(): boolean {
  try {
    const nav = navigator as Navigator & { deviceMemory?: number };
    if (!cfg().allowSoftware) {
      if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency < 4) return false;
      if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return false;
    }
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2', { failIfMajorPerformanceCaveat: !cfg().allowSoftware }) || c.getContext('webgl', { failIfMajorPerformanceCaveat: !cfg().allowSoftware })) as WebGLRenderingContext | null;
    if (!gl) return false;
    let software = false;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) software = /swiftshader|llvmpipe|software|basic render|softpipe/i.test(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return cfg().allowSoftware ? true : !software;
  } catch { return false; }
}

export interface Projection { x: number; y: number; visible: boolean }

export class TurbineScene {
  readonly canvas: HTMLCanvasElement;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 0.5, 400);
  private model: TurbineModel;
  private grid: GridHelper;
  private w = 1; private h = 1;
  private cur = 0; private target = 0;
  private raf = 0; private last = 0;
  private selected: GroupId | null = null;
  private activeIndex = -1;
  private spin = 0;
  private tmp = new Vector3();
  private disposed = false;
  private resizeObs: ResizeObserver;
  /** Wywoływane po każdym narysowanym kadrze (rzutowanie hotspotów). */
  onFrame?: (scene: TurbineScene) => void;
  onIndex?: (index: number) => void;
  onLost?: () => void;
  private state: SceneState = STATES[0];
  private exp = { gb: 0, sh: 0 };
  private current: { ids: string[]; gb: number; sh: number } = { ids: [], gb: 0, sh: 0 };

  constructor(private container: HTMLElement, private mode: 'journey' | 'hero') {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !cfg().allowSoftware });
    this.canvas = this.renderer.domElement;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.onLost?.(); });
    container.appendChild(this.canvas);

    this.scene.add(new AmbientLight(0xffffff, 1.55));
    const key = new DirectionalLight(0xffffff, 1.9); key.position.set(7, 12, 9); this.scene.add(key);
    const fill = new DirectionalLight(0xbfe6fa, 0.9); fill.position.set(-8, 3, -6); this.scene.add(fill);

    this.model = buildTurbine();
    this.scene.add(this.model.root);

    this.grid = new GridHelper(70, 35, 0x52c3f1, 0x1d6f95);
    this.grid.position.y = -19.7;
    const gm = this.grid.material as LineBasicMaterial; gm.transparent = true; gm.opacity = 0.35; gm.depthWrite = false;
    this.scene.add(this.grid);

    this.resizeObs = new ResizeObserver(() => { this.resize(); this.requestDraw(); });
    this.resizeObs.observe(container);
    this.resize();
  }

  get projectionTarget() { return this.target; }
  get index() { return this.activeIndex; }
  get stateNow() { return this.state; }

  resize() {
    const w = Math.max(2, this.container.clientWidth);
    const h = Math.max(2, this.container.clientHeight);
    this.w = w; this.h = h;
    const dpr = Math.min(window.devicePixelRatio || 1, w < 700 ? 1.5 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Przesunięcie kadru: miejsce na kartę z tekstem (desktop: po lewej, telefon: u dołu).
    if (this.mode === 'journey') {
      if (w >= 900) this.camera.setViewOffset(w, h, -w * 0.13, 0, w, h);
      else this.camera.setViewOffset(w, h, 0, h * 0.16, w, h);
    } else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  /** Docelowy postęp podróży (0..1); wygładzany. */
  setTarget(p: number) {
    this.target = clamp(p);
    if (cfg().immediate) this.cur = this.target;
    this.requestDraw();
  }
  /** Natychmiastowe ustawienie postępu i narysowanie kadru (testy, skoki). */
  jump(p: number) { this.cur = this.target = clamp(p); this.draw(); }
  select(group: GroupId | null) { this.selected = group; this.requestDraw(); }

  requestDraw() {
    if (this.raf || this.disposed) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (this.disposed) return;
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    if (this.mode === 'journey') {
      const d = this.target - this.cur;
      if (Math.abs(d) < 0.0005) this.cur = this.target;
      else this.cur += d * (1 - Math.exp(-dt * 7));
    }
    this.draw(dt);
    if (this.mode === 'journey' && this.cur !== this.target) this.requestDraw();
  };

  /** Pętla bezczynności (hero): wolny obrót wirnika i delikatne wahanie kamery. */
  private idleRaf = 0;
  startIdle() {
    if (this.mode !== 'hero' || this.idleRaf || cfg().noIdle) return;
    let prev = performance.now();
    const loop = (now: number) => {
      this.idleRaf = requestAnimationFrame(loop);
      if (document.hidden) { prev = now; return; }
      const dt = (now - prev) / 1000;
      if (dt < 1 / 32) return; // ok. 30 kl./s wystarcza dla wolnego obrotu i oszczędza baterię
      prev = now;
      this.spin += Math.min(0.1, dt);
      this.draw(dt);
    };
    this.idleRaf = requestAnimationFrame(loop);
  }
  stopIdle() { if (this.idleRaf) cancelAnimationFrame(this.idleRaf); this.idleRaf = 0; }

  private blend(p: number) {
    const n = STATES.length;
    const f = clamp(p) * (n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    const t = smooth(clamp((f - i - 0.2) / 0.6));
    return { a: STATES[i], b: STATES[i + 1], t, f };
  }

  draw(_dt = 0) {
    if (this.disposed) return;
    const m = this.model;
    let a: SceneState, b: SceneState, t: number, f = 0;
    if (this.mode === 'journey') ({ a, b, t, f } = this.blend(this.cur));
    else { a = b = HERO_STATE; t = 0; }
    const L = (x: number, y: number) => x + (y - x) * t;

    // Kamera
    const aspect = this.w / this.h;
    const tanH = Math.tan((this.camera.fov * Math.PI) / 360);
    const eff = (st: SceneState) => Math.max(st.dist, (st.fit * 1.08) / (tanH * aspect));
    const az = L(a.az, b.az) + (this.mode === 'hero' ? Math.sin(this.spin * 0.25) * 0.16 : 0);
    const el = L(a.el, b.el), dist = L(eff(a), eff(b));
    const tgt = this.tmp.set(L(a.tx, b.tx), L(a.ty, b.ty), L(a.tz, b.tz));
    this.camera.position.set(tgt.x + dist * Math.sin(az) * Math.cos(el), tgt.y + dist * Math.sin(el), tgt.z + dist * Math.cos(az) * Math.cos(el));
    this.camera.lookAt(tgt);
    this.camera.updateMatrixWorld();

    // Rozstrzelenie
    const gb = L(a.gbX, b.gbX), sh = L(a.shX, b.shX);
    for (const p of m.parts) p.obj.position.copy(p.base).addScaledVector(p.dir, p.kind === 'gb' ? gb : sh);
    this.exp.gb = gb; this.exp.sh = sh;

    // Obrót wirnika
    m.rotor.rotation.z = this.mode === 'journey' ? -this.cur * Math.PI * 2.4 + 0.5 : -this.spin * 0.32 + 0.5;

    // Przezroczystość obudowy, wieży, łopat
    const cover = L(a.cover, b.cover), shell = L(a.shell, b.shell);
    for (const s of m.shells) if (s.group === 'cover') { s.fill.opacity = cover * 0.62; s.line.opacity = 0.18 + 0.72 * cover; s.fill.visible = cover > 0.02; }
    this.grid.visible = shell > 0.5;

    // Podświetlenia grup
    const hl = {} as Record<GroupId, number>;
    let focus = 0;
    for (const g of GROUP_IDS) {
      let v = L(a.hl[g] ?? 0, b.hl[g] ?? 0);
      if (this.selected === g) v = 1;
      hl[g] = v; focus = Math.max(focus, v);
    }
    const dimK = smooth(clamp((focus - 0.55) / 0.4));
    for (const g of GROUP_IDS) {
      const gm = m.groups[g];
      const h = hl[g];
      const dim = dimK * (1 - h);
      let op = 1 - 0.66 * dim;
      const isShell = g === 'blades' || g === 'tower';
      if (isShell) op *= 0.16 + 0.84 * shell;
      const lineTo = isShell ? WHITE : HL_LINE;
      for (const fm of gm.fills) { fm.color.copy(gm.baseFill).lerp(HL_FILL, h * 0.85); fm.opacity = op; fm.depthWrite = op > 0.95; }
      for (const lm of gm.lines) { lm.color.copy(gm.baseLine).lerp(lineTo, h); lm.opacity = gm.baseLineOpacity * Math.min(1, op * (h > 0.5 ? 1.15 : 1)); }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.mode === 'journey') {
      const idx = Math.round(f);
      this.current = { ids: (idx === Math.floor(f) ? a : b).hotspots, gb, sh };
      this.state = idx === Math.floor(f) ? a : b;
      if (idx !== this.activeIndex) { this.activeIndex = idx; this.onIndex?.(idx); }
    }
    this.onFrame?.(this);
  }

  /** Czy hotspot o danym id ma być widoczny w bieżącym stanie. */
  hotspotShown(id: string) { return this.current.ids.includes(id); }

  /** Rzutowanie punktu zakotwiczenia hotspotu na piksele kontenera. */
  project(id: string): Projection {
    const base = this.model.anchors[id];
    if (!base) return { x: 0, y: 0, visible: false };
    const v = this.tmp.copy(base);
    if (id === 'gearbox') v.y += this.exp.gb * 2.4;
    if (id === 'main-bearing') v.y += this.exp.sh * 1.7;
    v.project(this.camera);
    const visible = v.z < 1 && v.x > -1.05 && v.x < 1.05 && v.y > -1.05 && v.y < 1.05;
    return { x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h, visible };
  }

  groupFor(id: string): GroupId | null { return HOTSPOT_GROUP[id] ?? null; }

  dispose() {
    this.disposed = true;
    this.stopIdle();
    if (this.raf) cancelAnimationFrame(this.raf);
    this.resizeObs.disconnect();
    this.model.dispose();
    this.grid.geometry.dispose();
    (this.grid.material as LineBasicMaterial).dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }
}
