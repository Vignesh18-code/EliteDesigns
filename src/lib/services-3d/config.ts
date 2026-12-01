export type ConceptId = 'shoot' | 'studio' | 'tech';

export interface Concept {
  id: ConceptId;
  /** URL segment under /services. */
  slug: string;
  index: string;
  /** Two-line hero headline. */
  title: [string, string];
  menuLabel: string;
  accent: string;
  label: string;
  statement: string;
  /** Words in the statement painted with the accent colour. */
  highlight: string[];
  summary: string;
  services: string[];
}

export const CONCEPTS: Concept[] = [
  {
    id: 'shoot',
    slug: 'photo-shoots',
    index: '01',
    title: ['PHOTO', 'SHOOTS'],
    menuLabel: 'Photo Shoots',
    accent: '#ff4b2b',
    label: 'Products & Portraits',
    statement: 'Every frame we shoot is built to sell. Products that shine and portraits that speak.',
    highlight: ['shoot'],
    summary:
      'Studio and on-location shoots for brands that care how they look. We plan, light, direct and retouch, so every product and every face lands exactly on brief.',
    services: ['Product photography', 'Portraits & headshots', 'E-commerce packshots', 'Lookbooks', 'Art direction', 'Retouching'],
  },
  {
    id: 'studio',
    slug: 'video-design',
    index: '02',
    title: ['VIDEO &', 'DESIGN'],
    menuLabel: 'Video & Design',
    accent: '#4d7dff',
    label: 'Editing & Design Team',
    statement: 'Our editors and designers turn raw footage into stories people actually finish watching.',
    highlight: ['editors', 'designers'],
    summary:
      'A workplace team of editors, motion designers and brand designers. From reels and brand films to identities and campaign assets, made in one room.',
    services: ['Video editing', 'Motion graphics', 'Colour grading', 'Brand identity', 'Social content', 'Campaign design'],
  },
  {
    id: 'tech',
    slug: 'digital-tech',
    index: '03',
    title: ['DIGITAL', 'TECH'],
    menuLabel: 'Digital Tech',
    accent: '#ffc21a',
    label: 'Social, Ads, Web, Apps & AI',
    statement: 'From social and Meta ads to websites, apps and AI, we build the tech that makes brands grow.',
    highlight: ['grow.'],
    summary:
      'Performance and product under one roof. We run social and paid media, ship fast websites and mobile apps, and put AI to work across your funnel.',
    services: ['Social media', 'Meta ads', 'Websites', 'Mobile apps', 'AI automation', 'Analytics'],
  },
];

export const getConcept = (id: string | null | undefined): Concept =>
  CONCEPTS.find((c) => c.id === id) ?? CONCEPTS[0];

export const getConceptBySlug = (slug: string | null | undefined): Concept | undefined =>
  CONCEPTS.find((c) => c.slug === slug);

export const servicePath = (c: Concept) => `/services/${c.slug}`;
