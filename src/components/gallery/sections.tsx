/* eslint-disable @next/next/no-img-element --
   Photos resolve at runtime (local file first, original site second), which next/image cannot express. */

/*
 * Markup for the Gallery sections. They are static shells: the engine in
 * src/lib/gallery fills the `data-slot` containers and wires the animations
 * once <GalleryRoot> mounts. Class names are styled in src/lib/gallery/styles.css.
 */

import { withBasePath } from "@/lib/base-path";

/** Four cards that slide in from the right as the section scrolls into view. */
export function SelectionSection() {
  return (
    <section className="selection" aria-label="Our selection">
      <div className="selection__cards" data-slot="selection" />
    </section>
  );
}

/** Full-height statement over a photo; the words fly in with scroll. */
export function StatementSection({ contactHref = "#contact" }: { contactHref?: string }) {
  return (
    <section className="about">
      <div className="about__bg">
        <img data-m="2025/10/galleryplay_about.webp" alt="" />
      </div>
      <div className="about__shade" />
      <div className="about__inner wrap">
        <h2 className="t-32 about__text" data-fly>
          Rooted in top-level football, fluent in branding, PR, content, campaigns. Gallery Play positions athletes, clubs,
          brands where they belong: at the heart of culture.
        </h2>
        <a className="btn btn--white fade-up" href={withBasePath(contactHref)}>
          Start the conversation
        </a>
      </div>
    </section>
  );
}

/** "Work that speaks louder than words" with the spinning 3D project ring. */
export function WorkSection() {
  return (
    <section className="work" id="projects">
      <div className="work__map">
        <img data-m="2025/10/map_europe_darkgrey.svg" alt="" />
      </div>
      <div className="grad-top" />
      <div className="work__head wrap">
        <h2 className="t-128 center" data-words="work">
          Work
          <br />
          that
          <br />
          speaks
          <br />
          louder
          <br />
          than
          <br />
          words.
        </h2>
      </div>
      <div className="carousel">
        <div className="carousel__list" data-slot="ring" />
      </div>
      <div className="work__foot wrap">
        <p className="body work__copy fade-up">
          From shirt launches and transfer announcements to player branding and cultural collaborations. Our work tells
          stories that last beyond the game.
        </p>
        <div className="btn-row">
          <a className="btn btn--white fade-up" href="#contact">
            Get in touch
          </a>
          <a className="btn btn--ghost fade-up" href="#services">
            Learn more
          </a>
        </div>
      </div>
      <div className="work__spacer" />
    </section>
  );
}

/** "Creative precision. Cultural depth." with the three expanding cards. */
export function ServicesSection() {
  return (
    <section className="services light" id="services">
      <div className="wrap services__inner">
        <h2 className="t-128 center" data-words>
          Creative precision. Cultural depth.
        </h2>
        <p className="body services__copy fade-up">
          We tailor every collaboration to the client. Brands, athletes, clubs and federations.
        </p>
        <div className="cards fade-up" data-slot="cards" />
        <a className="btn btn--dark fade-up" href="#contact">
          Let&apos;s get started
        </a>
      </div>
    </section>
  );
}

/** Athletes slider and the platform statement with the cursor image trail, over the pitch lines. */
export function PitchSection() {
  return (
    <div className="pitch">
      <div className="pitch__lines" aria-hidden="true">
        <div />
        <div />
        <div />
        <div />
        <div />
        {[2, 3, 4, 5, 6].map((k) => (
          <i key={k} className="arc" style={{ "--k": k } as React.CSSProperties} />
        ))}
      </div>
      <div className="grad-top" />
      <div className="grad-bottom" />

      <section className="athletes" id="athletes">
        <h2 className="t-32 center fade-up">Players we&apos;ve worked with</h2>
        <div className="fade-up">
          <div className="tabs">
            <button className="tab is-active" type="button" data-tab="all" aria-pressed="true">
              All Athletes
            </button>
            <button className="tab" type="button" data-tab="exclusive" aria-pressed="false">
              Gallery Play Exclusive
            </button>
          </div>
          <div className="slider" data-slot="slider" />
        </div>
      </section>

      <section className="platform" data-trail>
        <div className="platform__inner">
          <p className="platform__text" data-chars>
            Gallery Play is building a creative platform where sport intersects with fashion, art, design and lifestyle.
            From iconic campaigns to cultural collaborations — our ambition is to shape the next era of sports
            communication.
          </p>
          <div className="btn-row">
            <a className="btn btn--white fade-up" href="#contact">
              Get in touch
            </a>
            <a className="btn btn--ghost fade-up" href="#faq">
              Check out FAQ
            </a>
          </div>
        </div>
      </section>

    </div>
  );
}

/** "Ready to play at the highest level?" */
export function CtaSection() {
  return (
    <section className="cta light">
      <div className="cta__media">
        <img data-m="2025/10/ready-to-play.webp" alt="" />
      </div>
      <div className="cta__content">
        <h2 className="t-128" data-words>
          Ready to play at the highest level?
        </h2>
        <a className="btn btn--dark fade-up" href="#contact">
          Start the conversation
        </a>
      </div>
    </section>
  );
}

/** Contact heading and form. The form is not connected to a mail service yet. */
export function ContactSection() {
  return (
    <section className="contact" id="contact">
      <div className="pitch__lines" aria-hidden="true">
        <div />
        <div />
        <div />
        <div />
        <div />
      </div>
      <div className="grad-top" />
      <div className="grad-bottom" />
      <div className="wrap contact__inner">
        <h2 className="t-128 justify" data-words>
          Let&apos;s bring your vision to life
        </h2>
        <form className="form fade-up" data-form noValidate>
          <input className="half" type="text" name="first" placeholder="First Name" aria-label="First name" autoComplete="given-name" required />
          <input className="half" type="text" name="last" placeholder="Last Name" aria-label="Last name" autoComplete="family-name" required />
          <input className="half" type="email" name="email" placeholder="Email" aria-label="Email" autoComplete="email" required />
          <input className="half" type="tel" name="phone" placeholder="Phone" aria-label="Phone" autoComplete="tel" />
          <textarea name="message" rows={4} placeholder="Message" aria-label="Message" />
          <label className="check">
            <input type="checkbox" name="accept" required />{" "}
            <span>
              I accept Gallery Play&apos;s <a href="/privacy-policy">Privacy Policy</a>
            </span>
          </label>
          <button className="form__send" type="submit">
            Send
          </button>
          <p className="form__note" data-form-note role="status" hidden />
        </form>
      </div>
    </section>
  );
}

export function FaqSection() {
  return (
    <section className="faq light" id="faq">
      <div className="wrap faq__inner">
        <h2 className="t-128 fade-up">FAQ</h2>
        <div className="accordion fade-up" data-slot="accordion" />
      </div>
    </section>
  );
}

export function GalleryFooter() {
  return (
    <footer className="footer">
      <div className="grad-top" />
      <div className="footer__bar wrap">
        <p className="dim">© 2026 GALLERY PLAY</p>
        <div className="footer__legal">
          <a className="dim" href="/privacy-policy">
            Privacy Policy
          </a>
          <a className="dim" href="/cookie-policy">
            Cookie Policy
          </a>
          <a className="dim" href="/terms-conditions">
            Terms &amp; Conditions
          </a>
        </div>
        <a className="dim footer__credit" href="http://creatorsagency.be/">
          website by <span>■ CREATORS AGENCY</span>
        </a>
      </div>
    </footer>
  );
}
