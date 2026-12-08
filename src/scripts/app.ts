import { initScroll, initReveals, ScrollTrigger } from './motion';
import { runPreloader } from './preloader';
import { initTransitions } from './transitions';
import { initMenu } from './menu';
import { initLoupe } from './loupe';
import { initAnalytics } from './analytics';

type Init = (el: HTMLElement) => void | Promise<void>;
/** One module per signature experience, loaded only when its markup is on the page. */
const experiences: [string, () => Promise<{ default: Init }>][] = [
  ['[data-library-hero]', () => import('./experiences/libraryHero')],
  ['[data-hero]', () => import('./experiences/heroWall')],
  ['[data-mat-hero]', () => import('./experiences/matHero')],
  ['[data-light-lab]', () => import('./experiences/lightLab')],
  ['[data-closeup]', () => import('./experiences/closeup')],
  ['[data-shade-lab]', () => import('./experiences/shadeLab')],
  ['[data-atlas]', () => import('./experiences/atlas')],
  ['[data-room]', () => import('./experiences/room')],
  ['[data-process]', () => import('./experiences/process')],
  ['[data-index]', () => import('./experiences/collectionsIndex')],
  ['[data-sticky-cta]', () => import('./experiences/stickyCta')],
  ['[data-enquiry]', () => import('./experiences/enquiry')],
];

async function boot() {
  initScroll();
  initTransitions();
  initMenu();
  initLoupe();
  initAnalytics();
  // Experiences register their own assets with the preloader before it measures.
  // Modules download in parallel, but run in document order: pinned sections
  // must be created top to bottom or later pins measure without earlier spacers.
  const found = experiences.flatMap(([sel, load]) => [...document.querySelectorAll<HTMLElement>(sel)].map((el) => ({ el, mod: load() })));
  found.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  for (const { el, mod } of found) await (await mod).default(el);
  ScrollTrigger.sort();
  await document.fonts.ready;
  await runPreloader();
  initReveals();
  document.dispatchEvent(new CustomEvent('hd:revealed'));
  ScrollTrigger.refresh();
}

boot();
