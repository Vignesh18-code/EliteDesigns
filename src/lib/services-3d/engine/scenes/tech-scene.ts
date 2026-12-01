import { Color, Group } from 'three';
import { createGlowPlatform, EnergyGlobe } from '../globe';
import { createSilhouetteMaterial } from '../materials';
import { adsDashboard, aiChat, appScreen, socialFeed, websiteMock } from '../ui-textures';
import { ConceptScene } from './concept-scene';

const CENTER = { x: 0, z: -1.45 };
const PLATFORM_TOP = 0.1;
const GLOBE_RADIUS = 1.0;

/** 03 — Social, Meta ads, web, apps and AI around a figure inside an energy globe. */
export class TechScene extends ConceptScene {
  private globe!: EnergyGlobe;
  private floaters: { obj: Group; baseY: number; phase: number }[] = [];

  build() {
    const k = this.kit;
    const accent = this.concept.accent;
    const gold = new Color(accent);
    const img = (n: Parameters<typeof k.assets.image>[0]) => k.assets.image(n).image;

    // Platform, globe and the person inside it
    const platform = createGlowPlatform(1.4, gold);
    platform.position.set(CENTER.x, 0, CENTER.z);
    this.add(platform);

    this.figure(
      'tech_center',
      1.82,
      { x: CENTER.x, y: PLATFORM_TOP, z: CENTER.z, face: [0, 9] },
      { material: createSilhouetteMaterial(new Color(accent).lerp(new Color('#ffffff'), 0.45)), lines: false },
    );

    this.globe = new EnergyGlobe({ radius: GLOBE_RADIUS, color: gold });
    this.globe.position.set(CENTER.x, PLATFORM_TOP + GLOBE_RADIUS * 0.98, CENTER.z);
    this.add(this.globe);

    // The team around it
    this.figure('tech_phone', 1.7, { x: -3.05, z: 1.15, face: [-0.6, -1.5] });
    this.figure('tech_vr', 1.8, { x: 3.05, z: 0.75, face: [0.3, -1.45] });
    this.figure('tech_selfie', 1.68, { x: -1.75, z: 2.75, face: [-0.4, 7] });
    this.figure('tech_tablet', 1.8, { x: 2.15, z: 2.55, face: [-0.6, -0.6] });

    // Floating interfaces, dimmer than the globe like the reference's screens
    const feed = socialFeed(img('cafe'), accent);
    const app = appScreen(img('serum'), accent);
    const ads = adsDashboard(accent);
    const web = websiteMock(img('arch'), accent);
    const ai = aiChat(accent);
    this.floater(k.screen(feed, 0.62, 1.26, { x: -2.25, y: 1.85, z: -0.95, face: [0, 7] }, { brightness: 1.15, scanlines: 0.02 }));
    this.floater(k.screen(app, 0.62, 1.26, { x: 2.3, y: 1.75, z: -0.85, face: [0, 7] }, { brightness: 1.15, scanlines: 0.02 }));
    this.floater(k.screen(ads, 2.0, 1.25, { x: -3.75, y: 2.35, z: -2.9, face: [0, 6] }, { brightness: 1.1 }));
    this.floater(k.screen(web, 2.0, 1.25, { x: 3.85, y: 2.35, z: -3.0, face: [0, 6] }, { brightness: 1.1 }));
    this.floater(k.screen(ai, 1.6, 1.2, { x: -1.95, y: 2.75, z: -5.4, face: [0, 6] }, { brightness: 1.1 }));

    this.add(k.screen('serum', 1.3, 1.3, { x: 1.95, y: 2.7, z: -6.2, face: [0, 6] }, { brightness: 1.05 }));
    this.add(k.screen('cafe', 1.0, 1.25, { x: 0.15, y: 3.0, z: -7.4, face: [0, 6] }, { brightness: 1.05 }));
    this.add(k.screen(ads, 2.4, 1.5, { x: -6.6, y: 2.2, z: -0.8, face: [0, 3] }, { brightness: 1.05 }));
    this.add(k.screen(web, 2.4, 1.5, { x: 6.6, y: 2.3, z: -0.6, face: [0, 3] }, { brightness: 1.05 }));
    this.add(k.screen('serum', 3.2, 1.9, { x: -4.7, y: 3.25, z: 3.4, face: [0, 9] }, { brightness: 1.5 }));
    this.add(k.screen('arch', 2.6, 1.6, { x: 5.0, y: 3.0, z: 3.0, face: [0, 9] }, { brightness: 1.2 }));

    this.pools = [
      { x: CENTER.x, y: 0.5, z: CENTER.z, radius: 3.0, color: accent, intensity: 1.25 },
      { x: 2.8, y: 0.4, z: 1.7, radius: 2.2, color: '#ffe2b0', intensity: 0.3 },
      { x: -3.0, y: 0.4, z: 1.1, radius: 2.4, color: '#4d7dff', intensity: 0.3 },
      { x: 0, y: 0.5, z: -5.0, radius: 3.0, color: '#ff8a3d', intensity: 0.2 },
    ];
    this.view.target.set(0, 0.95, -0.6);
    this.view.focusPoint.set(CENTER.x, 1.1, CENTER.z);
    this.view.bloom = 1.25;
  }

  private floater(obj: Group) {
    this.floaters.push({ obj, baseY: obj.position.y, phase: Math.random() * Math.PI * 2 });
    this.add(obj);
  }

  update(time: number, delta: number) {
    this.globe.update(delta);
    for (const f of this.floaters) f.obj.position.y = f.baseY + Math.sin(time * 0.8 + f.phase) * 0.05;
  }
}
