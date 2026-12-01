import gsap from 'gsap';
import { CONCEPTS, type Concept, type ConceptId } from '../config';

/** Headline, accent scribble, service index and pager over the 3D scene. */
export class Hero {
  private title: HTMLElement;
  private scribble: SVGPathElement;
  private index: HTMLElement;
  private pager: HTMLElement;
  private scribbleLen: number;
  private tl: gsap.core.Timeline | null = null;
  private buttons: HTMLButtonElement[] = [];

  constructor(root: HTMLElement, private onSelect: (id: ConceptId) => void) {
    this.title = root.querySelector<HTMLElement>('[data-title]')!;
    this.scribble = root.querySelector<SVGPathElement>('[data-scribble-path]')!;
    this.index = root.querySelector<HTMLElement>('[data-index]')!;
    this.pager = root.querySelector<HTMLElement>('[data-pager]')!;
    this.scribbleLen = this.scribble.getTotalLength();
    this.scribble.style.strokeDasharray = `${this.scribbleLen}`;
    this.scribble.style.strokeDashoffset = `${this.scribbleLen}`;

    for (const c of CONCEPTS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.id = c.id;
      b.innerHTML = `${c.index}<span>&nbsp;${c.menuLabel}</span>`;
      b.setAttribute('aria-label', c.menuLabel);
      b.addEventListener('click', () => this.onSelect(c.id));
      this.pager.appendChild(b);
      this.buttons.push(b);
    }
  }

  private build(c: Concept) {
    this.title.setAttribute('aria-label', c.title.join(' '));
    this.title.innerHTML = '';
    for (const line of c.title) {
      const l = document.createElement('span');
      l.className = 'hero__line';
      l.setAttribute('aria-hidden', 'true');
      const ghost = document.createElement('span');
      ghost.className = 'hero__ghost';
      ghost.textContent = line;
      const word = document.createElement('span');
      word.className = 'hero__word';
      for (const ch of line) {
        const s = document.createElement('span');
        s.className = 'hero__ch';
        s.textContent = ch === ' ' ? ' ' : ch;
        word.appendChild(s);
      }
      l.append(ghost, word);
      this.title.appendChild(l);
    }
    this.index.textContent = c.index;
    this.pager.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === c.id)));
  }

  private reveal(delay: number) {
    const chars = this.title.querySelectorAll<HTMLElement>('.hero__ch');
    const ghosts = this.title.querySelectorAll<HTMLElement>('.hero__ghost');
    const tl = gsap.timeline({ delay });
    tl.fromTo(
      chars,
      { yPercent: 118, rotate: 4 },
      { yPercent: 0, rotate: 0, duration: 1.15, ease: 'expo.out', stagger: { each: 0.035, from: 'center' } },
      0,
    )
      .fromTo(
        ghosts,
        { opacity: 0.32, letterSpacing: '0.42em', scaleX: 1.08 },
        { opacity: 0, letterSpacing: '0em', scaleX: 1, duration: 1.3, ease: 'expo.out', stagger: 0.08 },
        0.05,
      )
      .fromTo(this.scribble, { strokeDashoffset: this.scribbleLen }, { strokeDashoffset: 0, duration: 1.25, ease: 'power3.inOut' }, 0.45);
    return tl;
  }

  destroy() {
    this.tl?.kill();
    gsap.killTweensOf(this.scribble);
    this.buttons.forEach((b) => b.remove());
  }

  render(c: Concept, mode: 'intro' | 'switch' | 'instant') {
    this.tl?.kill();
    if (mode === 'instant') {
      this.build(c);
      gsap.set(this.title.querySelectorAll('.hero__ch'), { yPercent: 118 });
      return;
    }
    if (mode === 'intro') {
      this.build(c);
      this.tl = this.reveal(0.25);
      return;
    }
    const out = gsap.timeline();
    out
      .to(this.title.querySelectorAll('.hero__ch'), { yPercent: -118, duration: 0.55, ease: 'power3.in', stagger: { each: 0.02, from: 'edges' } }, 0)
      .to(this.scribble, { strokeDashoffset: -this.scribbleLen, duration: 0.55, ease: 'power2.in' }, 0)
      .add(() => {
        this.build(c);
        this.tl = this.reveal(0.15);
      });
    this.tl = out;
  }
}
