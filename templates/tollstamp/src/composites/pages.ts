/**
 * The pages in the bar across the top. `under` is where each one's own pages
 * sit: a past release's evidence is one of Past's.
 */
export const PAGES = [
  { to: '/', name: 'Next release' },
  { to: '/evidence', name: 'Evidence' },
  { to: '/past', name: 'Past', under: '/evidence/' },
  { to: '/waivers', name: 'Waivers' },
];
