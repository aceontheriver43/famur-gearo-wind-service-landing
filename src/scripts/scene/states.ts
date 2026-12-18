// 12 stanów podróży przez turbinę. Kolejność odpowiada structure.json → journeyStates.
// Kamera: orbita wokół punktu docelowego (azymut, elewacja, odległość). Wszystkie wartości liczbowe są interpolowane między stanami.
import type { GroupId } from './turbine-model';

export interface SceneState {
  id: string;
  tx: number; ty: number; tz: number; az: number; el: number; dist: number;
  fit: number;         // połowa szerokości kadrowanego obiektu (jedn. świata); na wąskich ekranach kamera oddala się tak, by obiekt się zmieścił
  cover: number;       // przezroczystość obudowy gondoli (1 = pełna)
  shell: number;       // krycie wieży i łopat
  gbX: number;         // rozstrzelenie przekładni 0..1
  shX: number;         // rozstrzelenie wału i łożysk 0..1
  hl: Partial<Record<GroupId, number>>; // podświetlenia grup 0..1
  hotspots: string[];
}

const S = (id: string, v: Omit<SceneState, 'id' | 'hl' | 'hotspots'> & { hl?: SceneState['hl']; hotspots?: string[] }): SceneState => ({ id, hl: {}, hotspots: [], ...v });

export const STATES: SceneState[] = [
  S('overview', { tx: 0, ty: -4.2, tz: 1.5, az: 0.62, el: 0.1, dist: 58, fit: 9.5, cover: 1, shell: 1, gbX: 0, shX: 0, hotspots: ['blades', 'tower'] }),
  S('nacelle', { tx: 0, ty: 0, tz: 0.2, az: 0.78, el: 0.2, dist: 25, fit: 4.6, cover: 1, shell: 0.55, gbX: 0, shX: 0, hotspots: ['blades'] }),
  S('cutaway', { tx: 0, ty: 0, tz: -0.6, az: 0.85, el: 0.24, dist: 19, fit: 5.2, cover: 0.1, shell: 0.3, gbX: 0, shX: 0 }),
  S('drivetrain', { tx: 0, ty: 0, tz: -0.4, az: 1.25, el: 0.14, dist: 17, fit: 5.4, cover: 0.05, shell: 0.2, gbX: 0, shX: 0,
    hl: { shaft: 0.5, bearings: 0.5, gearbox: 0.5, hss: 0.5, generator: 0.5 }, hotspots: ['main-bearing', 'main-shaft', 'gearbox', 'hss', 'generator'] }),
  S('gearbox', { tx: 0, ty: 0, tz: -0.3, az: 0.95, el: 0.26, dist: 10.5, fit: 2.6, cover: 0.04, shell: 0.15, gbX: 0, shX: 0, hl: { gearbox: 1 }, hotspots: ['gearbox'] }),
  S('gearbox-exploded', { tx: 0, ty: 0.5, tz: 0.4, az: 0.62, el: 0.32, dist: 15, fit: 4.4, cover: 0.04, shell: 0.12, gbX: 1, shX: 0, hl: { gearbox: 1 }, hotspots: ['gearbox'] }),
  S('main-shaft', { tx: 0, ty: 0, tz: 2.1, az: 1.0, el: 0.22, dist: 9, fit: 3.4, cover: 0.04, shell: 0.15, gbX: 0, shX: 0, hl: { shaft: 1, bearings: 0.7 }, hotspots: ['main-shaft', 'main-bearing'] }),
  S('main-shaft-exploded', { tx: 0, ty: 0.3, tz: 2.1, az: 0.78, el: 0.3, dist: 12.5, fit: 3.8, cover: 0.04, shell: 0.12, gbX: 0, shX: 1, hl: { shaft: 1, bearings: 0.7, cms: 0.0 }, hotspots: ['main-shaft'] }),
  S('service-view', { tx: 0, ty: 0.2, tz: 0.4, az: -0.85, el: 0.24, dist: 17, fit: 5.4, cover: 0.05, shell: 0.2, gbX: 0, shX: 0, hl: { bearings: 0.9, hss: 0.9, shaft: 0.4 }, hotspots: ['main-bearing', 'hss'] }),
  S('other-areas', { tx: 0, ty: -3.8, tz: 2, az: 0.5, el: 0.12, dist: 50, fit: 9.5, cover: 0.3, shell: 1, gbX: 0, shX: 0, hl: { blades: 0.9, tower: 0.8, cms: 1 }, hotspots: ['blades', 'tower', 'cms'] }),
  S('reassembly', { tx: 0, ty: 0, tz: -0.5, az: 0.95, el: 0.2, dist: 20, fit: 5.4, cover: 0.12, shell: 0.3, gbX: 0, shX: 0, hl: { gearbox: 0.4, shaft: 0.4, bearings: 0.4 } }),
  S('final', { tx: 0, ty: -3.8, tz: 1.5, az: 0.55, el: 0.1, dist: 58, fit: 9.5, cover: 1, shell: 1, gbX: 0, shX: 0, hotspots: ['blades', 'tower'] }),
];

export const HOTSPOT_GROUP: Record<string, GroupId> = {
  blades: 'blades', 'main-bearing': 'bearings', 'main-shaft': 'shaft', gearbox: 'gearbox', hss: 'hss', generator: 'generator', tower: 'tower', cms: 'cms',
};

export const HERO_STATE: SceneState = S('hero', { tx: 0, ty: -3.8, tz: 1.6, az: 0.6, el: 0.12, dist: 62, fit: 9.5, cover: 0.32, shell: 1, gbX: 0, shX: 0, hl: { gearbox: 0.25, shaft: 0.25 } });
