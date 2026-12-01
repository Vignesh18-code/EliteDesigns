import { Group, Mesh, Vector3 } from 'three';
import { createGlowMaterial } from '../materials';
import {
  cameraOnTripod,
  jar,
  lensProduct,
  perfumeBottle,
  plinth,
  softboxHead,
  sweep,
  tripod,
} from '../props';
import { place } from '../kit';
import { ConceptScene } from './concept-scene';
import { PlaneGeometry } from 'three';

/** 01 — Product & portrait shoot on a seamless sweep, lit by softboxes. */
export class ShootScene extends ConceptScene {
  private modelSpot = new Vector3(0.15, 1.45, -2.25);

  build() {
    const k = this.kit;
    const accent = this.concept.accent;

    // Seamless paper set
    this.add(k.solid(sweep(3.6, 2.95, 0.85, 1.7), { x: 0.1, z: -3.7 }, { material: k.paper }));

    // Talent and crew
    this.figure('shoot_model', 1.74, { x: 0.15, z: -2.3, face: [1.6, 6] });
    this.figure('shoot_photographer', 1.8, { x: 1.95, z: -0.15, face: [0.15, -2.3] });
    this.figure('shoot_kneel', 1.3, { x: -0.95, z: -0.55, face: [0.15, -2.3] });
    this.figure('shoot_reflector', 1.78, { x: -1.55, z: -1.75, face: [0.3, -2.1] });
    this.figure('shoot_video', 1.8, { x: -3.15, z: 1.05, face: [0.1, -2.0] });
    this.figure('shoot_director', 1.7, { x: 3.35, z: 2.3, face: [-0.5, -1.0] });
    this.figure('shoot_product', 1.8, { x: -2.55, z: 3.05, face: [-1.6, 2.4] });

    // Lighting
    this.softbox(-2.2, -2.05, 1.95, 1.0);
    this.softbox(2.35, -1.75, 2.1, 0.9);
    this.add(k.solid(cameraOnTripod(), { x: 1.0, z: -0.95, face: [0.15, -2.3] }));
    this.shadow(1.0, -0.95, 0.4, 0.4);

    // Product plinths
    this.add(k.solid(plinth(0.62, 1.05, 0.62), { x: 2.55, z: 1.15, rotY: 0.3 }, { material: k.fine }));
    this.add(k.solid(perfumeBottle(1.25), { x: 2.55, y: 1.07, z: 1.15 }, { material: k.sketch }));
    this.shadow(2.55, 1.15, 0.5, 0.5);
    this.add(k.solid(plinth(0.55, 0.9, 0.55), { x: -1.95, z: 2.35, rotY: -0.2 }, { material: k.fine }));
    this.add(k.solid(lensProduct(), { x: -2.02, y: 0.92, z: 2.35 }, { material: k.sketch }));
    this.add(k.solid(jar(1.1), { x: -1.82, y: 0.92, z: 2.42 }, { material: k.sketch }));
    this.shadow(-1.95, 2.35, 0.45, 0.5);

    // Gallery screens
    this.add(k.screen('portrait-bw', 1.5, 1.13, { x: -3.9, y: 2.35, z: -4.9, face: [0, 6] }, { halo: 0.14 }));
    this.add(k.screen('bts', 1.55, 0.87, { x: -1.9, y: 3.1, z: -6.4, face: [0, 6] }, { halo: 0.12 }));
    this.add(k.screen('perfume', 1.7, 0.96, { x: 2.35, y: 2.95, z: -6.1, face: [0, 6] }, { halo: 0.14 }));
    this.add(k.screen('sneaker', 1.3, 0.98, { x: 4.4, y: 2.1, z: -4.2, face: [0, 6] }, { halo: 0.16 }));
    this.add(k.screen('watch', 2.2, 1.65, { x: -6.3, y: 2.1, z: -1.6, face: [0, 3] }, { halo: 0.12 }));
    this.add(k.screen('portrait-man', 2.1, 1.58, { x: 6.4, y: 2.2, z: -1.0, face: [0, 3] }, { halo: 0.12 }));
    // Big panels close to the lens: they only ever read as bright blurred shapes in the corners.
    this.add(k.screen('bts', 3.2, 1.9, { x: -4.7, y: 3.25, z: 3.4, face: [0, 9] }, { brightness: 1.7 }));
    this.add(k.screen('sneaker', 2.6, 1.6, { x: 5.0, y: 3.0, z: 3.0, face: [0, 9] }, { brightness: 1.25 }));

    this.pools = [
      { x: 2.7, y: 0.4, z: 1.2, radius: 2.2, color: '#ffb347', intensity: 1.0 },
      { x: -0.4, y: 0.4, z: -0.6, radius: 2.4, color: accent, intensity: 0.6 },
      { x: -2.9, y: 0.4, z: 1.6, radius: 2.6, color: '#e9e6df', intensity: 0.5 },
      { x: 0.15, y: 0.6, z: -2.4, radius: 1.8, color: '#ffffff', intensity: 0.4 },
    ];
    this.view.focusPoint.set(0.3, 1.1, -1.2);
  }

  private softbox(x: number, z: number, height: number, size: number) {
    const k = this.kit;
    this.add(k.solid(tripod(height, 0.42, 0.5), { x, z }));
    const head = new Group();
    head.add(k.solid(softboxHead(size, 0.5), {}));
    const diffuser = new Mesh(
      new PlaneGeometry(size * 1.0, size * 1.0),
      createGlowMaterial({ color: '#ffffff', intensity: 0.55, shape: 1, softness: 0.3 }),
    );
    diffuser.position.z = 0.01;
    head.add(diffuser);
    place(head, { x, y: height + 0.05, z });
    head.lookAt(this.modelSpot);
    this.add(head);
  }
}
