/*
 * Content for the Gallery sections (Works page and the blocks under the 3D service hero).
 * Photo paths are relative to the original uploads folder: each file is looked up in
 * /public/gallery/media/<filename> first and only then on the live site, so dropping the
 * files into that folder makes the pages fully self-hosted.
 */

import { withBasePath } from "@/lib/base-path";

export interface SelectionCard {
  title: string;
  /** May contain <br> for the line break. */
  desc: string;
  color: string;
  /** A file in /public, used as is. */
  src?: string;
  /** An uploads path, resolved like the other photos. */
  img?: string;
  href: string;
  /** Optional logo for the top-left corner. */
  mark?: string;
}

export interface ServiceCard {
  /** May contain <br>. */
  title: string;
  img: string;
  text: string;
  points: string[];
}

/** [photo, title, link] */
export type Project = [src: string, title: string, href: string];
/** [name, photo, slug, exclusive?] */
export type Athlete = [name: string, src: string, slug: string, exclusive?: boolean];
/** [name, role, photo, slug] */
export type TeamMember = [name: string, role: string, src: string, slug: string];
/** [question, answer paragraphs] */
export type FaqItem = [question: string, answer: string[]];

export const REMOTE_UPLOADS = 'https://gallery-play.be/wp-content/uploads/';
/** Project, athlete and team links have no pages in this app yet, so they open on the original site. */
export const LINK_BASE = 'https://gallery-play.be';

// Cards shown under the hero. Colours and layout follow the reference card design;
// titles, text, links and photos are yours to change. `mark` is an optional logo file for the top-left corner.
export const selection: SelectionCard[] = [
  { title: 'By The Sea', desc: 'Coastal, Marina &amp; <br>Seafront properties', color: '#222a4c', src: withBasePath('/gallery/realevate/bythesea-card-cover.avif'), href: 'https://realevate.agency/bythesea', mark: withBasePath('/gallery/realevate/realevate-symbol-white.svg') },
  { title: 'Evergreen', desc: 'Gulf Resorts, parks &amp; <br>Forest Oasis', color: '#36614d', src: withBasePath('/gallery/realevate/evergreen-card-cover.avif'), href: 'https://realevate.agency/evergreen', mark: withBasePath('/gallery/realevate/realevate-symbol-white.svg') },
  { title: 'Urban Living', desc: 'City center &amp; Old city <br>vibes and lifestyle', color: '#2d1c2d', src: withBasePath('/gallery/realevate/urban-living-card-cover.avif'), href: 'https://realevate.agency/urbanliving', mark: withBasePath('/gallery/realevate/realevate-symbol-white.svg') },
  { title: 'Rare Gems', desc: 'One of a kind &amp; Unique <br>concept Properties', color: '#1c181d', src: withBasePath('/gallery/realevate/rare-gems-card-cover.avif'), href: 'https://realevate.agency/raregems', mark: withBasePath('/gallery/realevate/realevate-symbol-white.svg') },
];

export const projects: Project[] = [
  ['2026/08/20250328_Pieter-Slembrouck-AJAX-Dolberg-115.webp', '125 Years of AFC Ajax', '/projects/ajax-125-years-gallery-play/'],
  ['2026/08/20240421_HSV-Pieter-Slembrouck-106.webp', 'Hamburger Derby', '/projects/hsv-hamburg-derby/'],
  ['2026/08/20240903_Pieter-Slembrouck-Donar-101.webp', 'BNXT League Media Day', '/projects/bnxt-league-media-day/'],
  ['2026/08/20260730_Gallery-Play_Nova-Beerschot_Home-219.webp', 'NOVA x Beerschot', '/projects/nova-x-beerschot/'],
  ['2026/08/20250125_Pieter-Slembrouck-COMO1907-104.webp', 'Como 1907', '/projects/como-1907-como-cup/'],
  ['2026/08/20260603_Pieter-Slembrouck_BRD-104.webp', 'Belgian Red Devils', '/projects/belgian-red-devils/'],
  ['2026/08/20240726-Pieter-Slembrouck-SPA-GP-131.webp', 'Formula 1', '/projects/formula-1-spa-francorchamps/'],
  ['2026/08/20260506_Gallery-Play-ATS-Brugge_Tzolis_Adidas-124-scaled.webp', 'Adidas x Tzolis', '/projects/adidas-x-tzolis-gallery-play/'],
  ['2026/08/20240806-Pieter-Slembrouck-IBZ-Woodwork-110.webp', 'Ibiza Off-Season', '/projects/ibiza-off-season/'],
  ['2026/08/20250226_Pieter-Slembrouck-Tolu-100.webp', 'Tolu Arokodare', '/projects/tolu-arokodare-video/'],
  ['2026/08/20260430_Pieter-Slembrouck-Mille-Tennis-107.webp', 'Tomorrowland x Belgian Tennis', '/projects/tomorrowland-x-belgian-tennis/'],
  ['2026/08/20260503_Pieter-Slembrouck_MANUTD-LIV-108.webp', 'Manchester United', '/projects/manchester-united-liverpool-old-trafford/'],
  ['2026/08/20250728_Pieter-Slembrouck-Skechers-Steven-Berghuis-PR-Retouches-106.webp', 'Skechers Football', '/projects/skechers-football-launch/'],
  ['2026/08/20241103_Pieter-Slembrouck-LEGIA-131.webp', 'Legia Warsaw', '/projects/legia-warsaw-lodz/'],
  ['2026/08/20250219_Pieter-Slembrouck-PSG-148.webp', 'PSG / Champions League', '/projects/psg-champions-league/'],
  ['2026/08/20250226_Pieter-Slembrouck-JOUER-135.webp', 'Jouer. – à L’aise', '/projects/jouer-a-laise-collection/'],
  ['2026/08/20240609_pieter-Slembrouck-AL-QADSIAH-118.webp', 'Al Qadsiah FC', '/projects/al-qadsiah-fc-title-celebration-2024/'],
  ['2026/08/20230318_Rosemary_Pieter.Slembrouck-56.webp', 'Rosemary FC', '/projects/rosemary-fc-launch/'],
];

export const services: ServiceCard[] = [
  {
    title: 'For Brands',
    img: '2026/08/20250728_Pieter-Slembrouck-Skechers-Steven-Berghuis-PR-Retouches-106.webp',
    text: 'Football brands live and die by their imagery, from boot launches to kit drops to campaigns that carry a season.',
    points: ['Shot from the inside, close to the game', 'Visual identity that holds up drop after drop', 'Built to grow with your brand, not restart'],
  },
  {
    title: 'For Athletes',
    img: '2026/08/20260503_Pieter-Slembrouck_MANUTD-LIV-108.webp',
    text: 'We don’t work with everyone. We look past the transfer and the season, to the person carrying the game.',
    points: ['Fewer names, more craft', 'From transfer shoots to years-long collaborations', 'Work that grows with your career'],
  },
  {
    title: 'For Clubs &<br>Federations',
    // Stand-in photo: the original's third card image was not captured.
    img: '2026/08/20260603_Pieter-Slembrouck_BRD-104.webp',
    text: 'Clubs sit on more history than they ever get to show, and most of it never makes it past the archive.',
    points: ['Shot with the weight it deserves', 'Craft that treats identity like it matters', 'History turned into something worth watching'],
  },
];

export const athletes: Athlete[] = [
  ['Ignace Van der Brempt', '2026/08/20251117_Gallery-Play-Ignace-Content-Day-179-scaled.webp', 'ignace-van-der-brempt', true],
  ['Jerry Afriyie', '2026/08/20251007_Pieter-Slembrouck-Jerry-selection-119-scaled.webp', 'jerry-afriyie'],
  ['Koni De Winter', '2026/08/20260727_Gallery-Play-Ce-Swinnen-KDW-113.webp', 'koni-de-winter'],
  ['Senne Lammens', '2026/08/20260603_Pieter-Slembrouck_BRD-101-1.webp', 'senne-lammens'],
  ['Sebastiaan Bornauw', '2026/08/20250630_Pieter-Slembrouck-Sebastiaan-Bornauw-323.webp', 'sebastiaan-bornauw'],
  ['Jalen Blackmon', '2026/02/20251003_Pieter-Slembrouck-LIMBXL-106-scaled.jpg', 'jalen-blackmon'],
  ['Nathan De Cat', '2026/08/20260710_Gallery-Play_Nathan-De-Cat_Hoffenheim-164.webp', 'nathan-de-cat'],
  ['Mathias Delorge', '2026/08/20240723-MD17-103.webp', 'mathias-delorge'],
  ['Daan Dierckx', '2025/10/2025-RUBEN-SIERENS-DAAN-DIERCKX-100-scaled.jpg', 'daan-dierckx', true],
  ['Romeo Vermant', '2026/08/20260813_Gallery-Play_Romeo-Vermant-183-scaled.webp', 'romeo-vermant', true],
  ['Rein Van Helden', '2026/08/20260122_Pieter-Slembrouck-Rein-Van-Helden-R-Antwerp-FC-168.webp', 'rein-van-helden', true],
  ['Tristan Degreef', '2026/08/20260403_Gallery-Play-Tristan-Degreef-Play-Offs-26-287-scaled.webp', 'tristan-degreef', true],
  ['Thibaud Verlinden', '2026/08/20240612_Thibaud-Verlinden-121.webp', 'thibaud-verlinden'],
  ['Kaye Furo', '2026/08/20241106_Pieter-Slembrouck-KAYE-100.webp', 'kaye-furo'],
];

export const team: TeamMember[] = [
  ['Pieter Slembrouck', 'Creative Director & Photographer', '2026/08/20260813_Gallery-Play_Romeo-Vermant-108.webp', 'pieter-slembrouck'],
  ['Yaro Mazelyne', 'Content Creator', '2026/08/image00001.webp', 'yaro-mazelyne'],
];

export const trail = Array.from({ length: 10 }, (_, i) => `2025/10/case-example-${i + 1}.webp`);

export const faq: FaqItem[] = [
  ['Who do we work with?', [
    'Gallery Play works with professional football players, athletes, brands, clubs and federations who want to build with intention. We partner with individuals and organisations that value clarity, consistency and a strong identity.',
    'Our work combines content, marketing and positioning in a way that feels natural and aligned. We help shape how our partners are seen, how they communicate and how they grow over time. Every collaboration starts from who they are and where they want to go.',
    'If this resonates, let’s start a conversation.',
  ]],
  ['Is Gallery Play a social media agency?', [
    'Gallery Play is more than just a social media agency. We help players, brands, clubs and federations think about how they present themselves, and we create content that reflects who they are. Social media is part of the process, but it is not the only focus.',
  ]],
  ['What makes Gallery Play different?', [
    'We work with a carefully selected number of partners who align with our standards and values. We collaborate with people and organisations who share our vision and approach, allowing us to stay closely involved throughout the entire process.',
    'With expertise in video, photography, VFX, creative direction and production, supported by a strong creative network, we turn ideas into well-crafted work. This level of focus helps our clients move forward with clarity and purpose.',
    'The result is reflected across our projects.',
  ]],
  ['Do you work directly with players or with agencies?', [
    'We work directly with players and stay in close contact with agents, managers and the wider team around them. We believe strong communication is essential, which is why we collaborate closely with everyone involved in the player’s career. By working alongside their full entourage, we make sure decisions are aligned and that everyone is moving in the same direction.',
  ]],
  ['How many athletes do you work with?', [
    'We collaborate with a wide range of athletes, both through long-term partnerships and project-based work. Every collaboration is built on mutual trust and recognition, regardless of its duration. Whether we work together for a season or on a specific project, we approach each partnership with the same commitment and respect.',
    'If you feel aligned with our approach or have a unique idea in mind, let’s start the conversation.',
  ]],
];
