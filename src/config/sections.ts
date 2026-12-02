/**
 * Section registry. Nav order follows this array; labels come from settings.navLabels.
 * Adding a section = one entry here + its label in the settings schema + its route file.
 */
export const SECTIONS = [
  { key: 'illustration', path: '/' },
  { key: 'characters', path: '/characters/' },
  { key: 'sketches', path: '/sketches/' },
  { key: 'story', path: '/story/' },
  { key: 'shop', path: '/shop/' },
  { key: 'project', path: '/project/' },
  { key: 'contact', path: '/contact/' },
] as const;

export type SectionKey = (typeof SECTIONS)[number]['key'];
