/*
 * Content for the About page. Edit text, photos and videos here.
 * Files live in /public (portrait and posters in /public/about, videos in /public/work).
 */
import { withBasePath } from "@/lib/base-path";

export const hero = {
  label: "About",
  /** Each entry is one line of the headline. */
  title: ["One partner.", "Full-scale execution."],
  text: "From identity systems to digital experiences, I stay close to both the big picture and the final detail.",
  /** The three facts under the line: left, middle, right. */
  facts: ["Creative studio", "Photo / Video & Design / Digital Tech", "Working worldwide"],
  portrait: {
    src: withBasePath("/about/portrait.webp"),
    /**
     * Greyscale depth map for the cursor parallax: white = near the camera, black = far.
     * Replace it together with the photo (any depth-map tool works; same framing as the photo).
     */
    depth: withBasePath("/about/portrait-depth.png"),
    /** Point that stays still while the rest moves (between the eyes), in 0–1 image coordinates. */
    anchor: [0.449, 0.393] as [number, number],
    alt: "",
  },
};

export interface WorkCard {
  name: string;
  /** Shown as "status · kind · services" above the name. */
  status: string;
  kind: string;
  services: string[];
  poster: string;
  video: string;
  href?: string;
  /** object-position for the card picture. */
  focus?: string;
}

export const workCards: WorkCard[] = [
  {
    name: "Vastra Menswear",
    status: "Live",
    kind: "Menswear",
    services: ["Video", "Editing", "Motion"],
    poster: withBasePath("/about/vastra-menswear.jpg"),
    video: withBasePath("/work/vastra-menswear.mp4"),
    focus: "50% 45%",
  },
  {
    name: "S.R. Scales",
    status: "Live",
    kind: "Jewellery",
    services: ["Photo", "Video", "Design"],
    poster: withBasePath("/about/reel-4.jpg"),
    video: withBasePath("/work/reel-4.mp4"),
    focus: "50% 40%",
  },
  {
    name: "Behind the Karats",
    status: "Live",
    kind: "Podcast",
    services: ["Video", "Editing", "Design"],
    poster: withBasePath("/about/reel-2.jpg"),
    video: withBasePath("/work/reel-2.mp4"),
    focus: "50% 50%",
  },
  {
    name: "Connext",
    status: "Live",
    kind: "Mobility",
    services: ["Video", "Motion", "Social"],
    poster: withBasePath("/about/reel-5.jpg"),
    video: withBasePath("/work/reel-5.mp4"),
    focus: "50% 55%",
  },
  {
    name: "Khazanchi Jewellers",
    status: "Live",
    kind: "Jewellery",
    services: ["Video", "Editing", "Social"],
    poster: withBasePath("/about/reel-1.jpg"),
    video: withBasePath("/work/reel-1.mp4"),
    focus: "50% 40%",
  },
];
