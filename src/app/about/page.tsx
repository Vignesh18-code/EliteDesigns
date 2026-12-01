/* eslint-disable @next/next/no-img-element --
   The portrait is drawn by a WebGL shader from this same <img>, so it must stay a plain element. */
import type { Metadata } from "next";
import Link from "next/link";
import AboutRoot from "@/components/about/about-root";
import { hero, workCards } from "@/lib/about/data";

export const metadata: Metadata = {
  title: "About — Elite Designs",
  description: hero.text,
};

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default function AboutPage() {
  return (
    <main>
      <AboutRoot>
        {/* 1. One partner. Full-scale execution. */}
        <section className="ab-hero" aria-labelledby="ab-title">
          <div
            className="ab-hero__media"
            data-portrait
            data-depth={hero.portrait.depth}
            data-anchor={hero.portrait.anchor.join(",")}
          >
            <img src={hero.portrait.src} alt={hero.portrait.alt} fetchPriority="high" />
            <canvas aria-hidden="true" />
          </div>
          <div className="ab-hero__content">
            <p className="ab-hero__label" data-intro="label">
              {hero.label}
            </p>
            <h1 className="ab-hero__title" id="ab-title" data-intro="title">
              {hero.title.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h1>
            <p className="ab-hero__text" data-intro="text">
              {hero.text}
            </p>
            <div className="ab-hero__line" data-intro="line" />
            <div className="ab-hero__facts">
              <p data-intro="fact">{hero.facts[0]}</p>
              <div>
                <p data-intro="fact">{hero.facts[1]}</p>
                <p data-intro="fact">{hero.facts[2]}</p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Work that moves. */}
        <section className="wk" id="work" style={{ "--n": workCards.length } as React.CSSProperties}>
          <div className="wk-stage">
            <canvas className="wk-glass" aria-hidden="true" />
            <div className="wk-back">
              <h2 className="wk-title" aria-label="Work that moves.">
                <span aria-hidden="true">Work</span>
                <span aria-hidden="true">that</span>
                <span className="wk-window" aria-hidden="true">
                  {workCards.map((card, i) => (
                    <video
                      key={card.video}
                      className={i === 0 ? "is-on" : undefined}
                      muted
                      loop
                      playsInline
                      preload="none"
                      poster={card.poster}
                    >
                      <source src={card.video} type="video/mp4" />
                    </video>
                  ))}
                </span>
                <span className="accent" aria-hidden="true">
                  moves.
                </span>
              </h2>
            </div>
            <ol className="wk-deck">
              {workCards.map((card, i) => {
                const inner = (
                  <>
                    <span className="wk-pic" aria-hidden="true">
                      <span className="wk-shot">
                        <img src={card.poster} alt="" loading="lazy" style={{ objectPosition: card.focus ?? "50% 50%" }} />
                      </span>
                    </span>
                    <span className="wk-meta label">
                      <span>{card.status}</span>
                      <span>{card.kind}</span>
                      <span>{card.services.join(" · ")}</span>
                    </span>
                    <span className="wk-row">
                      <span className="wk-name">
                        <sup>{String(i + 1).padStart(2, "0")}</sup>
                        {card.name}
                      </span>
                      <span className="wk-arrow" aria-hidden="true">
                        ↗︎
                      </span>
                    </span>
                    <i className="wk-sheen" aria-hidden="true" />
                    <i className="wk-dim" aria-hidden="true" />
                  </>
                );
                return (
                  <li
                    key={card.name}
                    className="wk-card"
                    data-slug={slug(card.name)}
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    <Link className="wk-link" href={card.href ?? "/works"}>
                      {inner}
                    </Link>
                  </li>
                );
              })}
              <li className="wk-hold" aria-hidden="true" />
            </ol>
          </div>
          <div className="wk-peek" aria-hidden="true">
            {workCards.map((card) => (
              <video key={card.video} data-slug={slug(card.name)} muted loop playsInline preload="none" poster={card.poster}>
                <source src={card.video} type="video/mp4" />
              </video>
            ))}
          </div>
        </section>
      </AboutRoot>
    </main>
  );
}
