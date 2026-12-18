// Scena SVG: rysunki techniczne turbiny wiatrowej (wirnik i gondola, wał główny z łożyskami, przekładnia).
// Kamera to viewBox, rozsuwanie elementów to przesunięcia wzdłuż osi układu napędowego. Bez WebGL, bez zależności od DOM strony poza kontenerem.
import { ANCHORS, AXIS, HOTSPOT_PART, PARTS, SPREAD, STATES, type PartId, type SceneState } from './states';

const NS = 'http://www.w3.org/2000/svg';
export interface SceneConfig { immediate?: boolean }
const cfg = (): SceneConfig => ((window as unknown as { __fgSceneConfig?: SceneConfig }).__fgSceneConfig) || {};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const CYAN = [0x52, 0xc3, 0xf1];
const PALE = [0xdf, 0xf4, 0xfc];
const mixColor = (k: number) => `rgb(${CYAN.map((c, i) => Math.round(c + (PALE[i] - c) * k)).join(',')})`;

export interface Projection { x: number; y: number; visible: boolean }

export class SvgScene {
  private parts = new Map<PartId, SVGGElement>();
  private occ = new Map<PartId, SVGPathElement | null>();
  private axisEl: SVGGElement;
  private w = 1; private h = 1;
  private vb = { x: 0, y: 0, w: 1, h: 1 };
  private scale = 0;
  private cur = 0; private target = 0;
  private raf = 0; private last = 0;
  private selected: PartId | null = null;
  private activeIndex = -1;
  private disposed = false;
  private resizeObs: ResizeObserver;
  private cache = new Map<string, string>();
  private off: Record<PartId, [number, number]> = { tower: [0, 0], blades: [0, 0], hub: [0, 0], nacelle: [0, 0], shaft: [0, 0], bolts: [0, 0], gearbox: [0, 0] };
  private state: SceneState = STATES[0];
  /** Wywoływane po każdym narysowanym kadrze (rzutowanie hotspotów). */
  onFrame?: (scene: SvgScene) => void;
  onIndex?: (index: number) => void;
  onLost?: () => void;

  static async load(container: HTMLElement, src: string): Promise<SvgScene> {
    const res = await fetch(src, { credentials: 'same-origin' });
    if (!res.ok) throw new Error(`rysunek turbiny: HTTP ${res.status}`);
    const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
    const root = doc.documentElement;
    if (root.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) throw new Error('rysunek turbiny: nieprawidłowy SVG');
    return new SvgScene(container, document.importNode(root, true) as unknown as SVGSVGElement);
  }

  private constructor(private container: HTMLElement, readonly svg: SVGSVGElement) {
    svg.setAttribute('class', 'famur-gearo-art');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    for (const id of PARTS) {
      const g = svg.querySelector<SVGGElement>(`[data-part="${id}"]`);
      if (!g) throw new Error(`rysunek turbiny: brak elementu ${id}`);
      this.parts.set(id, g);
      this.occ.set(id, g.querySelector<SVGPathElement>('.occ'));
    }
    // Oś wału głównego: linia środkowa, jak na rysunku technicznym
    this.axisEl = document.createElementNS(NS, 'g');
    this.axisEl.setAttribute('data-part', 'axis');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', 'axis');
    p.setAttribute('d', `M${6377 - AXIS.x * 800} ${3796 - AXIS.y * 800}L${6377 + AXIS.x * 1250} ${3796 + AXIS.y * 1250}`);
    this.axisEl.appendChild(p);
    svg.appendChild(this.axisEl);
    container.appendChild(svg);

    this.resizeObs = new ResizeObserver(() => { this.resize(); this.requestDraw(); });
    this.resizeObs.observe(container);
    this.resize();
  }

  get index() { return this.activeIndex; }
  get stateNow() { return this.state; }
  get projectionTarget() { return this.target; }

  resize() {
    this.w = Math.max(2, this.container.clientWidth);
    this.h = Math.max(2, this.container.clientHeight);
  }

  /** Docelowy postęp podróży (0..1); wygładzany. */
  setTarget(p: number) {
    this.target = clamp(p);
    if (cfg().immediate) this.cur = this.target;
    this.requestDraw();
  }
  /** Natychmiastowe ustawienie postępu i narysowanie kadru (testy, skoki). */
  jump(p: number) { this.cur = this.target = clamp(p); this.draw(); }
  select(part: PartId | null) { this.selected = part; this.requestDraw(); }

  requestDraw() {
    if (this.raf || this.disposed) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = () => {
    this.raf = 0;
    if (this.disposed) return;
    // Czas między klatkami liczymy zegarem strony, nie znacznikiem requestAnimationFrame: w części przeglądarek znacznik bywa wcześniejszy niż
    // moment zaplanowania klatki, a ujemny lub zerowy krok zatrzymywałby wygładzanie (scena zostawała na pierwszym etapie). Minimalny krok gwarantuje zbieżność.
    const t = performance.now();
    const dt = Math.min(0.1, Math.max(1 / 120, (t - this.last) / 1000)); this.last = t;
    const d = this.target - this.cur;
    if (Math.abs(d) < 0.0005) this.cur = this.target;
    else this.cur += d * (1 - Math.exp(-dt * 7));
    this.draw();
    if (this.cur !== this.target) this.requestDraw();
  };

  private blend(p: number) {
    const n = STATES.length;
    const f = clamp(p) * (n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    const t = smooth(clamp((f - i - 0.2) / 0.6)); // 20% drogi na każdym etapie stoimy w miejscu
    return { a: STATES[i], b: STATES[i + 1], t, f };
  }

  private put(key: string, el: Element, name: string, value: string, prop = false) {
    const k = `${key}|${name}`;
    if (this.cache.get(k) === value) return;
    this.cache.set(k, value);
    if (prop) (el as SVGElement).style.setProperty(name, value); else el.setAttribute(name, value);
  }

  draw() {
    if (this.disposed) return;
    const { a, b, t, f } = this.blend(this.cur);
    const L = (x: number, y: number) => x + (y - x) * t;
    const lw = (x: number, y: number) => Math.exp(L(Math.log(x), Math.log(y)));

    // Kamera: prostokąt rysunku mieści się w wolnej części kadru (obok karty z tekstem)
    const W = this.w, H = this.h;
    const wide = W >= 900;
    const reserveL = wide ? Math.min(470, W * 0.37) : 0;
    const reserveB = wide ? 76 : H * 0.42; // pasek etapów i podpis na dole; na telefonie także karta z tekstem
    const reserveT = wide ? 16 : 56;
    const availW = Math.max(40, W - reserveL), availH = Math.max(40, H - reserveB - reserveT);
    const cw = lw(a.cam[2], b.cam[2]), ch = lw(a.cam[3], b.cam[3]);
    const cx = L(a.cam[0], b.cam[0]), cy = L(a.cam[1], b.cam[1]);
    const s = Math.min(availW / cw, availH / ch);
    const vw = W / s, vh = H / s;
    const vx = cx - (reserveL + availW / 2) / s, vy = cy - (reserveT + availH / 2) / s;
    this.vb = { x: vx, y: vy, w: vw, h: vh };
    this.svg.setAttribute('viewBox', `${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`);
    if (!this.scale || Math.abs(s / this.scale - 1) > 0.004) {
      this.scale = s;
      this.svg.style.setProperty('--sw', (1.15 / s).toFixed(3));
      this.svg.style.setProperty('--dash', `${(7 / s).toFixed(1)} ${(3.5 / s).toFixed(1)} ${(2 / s).toFixed(1)} ${(3.5 / s).toFixed(1)}`);
      this.svg.style.setProperty('--axis-dash', `${(16 / s).toFixed(1)} ${(10 / s).toFixed(1)}`);
    }

    // Rozsunięcie elementów wzdłuż osi
    const e = L(a.e, b.e), eb = L(a.eb, b.eb);
    this.off.gearbox = [AXIS.x * SPREAD.gearbox * e, AXIS.y * SPREAD.gearbox * e];
    this.off.bolts = [-AXIS.x * SPREAD.bolts * eb, -AXIS.y * SPREAD.bolts * eb];
    for (const id of PARTS) {
      const [dx, dy] = this.off[id];
      this.put(id, this.parts.get(id)!, 'transform', dx || dy ? `translate(${dx.toFixed(1)} ${dy.toFixed(1)})` : 'translate(0 0)');
    }

    // Podświetlenia i przyciemnienia
    const hl = {} as Record<PartId, number>;
    let focus = 0;
    for (const id of PARTS) {
      let v = L(a.hl[id] ?? 0, b.hl[id] ?? 0);
      if (this.selected === id) v = 1;
      hl[id] = v;
    }
    hl.bolts = Math.max(hl.bolts, hl.shaft);
    for (const id of PARTS) focus = Math.max(focus, hl[id]);
    const dimK = smooth(clamp((focus - 0.55) / 0.4));
    const cover = L(a.cover, b.cover), shell = L(a.shell, b.shell), ctx = L(a.ctx, b.ctx);
    for (const id of PARTS) {
      const el = this.parts.get(id)!;
      const base = id === 'nacelle' ? shell : id === 'tower' || id === 'blades' || id === 'hub' ? ctx : 1;
      const so = base * (1 - 0.8 * dimK * (1 - hl[id]));
      this.put(id, el, '--so', so.toFixed(3), true);
      this.put(id, el, '--s', mixColor(hl[id] * 0.85), true);
      this.put(id, el, '--swk', (1 + 0.55 * hl[id]).toFixed(2), true);
      const occ = this.occ.get(id);
      if (occ) {
        const o = id === 'nacelle' ? cover : 1;
        this.put(id, el, '--occ', o.toFixed(3), true);
        this.put(id, occ, 'visibility', o < 0.01 ? 'hidden' : 'visible');
      }
    }
    this.put('axis', this.axisEl, '--so', L(a.axis, b.axis).toFixed(3), true);

    const idx = Math.round(f);
    this.state = STATES[idx];
    if (idx !== this.activeIndex) { this.activeIndex = idx; this.onIndex?.(idx); }
    this.onFrame?.(this);
  }

  /** Czy hotspot o danym id ma być widoczny w bieżącym etapie. */
  hotspotShown(id: string) { return this.state.hotspots.includes(id); }
  calloutShown(id: string) { return this.state.callouts.includes(id); }

  /** Rzutowanie punktu zakotwiczenia (hotspotu albo podpisu) na piksele kontenera. */
  project(id: string): Projection {
    const an = ANCHORS[id];
    if (!an) return { x: 0, y: 0, visible: false };
    const [dx, dy] = this.off[an.part];
    const { x, y, w, h } = this.vb;
    const px = ((an.x + dx - x) / w) * this.w, py = ((an.y + dy - y) / h) * this.h;
    const m = 18;
    return { x: px, y: py, visible: px > m && px < this.w - m && py > m && py < this.h - m };
  }

  groupFor(id: string): PartId | null { return HOTSPOT_PART[id] ?? null; }

  dispose() {
    this.disposed = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.resizeObs.disconnect();
    this.svg.remove();
  }
}
