import Image from "next/image";
import { withBasePath } from "@/lib/base-path";

const CLIENT_LOGO_DIR = "/Client Logos";

// width/height are 2x the on-screen size so Next serves a sharp logo, not the full source file.
const logos = [
  { file: "Clarke Gable.png", alt: "Clarke Gable", width: 163, height: 96 },
  { file: "Connext.png", alt: "Connext", width: 582, height: 96 },
  { file: "Battery Pro.png", alt: "Battery Pro", width: 115, height: 96 },
  { file: "Manipal.png", alt: "Manipal", width: 469, height: 96 },
  { file: "Roundtrip.png", alt: "Roundtrip", width: 120, height: 96 },
  { file: "John Barrel.png", alt: "John Barrel", width: 318, height: 96 },
  { file: "Silk Road.png", alt: "Silk Road", width: 115, height: 96 },
  { file: "SuGandh.png", alt: "SuGandh", width: 519, height: 96 },
  { file: "Freya.png", alt: "Freya", width: 276, height: 96 },
  { file: "OTTO.png", alt: "OTTO", width: 178, height: 96 },
  { file: "MW.png", alt: "Minister White", width: 352, height: 96 },
  { file: "S.R. Scales.png", alt: "S.R. Scales", width: 104, height: 96 },
  { file: "Vastra.png", alt: "Vastra", width: 301, height: 96 },
  { file: "Behind the Karats.png", alt: "Behind the Karats", width: 150, height: 96 },
  { file: "JITO CHENNAI.png", alt: "JITO Chennai", width: 237, height: 96 },
  { file: "Wolcut.png", alt: "Wolcut", width: 272, height: 96 },
  { file: "JITO CHENNAI PLUS.png", alt: "JITO Chennai Plus", width: 237, height: 96 },
  { file: "SUSPL.png", alt: "SUSPL", width: 322, height: 96 },
];

function logoSrc(file: string) {
  return withBasePath(`${CLIENT_LOGO_DIR}/${file}`);
}

export default function ClientLogos() {
  const loop = [...logos, ...logos];

  return (
    <section className="relative overflow-hidden py-16" aria-label="Client logos">
      <div
        className="group relative w-full overflow-hidden"
        style={{
          maskImage:
            "linear-gradient(to right, transparent, black 12%, black 88%, transparent)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent, black 12%, black 88%, transparent)",
        }}
      >
        <div className="logo-marquee-track flex w-max items-center gap-14 sm:gap-16 lg:gap-20">
          {loop.map((logo, index) => (
            <div
              key={`${logo.file}-${index}`}
              className="flex h-12 shrink-0 items-center opacity-70 transition-opacity duration-300 hover:opacity-100 sm:h-14"
            >
              <Image
                src={logoSrc(logo.file)}
                alt={logo.alt}
                width={logo.width}
                height={logo.height}
                sizes="320px"
                quality={90}
                className="h-10 w-auto max-w-none object-contain sm:h-12"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
