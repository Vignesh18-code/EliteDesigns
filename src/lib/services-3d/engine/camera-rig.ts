import { MathUtils, PerspectiveCamera, Vector2, Vector3 } from 'three';
import type { View } from './scenes/concept-scene';

const BASE_VFOV = 30;
const BASE_ASPECT = 16 / 9;
const BASE_HFOV = 2 * Math.atan(Math.tan(MathUtils.degToRad(BASE_VFOV / 2)) * BASE_ASPECT);

/** Slow idle drift, pointer parallax, intro dolly and scroll lift. */
export class CameraRig {
  basePos = new Vector3();
  baseTarget = new Vector3();
  pointer = new Vector2();
  private smooth = new Vector2();
  /** 0 = pulled back for the intro, 1 = resting. */
  intro = { t: 1 };
  scroll = 0;
  private pos = new Vector3();
  private target = new Vector3();
  private extraBack = 0;
  private extraLift = 0;

  constructor(public camera: PerspectiveCamera, private reduced: boolean) {}

  setView(view: View) {
    this.basePos.copy(view.pos);
    this.baseTarget.copy(view.target);
  }

  setPointer(nx: number, ny: number) {
    this.pointer.set(nx, ny);
  }

  resize(aspect: number) {
    let vfov = BASE_VFOV;
    if (aspect < BASE_ASPECT) {
      vfov = MathUtils.radToDeg(2 * Math.atan(Math.tan(BASE_HFOV / 2) / aspect));
    }
    // Tall screens crop to the centre of the set instead of shrinking it into a strip.
    this.camera.fov = Math.min(vfov, aspect < 0.8 ? 40 : 50);
    this.extraBack = aspect < 1 ? (1 - aspect) * 0.8 : 0;
    this.extraLift = aspect < 1 ? (1 - aspect) * 0.3 : 0;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(time: number, delta: number) {
    const ease = 1 - Math.exp(-delta * (this.reduced ? 1.2 : 2.4));
    this.smooth.lerp(this.pointer, ease);

    const intro = 1 - this.intro.t;
    const drift = this.reduced ? 0 : 1;
    const px = this.smooth.x;
    const py = this.smooth.y;

    this.pos.copy(this.basePos);
    this.pos.x += px * 0.6 + Math.sin(time * 0.13) * 0.18 * drift;
    this.pos.y += -py * 0.2 + Math.sin(time * 0.21) * 0.05 * drift - this.scroll * 0.5 + intro * 0.9;
    this.pos.z += this.extraBack + intro * 5.0 + Math.sin(time * 0.09) * 0.12 * drift;

    this.target.copy(this.baseTarget);
    this.target.x += px * 0.22;
    this.target.y += -py * 0.1 - this.scroll * 0.9 + intro * 0.25 + this.extraLift;

    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.target);
    this.camera.rotateZ(Math.sin(time * 0.17) * 0.004 * drift - px * 0.01);
  }
}
