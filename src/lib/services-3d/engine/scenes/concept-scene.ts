import { Group, Object3D, Vector3 } from 'three';
import type { Concept } from '../../config';
import type { FigureName } from '../assets';
import type { Kit, Place } from '../kit';

export interface PoolDef {
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
  intensity: number;
}

export interface View {
  pos: Vector3;
  target: Vector3;
  /** World point kept sharp; the central group of the scene. */
  focusPoint: Vector3;
  range: number;
  bokeh: number;
  /** Bloom strength while this scene is on screen. */
  bloom: number;
}

export abstract class ConceptScene {
  group = new Group();
  pools: PoolDef[] = [];
  shadows: { x: number; z: number; r: number; s: number }[] = [];
  view: View = {
    pos: new Vector3(0, 1.62, 8.6),
    target: new Vector3(0, 1.0, 0),
    focusPoint: new Vector3(0, 1.1, -1.1),
    range: 4.2,
    bokeh: 3.4,
    bloom: 1.05,
  };

  constructor(protected kit: Kit, public concept: Concept) {
    this.group.name = concept.id;
  }

  abstract build(): void;

  update(_time: number, _delta: number) {}

  setTheme(_light: boolean) {}

  protected add<T extends Object3D>(obj: T) {
    this.group.add(obj);
    return obj;
  }

  protected figure(name: FigureName, height: number, p: Place, opts?: Parameters<Kit['figure']>[3]) {
    const f = this.kit.figure(name, height, p, opts);
    this.shadows.push({ x: f.position.x, z: f.position.z, r: f.userData.footprint ?? 0.45, s: 0.7 });
    return this.add(f);
  }

  protected shadow(x: number, z: number, r = 0.45, s = 0.6) {
    this.shadows.push({ x, z, r, s });
  }
}
