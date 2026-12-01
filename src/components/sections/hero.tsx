import TeamTooltipCorner from "@/components/team-tooltip-corner";
import { withBasePath } from "@/lib/base-path";

export default function Hero() {
  return (
    <section
      id="hero"
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-950"
    >
      <video
        className="absolute inset-0 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
      >
        <source src={withBasePath("/new.mp4")} type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-black/50" />
      <div className="hero-top-glow" aria-hidden="true" />
      <TeamTooltipCorner />
    </section>
  );
}
