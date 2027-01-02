// Payload for the Icons page: every Font Awesome Free icon the stories, docs and
// templates use, plus a common set. Icons are CC BY 4.0, credited on the page.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KIT, ROOT } from './lib/css.mjs';
import { toSvg } from './lib/payload.mjs';
const FA = join(
  ROOT,
  'bulma-ui/node_modules/@fortawesome/fontawesome-free/svgs'
);
const used = readFileSync(join(KIT, 'registry/icon-names.txt'), 'utf8')
  .split('\n')
  .filter(Boolean);
const common =
  `angle-down angle-up angle-left angle-right angles-left angles-right chevron-down chevron-up chevron-left chevron-right caret-down caret-up arrow-up arrow-down arrow-left arrow-right arrow-up-right-from-square arrow-trend-up arrow-trend-down bars ellipsis ellipsis-vertical magnifying-glass xmark check plus minus circle-plus circle-minus circle-xmark circle-check circle-info circle-question circle-exclamation triangle-exclamation user users user-plus user-minus user-gear gear sliders filter sort sort-up sort-down pen pencil trash copy clipboard paste floppy-disk download upload cloud cloud-arrow-up cloud-arrow-down file file-pdf file-image file-code file-lines file-csv file-zipper folder folder-open image images camera video music play pause stop forward backward volume-high volume-xmark microphone bell bell-slash calendar calendar-days clock stopwatch envelope paper-plane comment comments message phone house location-dot map globe link link-slash share share-nodes heart star bookmark thumbs-up thumbs-down flag tag tags cart-shopping credit-card wallet money-bill gift truck box boxes-stacked store lock lock-open key shield-halved eye eye-slash fingerprint right-to-bracket right-from-bracket power-off rotate rotate-left rotate-right arrows-rotate spinner circle-notch circle circle-dot square square-check grip grip-vertical grip-lines table table-cells table-columns list list-ul list-ol list-check chart-line chart-bar chart-pie chart-area chart-simple gauge database server code terminal bug laptop mobile-screen desktop print wifi bolt fire sun moon leaf tree mug-hot utensils plane car bicycle train bus hotel bed building briefcase graduation-cap book book-open newspaper lightbulb wand-magic-sparkles robot puzzle-piece rocket trophy medal crown palette paintbrush font bold italic underline strikethrough align-left align-center align-right quote-left paperclip expand compress maximize minimize up-right-and-down-left-from-center window-maximize window-restore hashtag at percent dollar-sign euro-sign language universal-access circle-half-stroke ban hand thumbtack inbox box-archive reply reply-all layer-group sitemap diagram-project code-branch code-commit code-pull-request stethoscope hospital scissors dumbbell guitar`.split(
    /\s+/
  );
const brands = [
  'github',
  'x-twitter',
  'facebook',
  'facebook-f',
  'instagram',
  'linkedin',
  'linkedin-in',
  'youtube',
  'discord',
  'slack',
  'google',
  'apple',
  'microsoft',
  'npm',
  'react',
  'figma',
  'stripe',
  'paypal',
  'tiktok',
  'mastodon',
  'bluesky',
  'pinterest',
  'whatsapp',
  'dribbble',
  'medium',
  'gitlab',
  'bitbucket',
  'docker',
  'aws',
  'css3-alt',
  'html5',
  'js',
  'node-js',
  'python',
  'spotify',
  'google-play',
  'app-store-ios',
  'app-store',
  'cc-visa',
  'cc-mastercard',
  'cc-amex',
];
const regular = [
  'star',
  'heart',
  'bell',
  'bookmark',
  'calendar',
  'clock',
  'comment',
  'comments',
  'copy',
  'envelope',
  'eye',
  'eye-slash',
  'file',
  'file-lines',
  'folder',
  'image',
  'circle',
  'circle-check',
  'circle-xmark',
  'circle-question',
  'square',
  'square-check',
  'thumbs-up',
  'thumbs-down',
  'trash-can',
  'user',
  'flag',
  'face-smile',
  'pen-to-square',
  'message',
  'paper-plane',
  'credit-card',
  'building',
  'lightbulb',
  'hand',
  'moon',
  'sun',
];
const list = [];
const seen = new Set();
const add = (st, n) => {
  const k = `fa/${st}/${n}`;
  const f = join(FA, st, n + '.svg');
  if (seen.has(k) || !existsSync(f)) return false;
  seen.add(k);
  const s = readFileSync(f, 'utf8');
  const [, , w, h] = s
    .match(/viewBox="([^"]+)"/)[1]
    .split(' ')
    .map(Number);
  list.push({
    k,
    w: (w / h) * 16,
    s: `<svg xmlns="http://www.w3.org/2000/svg" width="${(w / h) * 16}" height="16" viewBox="0 0 ${w} ${h}"><path fill="#000" d="${s.match(/ d="([^"]+)"/)[1]}"/></svg>`,
  });
  return true;
};
for (const n of [...new Set([...used, ...common])].sort()) add('solid', n);
for (const n of regular.sort()) add('regular', n);
for (const n of [...new Set([...brands, ...used])].sort()) add('brands', n);
// registry/icons.json holds the id each icon has in Figma, so only the ones it lacks go out
const ids = JSON.parse(readFileSync(join(KIT, 'registry/icons.json'), 'utf8'));
const fresh = list.filter(i => !ids[i.k]);
if (!fresh.length) {
  console.log('nothing new,', list.length, 'icons are in Figma');
  process.exit();
}
const svg = toSvg({ icons: fresh });
writeFileSync(join(KIT, 'out/icons.svg'), svg);
console.log(
  fresh.length,
  'new icons of',
  list.length,
  Math.round(svg.length / 1024),
  'KB. Add their ids to registry/icons.json once they are drawn.'
);
