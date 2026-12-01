import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Concept } from '../config';

gsap.registerPlugin(ScrollTrigger);

const ARROW = '<svg class="services__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';

/** Below-the-fold content: word-by-word statement, services list and next-service link. */
export class Sections {
  private statement: HTMLElement;
  private label: HTMLElement;
  private summary: HTMLElement;
  private services: HTMLElement;
  private nextTitle: HTMLElement;
  private nextBtn: HTMLElement;
  private words: { el: HTMLElement; hot: boolean }[] = [];
  private progress = 0;
  private triggers: ScrollTrigger[] = [];
  private reveal: gsap.core.Tween | null = null;

  constructor(root: HTMLElement, private onNext: () => void) {
    this.statement = root.querySelector<HTMLElement>('[data-statement]')!;
    this.label = root.querySelector<HTMLElement>('[data-label]')!;
    this.summary = root.querySelector<HTMLElement>('[data-summary]')!;
    this.services = root.querySelector<HTMLElement>('[data-services]')!;
    this.nextTitle = root.querySelector<HTMLElement>('[data-next-title]')!;
    this.nextBtn = root.querySelector<HTMLElement>('[data-next]')!;
    this.nextBtn.addEventListener('click', this.onNext);
    root.querySelectorAll('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));

    this.triggers.push(ScrollTrigger.create({
      trigger: this.statement,
      start: 'top 85%',
      end: 'bottom 45%',
      scrub: true,
      onUpdate: (self) => {
        this.progress = self.progress;
        this.paint();
      },
    }));
  }

  destroy() {
    this.nextBtn.removeEventListener('click', this.onNext);
    this.reveal?.scrollTrigger?.kill();
    this.reveal?.kill();
    this.triggers.forEach((t) => t.kill());
  }

  render(c: Concept, next: Concept) {
    const hot = c.highlight.map((w) => w.toLowerCase());
    this.statement.innerHTML = '';
    this.words = c.statement.split(' ').map((w, i, arr) => {
      const span = document.createElement('span');
      span.className = 'w';
      span.textContent = w;
      this.statement.appendChild(span);
      if (i < arr.length - 1) this.statement.appendChild(document.createTextNode(' '));
      return { el: span, hot: hot.includes(w.toLowerCase().replace(/[^a-z.]/g, '')) || hot.includes(w.toLowerCase()) };
    });
    this.paint();

    this.label.textContent = `( ${c.label} )`;
    this.summary.textContent = c.summary;
    this.services.innerHTML = c.services
      .map((s, i) => `<li><span class="services__num">${String(i + 1).padStart(2, '0')}</span><span class="services__name">${s}</span>${ARROW}</li>`)
      .join('');
    this.nextTitle.textContent = next.menuLabel;

    this.reveal?.scrollTrigger?.kill();
    this.reveal?.kill();
    this.reveal = gsap.fromTo(
      this.services.children,
      { y: 30, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.06,
        scrollTrigger: { trigger: this.services, start: 'top 85%', once: true },
      },
    );
  }

  private paint() {
    const n = this.words.length;
    const spread = 4;
    this.words.forEach(({ el, hot }, i) => {
      const t = Math.min(1, Math.max(0, (this.progress * (n + spread) - i) / spread));
      const to = hot ? 'var(--accent)' : 'var(--fg)';
      el.style.color = `color-mix(in srgb, ${to} ${Math.round(t * 100)}%, var(--dim))`;
    });
  }
}
