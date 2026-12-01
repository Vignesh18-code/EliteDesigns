import { Group } from 'three';
import { desk, easel, keyboard, laptopOpen, monitorFrame, plant, stool } from '../props';
import { place, type ScreenSource } from '../kit';
import { colourGrade, designBoard, editTimeline } from '../ui-textures';
import { ConceptScene } from './concept-scene';

/** 02 — Editing suite and design desks: the workplace team. */
export class StudioScene extends ConceptScene {
  build() {
    const k = this.kit;
    const accent = this.concept.accent;
    const img = (n: Parameters<typeof k.assets.image>[0]) => k.assets.image(n).image;

    const timeline = editTimeline(img('city'), img('dancer'), img('brand'), accent);
    const grade = colourGrade(img('dancer'), accent);
    const board = designBoard(img('brand'), accent);

    // Editing desk (left): two monitors facing the camera, editor seen from behind.
    this.workstation(-1.3, -1.35, 0, [
      { src: timeline, x: -0.55 },
      { src: grade, x: 0.55 },
    ]);
    this.figure('studio_editor', 1.32, { x: -1.55, z: -0.62, rotY: Math.PI + 0.08 });

    // Design desk (right)
    this.workstation(1.85, -1.85, -0.28, [{ src: board, x: 0, w: 1.15, h: 0.66 }]);
    this.figure('studio_designer', 1.3, { x: 1.95, z: -1.05, rotY: Math.PI - 0.25 });

    // Team
    this.figure('studio_pointing', 1.82, { x: -3.25, z: 0.55, face: [-1.6, -4] });
    this.figure('studio_coffee', 1.7, { x: 3.05, z: 1.45, face: [0.5, -0.5] });
    this.figure('studio_laptop', 1.8, { x: 0.55, z: 0.95, face: [-0.8, -1.6] });
    this.figure('studio_arms', 1.72, { x: -2.35, z: 2.65, face: [0.2, 0.2] });

    // Moodboard easel
    const board3 = new Group();
    board3.add(k.solid(easel(1.35, 0.95), {}));
    board3.add(k.screen('portrait-bw', 0.5, 0.38, { x: -0.36, y: 1.58, z: 0.105 }, { brightness: 1.1, scanlines: 0 }));
    board3.add(k.screen('brand', 0.55, 0.31, { x: 0.3, y: 1.6, z: 0.105 }, { brightness: 1.1, scanlines: 0 }));
    board3.add(k.screen('city', 0.5, 0.28, { x: -0.3, y: 1.12, z: 0.105 }, { brightness: 1.1, scanlines: 0 }));
    board3.add(k.screen('dancer', 0.55, 0.31, { x: 0.32, y: 1.14, z: 0.105 }, { brightness: 1.1, scanlines: 0 }));
    place(board3, { x: 3.65, z: -0.55, face: [0, 6] });
    this.add(board3);
    this.shadow(3.65, -0.55, 0.5, 0.45);

    this.add(k.solid(stool(), { x: 1.35, z: 2.2 }));
    this.shadow(1.35, 2.2, 0.3, 0.4);
    this.add(k.solid(plant(), { x: -4.1, z: -2.0 }));

    // Wall of work
    this.add(k.screen('dancer', 3.4, 1.91, { x: -0.3, y: 2.75, z: -5.6, face: [0, 6] }, { halo: 0.16, brightness: 1.6 }));
    this.add(k.screen(timeline, 2.1, 1.18, { x: -4.4, y: 2.35, z: -4.6, face: [0, 6] }, { halo: 0.12 }));
    this.add(k.screen('brand', 1.9, 1.07, { x: 3.6, y: 2.6, z: -5.0, face: [0, 6] }, { halo: 0.14 }));
    this.add(k.screen('city', 2.4, 1.35, { x: -6.6, y: 2.2, z: -0.8, face: [0, 3] }, { halo: 0.12 }));
    this.add(k.screen(board, 2.3, 1.29, { x: 6.6, y: 2.3, z: -0.6, face: [0, 3] }, { halo: 0.12 }));
    this.add(k.screen('dancer', 3.2, 1.9, { x: -4.7, y: 3.25, z: 3.4, face: [0, 9] }, { brightness: 1.7 }));
    this.add(k.screen('brand', 2.6, 1.6, { x: 5.0, y: 3.0, z: 3.0, face: [0, 9] }, { brightness: 1.25 }));

    this.pools = [
      { x: -1.3, y: 0.6, z: -0.7, radius: 2.7, color: accent, intensity: 1.0 },
      { x: 2.6, y: 0.4, z: 1.4, radius: 2.6, color: '#ffae55', intensity: 0.9 },
      { x: 1.9, y: 0.9, z: -1.3, radius: 1.6, color: '#dfe6ff', intensity: 0.45 },
      { x: -0.3, y: 0.4, z: -4.0, radius: 3.2, color: '#c45cff', intensity: 0.35 },
    ];
  }

  private workstation(x: number, z: number, rotY: number, monitors: { src: ScreenSource; x: number; w?: number; h?: number }[]) {
    const k = this.kit;
    const g = new Group();
    g.add(k.solid(desk(2.3, 0.8, 0.74), {}, { material: k.fine }));
    for (const m of monitors) {
      const w = m.w ?? 0.95;
      const h = m.h ?? 0.54;
      g.add(k.solid(monitorFrame(w, h), { x: m.x, y: 0.76, z: -0.18 }));
      g.add(k.screen(m.src, w, h, { x: m.x, y: 0.76 + 0.42 + h / 2, z: -0.18 + 0.024 }, { brightness: 1.35, scanlines: 0.02 }));
      g.add(k.glow(w * 1.6, 0.9, { color: '#cfd8ff', intensity: 0.14 }, { x: m.x, y: 0.765, z: 0.15, rotX: -Math.PI / 2 }));
    }
    g.add(k.solid(keyboard(), { x: -0.1, y: 0.76, z: 0.16 }));
    if (monitors.length === 1) g.add(k.solid(laptopOpen(), { x: 0.75, y: 0.76, z: 0.05, rotY: -0.3 }));
    place(g, { x, z, rotY });
    this.add(g);
    this.shadow(x, z, 1.1, 0.5);
  }
}
