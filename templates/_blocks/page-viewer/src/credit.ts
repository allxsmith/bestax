// "Built with bestax": where the viewer's links go, and where the one beside
// its button shows.

// bestax's own repository. The template's page is in template.ts.
export const REPOSITORY = 'https://github.com/allxsmith/bestax';

export const CREDIT = 'Built with bestax';

// The hosts the gallery publishes its live demos on: a folder of the first
// for each, or a subdomain of either.
const DEMO_HOSTS = ['templates.bestax.io', 'bestax-demos.pages.dev'];

// Whether the page is one of the gallery's live demos. Someone sent a link to
// one may not know what it's made with, so the viewer says so on the page
// itself there. A copy of the template, yours included, says it only inside
// the viewer's panel.
export function onLiveDemo(hostname = window.location.hostname) {
  return DEMO_HOSTS.some(
    host => hostname === host || hostname.endsWith(`.${host}`)
  );
}
