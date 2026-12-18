// Etapy podróży przez turbinę FGearo 4.8 126. Kolejność odpowiada structure.json → journeyStates.
// Współrzędne podano w jednostkach rysunku (public/assets/art/fgearo-4-8-126.svg, viewBox 10647 × 9448).
// Kamera = prostokąt rysunku, który ma się zmieścić w kadrze: [środek x, środek y, szerokość, wysokość].

export type PartId = 'tower' | 'blades' | 'hub' | 'nacelle' | 'shaft' | 'bolts' | 'gearbox';
export const PARTS: PartId[] = ['tower', 'blades', 'hub', 'nacelle', 'shaft', 'bolts', 'gearbox'];

export const ART = { w: 10647, h: 9448 };
/** Kierunek osi układu napędowego na rysunku (z elipsy okręgu śrub kołnierza wału). Wirnik leży po stronie przeciwnej do zwrotu. */
export const AXIS = { x: 0.832, y: 0.555 };
/** O ile (jedn. rysunku) rozsuwamy elementy przy pełnym rozstrzeleniu. */
export const SPREAD = { gearbox: 1500, bolts: 430 };

export interface Anchor { part: PartId; x: number; y: number }
/** Punkty zakotwiczenia hotspotów i podpisów (położenie złożonego układu). Poruszają się razem ze swoim elementem. */
export const ANCHORS: Record<string, Anchor> = {
  blades: { part: 'blades', x: 5590, y: 6500 },
  tower: { part: 'tower', x: 8017, y: 6900 },
  'main-shaft': { part: 'shaft', x: 6600, y: 3900 },
  'main-bearing': { part: 'shaft', x: 7180, y: 4190 },
  gearbox: { part: 'gearbox', x: 7800, y: 4860 },
  hss: { part: 'gearbox', x: 8540, y: 4620 },
  planetary: { part: 'gearbox', x: 7140, y: 4560 },
  lube: { part: 'gearbox', x: 7660, y: 4800 },
  output: { part: 'gearbox', x: 8540, y: 4620 },
};

/** Hotspot → element rysunku, który podświetlamy. Generator i CMS nie mają odpowiednika na rysunku. */
export const HOTSPOT_PART: Record<string, PartId | null> = {
  blades: 'blades', 'main-bearing': 'shaft', 'main-shaft': 'shaft', gearbox: 'gearbox', hss: 'gearbox', tower: 'tower', generator: null, cms: null,
};

export interface SceneState {
  id: string;
  cam: [number, number, number, number];
  e: number;      // rozsunięcie przekładni 0..1
  eb: number;     // odkręcenie śrub kołnierza wału 0..1
  cover: number;  // krycie obudowy gondoli (wypełnienie, które zasłania wnętrze)
  shell: number;  // siła obrysu gondoli
  ctx: number;    // siła wieży, łopat i piasty
  axis: number;   // oś wału głównego
  hl: Partial<Record<PartId, number>>;
  hotspots: string[];
  callouts: string[];
}

const S = (id: string, v: Partial<SceneState> & { cam: SceneState['cam'] }): SceneState =>
  ({ id, e: 0, eb: 0, cover: 0, shell: 1, ctx: 1, axis: 0, hl: {}, hotspots: [], callouts: [], ...v });

const DRIVE: SceneState['cam'] = [7300, 4500, 3900, 3000];
const WHOLE: SceneState['cam'] = [5323, 4724, 11000, 9800];

export const STATES: SceneState[] = [
  S('overview', { cam: WHOLE, cover: 1, hotspots: ['blades', 'tower'] }),
  S('nacelle', { cam: [8000, 4950, 5600, 4200], cover: 1, ctx: 0.55, hotspots: ['blades'] }),
  S('cutaway', { cam: [7900, 4800, 5200, 3900], cover: 0, shell: 0.4, ctx: 0.3 }),
  S('drivetrain', { cam: DRIVE, cover: 0, shell: 0.22, ctx: 0.16, axis: 1, hotspots: ['main-bearing', 'main-shaft', 'gearbox', 'hss'] }),
  S('disassembly', { cam: [7850, 4800, 5100, 3600], e: 1, cover: 0, shell: 0.2, ctx: 0.14, hotspots: ['main-shaft', 'gearbox'] }),
  S('main-shaft', { cam: [6650, 3860, 2300, 1800], e: 1, cover: 0, shell: 0.15, ctx: 0.1, hl: { shaft: 1 }, hotspots: ['main-shaft', 'main-bearing'] }),
  S('main-shaft-exploded', { cam: [6450, 3800, 2900, 2000], e: 1, eb: 1, cover: 0, shell: 0.15, ctx: 0.1, hl: { shaft: 1, bolts: 1 }, hotspots: ['main-shaft'] }),
  S('gearbox', { cam: [9020, 5460, 3000, 2800], e: 1, eb: 1, cover: 0, shell: 0.15, ctx: 0.1, hl: { gearbox: 1 }, hotspots: ['gearbox'] }),
  S('gearbox-service', { cam: [9060, 5430, 2800, 2650], e: 1, eb: 1, cover: 0, shell: 0.15, ctx: 0.1, hl: { gearbox: 1 }, hotspots: ['gearbox', 'hss'], callouts: ['planetary', 'lube', 'output'] }),
  S('service-view', { cam: DRIVE, cover: 0, shell: 0.22, ctx: 0.16, hl: { shaft: 0.7, gearbox: 0.7 }, hotspots: ['main-bearing', 'hss'] }),
  S('other-areas', { cam: [6200, 5600, 9400, 7600], cover: 1, hl: { blades: 0.9, tower: 0.9 }, hotspots: ['blades', 'tower'] }),
  S('final', { cam: WHOLE, cover: 1, hotspots: ['blades', 'tower'] }),
];
