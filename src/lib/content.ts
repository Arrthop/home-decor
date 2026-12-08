import siteJson from '../content/site.json';
import brickJson from '../content/brick.json';
import categoriesJson from '../content/categories.json';
import shadesJson from '../content/shades.json';
import projectsJson from '../content/projects.json';

export interface Shade {
  code: string;
  id: string;
  series: 'plain' | 'rusty';
  name: string;
  size: string;
  thicknessMm: number;
  hex: string;
  texture: string;
  variants: string[];
  atlasIndex: number;
}
export interface Spec { label: string; value: string }
export interface Category {
  slug: string;
  name: string;
  group: 'brick' | 'interior' | 'exterior' | 'stairs';
  tint: string;
  light: number;
  texture: string;
  photo: string | null;
  line: string;
  story: string;
  specs: Spec[];
  uses: string[];
  related: string[];
  flagship?: boolean;
}
export interface Project {
  slug: string;
  draft: boolean;
  sector: string;
  title: string;
  location: string;
  year: string;
  materials: string[];
  summary: string;
  cover: string;
  coverAlt: string;
}

export const site = siteJson;
export const brick = brickJson;
export const groups = categoriesJson.groups as Record<Category['group'], string>;
export const categories = categoriesJson.items as Category[];
export const shades = shadesJson as Shade[];
export const projects = (projectsJson.items as Project[]).filter((p) => !p.draft);

export const categoryBySlug = (slug: string) => categories.find((c) => c.slug === slug);
export const categoryHref = (slug: string) => `/collections/${slug}/`;

/** True for any value still waiting on the client, e.g. "[PLACEHOLDER: email]". */
export const isPlaceholder = (v: unknown): v is string => typeof v === 'string' && v.startsWith('[PLACEHOLDER');

/** How a placeholder shows on the page; set showPlaceholders in site.json to review them. */
export const shown = (v: string) => (isPlaceholder(v) ? (site.showPlaceholders ? v : site.placeholderText) : v);

/** Texture path without extension → card/plate sources. Bricks and materials ship avif + webp. */
export const sources = (base: string) => ({ avif: `${base}.avif`, webp: `${base}.webp` });

/** Short plate numbers used in captions: "Plate 07". */
export const plateNo = (i: number) => `Plate ${String(i + 1).padStart(2, '0')}`;

/** Turn *word* into <em>word</em> for headline emphasis. Content is our own JSON. */
export const emphasise = (s: string) => s.replace(/\*(.+?)\*/g, '<em>$1</em>');
