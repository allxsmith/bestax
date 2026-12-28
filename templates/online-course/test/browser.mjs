/**
 * Drives the course in a browser: enrolling and what goes wrong with the form,
 * a gift, a lesson's video, its captions, notes and questions, marking lessons
 * done, a sight worked with its mistakes named, two tabs at once, the calendar's events, seats,
 * filter and file, the tables, the certificate and its review, keyboard and
 * contrast checks, Back to a page and between its sections, and every page's
 * width on a phone. The clock stands at a Wednesday afternoon, so the days are
 * the same on every run.
 * `pnpm --filter @allxsmith/bestax-docs browser-test online-course` runs it
 * against a build of the template's project.
 */
/* global document, getComputedStyle, window */
import { readFile } from 'node:fs/promises';

const SCENARIOS = [
  'enroll',
  'gift',
  'video',
  'notes',
  'questions',
  'progress',
  'practice',
  'arc',
  'order',
  'tabs',
  'schedule',
  'tables',
  'certificate',
  'menu',
  'contrast',
  'focus',
  'lost',
  'widths',
  'phone',
  'back-after-a-section-link',
];

/** Wednesday, December 23, 2026, 2:10 PM. */
const NOW = new Date(2026, 11, 23, 14, 10);

const PAGES = [
  '',
  'syllabus',
  'enroll?gift=1',
  'enrolled',
  'my-course',
  'lessons/find-your-latitude',
  'lessons/words-you-will-meet',
  'practice',
  'practice/three-noons',
  'practice/read-the-arc',
  'practice/noon-by-the-clock',
  'schedule',
  'tables',
  'tables?sheet=worksheet',
  'certificate',
  'no/such/page',
];

const ALL = [
  'why-the-sun-knows',
  'latitude-from-an-angle',
  'time-and-the-sun',
  'words-you-will-meet',
  'how-a-sextant-works',
  'bring-the-sun-down',
  'index-error',
  'read-the-arc',
  'what-happens-at-noon',
  'take-the-sight',
  'correct-the-angle',
  'find-your-latitude',
  'three-noons',
  'longitude-is-time',
  'equal-altitudes',
  'check-your-watch',
  'noon-by-the-clock',
  'polaris-and-your-latitude',
  'find-seven-stars',
  'star-sights-at-dusk',
  'a-line-from-polaris',
  'keep-a-days-log',
  'put-it-together',
  'the-corvane-passage',
];

/** The small text on a page that reads at under 4.5:1 on what's behind it. */
function weakText() {
  const canvas = document.createElement('canvas').getContext('2d', {
    willReadFrequently: true,
  });
  const rgba = color => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const over = (top, under) =>
    [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3]));
  const light = color =>
    color
      .map(part => part / 255)
      .map(part =>
        part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
      )
      .reduce((sum, part, i) => sum + part * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = element => {
    const layers = [];
    for (let at = element; at; at = at.parentElement) {
      const color = rgba(getComputedStyle(at).backgroundColor);
      if (color[3] > 0) layers.push(color);
      if (color[3] === 1) break;
    }
    return layers
      .reverse()
      .reduce((under, top) => over(top, under), [255, 255, 255]);
  };
  const weak = [];
  for (const element of document.querySelectorAll('main *')) {
    // The shared blocks set their own greys and eyebrows, for every template.
    if (element.closest('.has-text-grey, .tag, nav, footer')) continue;
    // The shared contact box colors its own address, for every template too.
    if (element.matches('.has-background-primary-soft strong')) continue;
    // Words over the hero's picture have no one color behind them, and a
    // control that's off is allowed to fade.
    if (element.closest('svg, .hero, [aria-disabled="true"], :disabled'))
      continue;
    const says = [...element.childNodes].some(
      node => node.nodeType === 3 && node.textContent.trim()
    );
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    if (!says || box.width < 2 || style.visibility === 'hidden') continue;
    const size = parseFloat(style.fontSize);
    const large =
      size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const back = behind(element);
    const [one, two] = [light(over(rgba(style.color), back)), light(back)];
    const ratio = (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
    if (ratio < (large ? 3 : 4.5))
      weak.push(
        `${element.textContent.trim().slice(0, 30)} ${ratio.toFixed(2)}`
      );
  }
  return [...new Set(weak)];
}

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const recorder =
    scenario =>
    (step, ok, detail = '') => {
      results.push({ scenario, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
  const base = url.endsWith('/') ? url : `${url}/`;
  const browser = await playwright.chromium.launch();
  const open = async (path, width = 1280, height = 900, colorScheme) => {
    const page = await browser.newPage({
      viewport: { width, height },
      colorScheme,
      reducedMotion: 'reduce',
    });
    await page.clock.install({ time: NOW });
    await page.goto(base + path);
    await page.locator('main').first().waitFor();
    return page;
  };
  // Whether an element comes to match, rather than whether it does already.
  const shows = locator =>
    locator
      .first()
      .waitFor({ timeout: 5000 })
      .then(
        () => true,
        () => false
      );
  const gone = locator =>
    locator
      .first()
      .waitFor({ state: 'detached', timeout: 5000 })
      .then(
        () => true,
        () => false
      );
  const focused = async locator => {
    for (let i = 0; i < 40; i++) {
      if (await locator.evaluate(node => node === document.activeElement))
        return true;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    return false;
  };
  const link = (page, name) => page.getByRole('link', { name });
  const button = (page, name) => page.getByRole('button', { name });
  // Bulma draws its own box over an input, so the input takes the press itself.
  const press = locator => locator.evaluate(node => node.click());
  /** Puts the student at the end of the course, or anywhere in it. */
  const asStudent = (page, change) =>
    page.addInitScript(part => {
      if (localStorage.getItem('noon-sight')) return;
      const student = {
        name: 'Casey Miller',
        email: 'casey@example.com',
        plan: 'feedback',
        done: [],
        left: {},
        notes: {},
        asked: {},
        solved: [],
        off: [],
        seats: [],
        ...part,
      };
      localStorage.setItem('noon-sight', JSON.stringify({ student }));
    }, change);
  const openAs = async (path, change) => {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
      reducedMotion: 'reduce',
    });
    await page.clock.install({ time: NOW });
    await asStudent(page, change);
    await page.goto(base + path);
    await page.locator('main h1').first().waitFor();
    return page;
  };

  try {
    if (scenarios.includes('enroll')) {
      const record = recorder('enroll');
      const page = await open('');
      await link(page, 'Enroll your crew: Crew').click();
      record(
        'a plan’s button opens the form on it',
        await shows(button(page, 'Enroll for $360'))
      );
      await page.getByLabel('Email').fill('quinn@');
      await button(page, 'Enroll for $360').click();
      const alert = page.getByRole('alert');
      record(
        'what’s wrong is listed, and has the keyboard',
        (await alert.innerText()).includes('Check 3 things') &&
          (await focused(alert))
      );
      await link(alert, /^Enter an email address/).click();
      record(
        'a line of it goes to its field',
        await focused(page.getByLabel('Email'))
      );
      await page.getByLabel('Your name').fill('Quinn Harrow');
      await page.getByLabel('Email').fill('quinn@example.com');
      await press(page.getByRole('checkbox', { name: /I agree/ }));
      await page.getByText('On your own').click();
      await button(page, 'Enroll for $120').click();
      record(
        'the welcome has the name, the address and the price',
        (await shows(
          page.getByRole('heading', { name: 'Welcome aboard, Quinn' })
        )) &&
          /\$120 to quinn@example\.com/.test(
            await page.locator('main').innerText()
          )
      );
      await link(page, 'Go to my course').click();
      record(
        'the course starts from nothing',
        (await shows(page.getByText('It all starts with one angle.'))) &&
          (await shows(page.getByText('No sights yet')))
      );
      await page.goto(`${base}schedule?event=live-2027-01-07`);
      record(
        'a plan without live classes says so, with no seat to save',
        (await shows(page.getByText('Live classes come with feedback'))) &&
          (await button(page, 'Save my seat').count()) === 0
      );
      await page.goto(`${base}my-course`);
      await button(page, 'Start the demo over').click();
      record(
        'the demo starts over',
        await shows(page.getByText('You’re 11 lessons in'))
      );
      await page.close();
    }

    if (scenarios.includes('gift')) {
      const record = recorder('gift');
      const page = await open('enroll?gift=1');
      await page.getByLabel('Your name').fill('Quinn Harrow');
      await page.getByLabel('Email', { exact: true }).fill('quinn@example.com');
      await press(page.getByRole('checkbox', { name: /I agree/ }));
      await button(page, 'Give it for $220').click();
      record(
        'a gift asks who it’s for',
        (await page.getByRole('alert').innerText()).includes('Check 2 things')
      );
      await page.getByLabel('Their name').fill('Remy Adair');
      await page.getByLabel('Their email').fill('remy@example.com');
      await button(page, 'Give it for $220').click();
      record(
        'and thanks the one who gave it',
        await shows(page.getByRole('heading', { name: 'Thank you, Quinn' }))
      );
      await page.goto(`${base}my-course`);
      record(
        'without touching the student’s own course',
        await shows(page.getByText('You’re 11 lessons in'))
      );
      await page.goto(`${base}enroll?plan=crew`);
      await page.getByLabel('Your name').fill('Quinn Harrow');
      await link(page, 'Give it as a gift').click();
      record(
        'the footer’s gift opens the friend’s boxes and keeps the rest',
        (await shows(page.getByLabel('Their name'))) &&
          (await page.getByLabel('Your name').inputValue()) === 'Quinn Harrow'
      );
      await page.goBack();
      record('and Back closes them', await gone(page.getByLabel('Their name')));
      await page.close();
    }

    if (scenarios.includes('video')) {
      const record = recorder('video');
      const page = await open('my-course');
      await link(page, 'Continue').click();
      const place = page.getByRole('slider', { name: 'Place in the video' });
      record(
        'a lesson opens where it was left',
        (await shows(place)) && (await place.inputValue()) === '500'
      );
      const player = page.getByRole('group', { name: /^Video/ });
      await button(player, 'Play').click();
      await page.clock.runFor(12_000);
      record(
        'the captions move on with the chapter',
        await shows(player.getByText(/^Now take the sun’s/))
      );
      await button(player, 'Captions').click();
      record(
        'the captions turn off',
        await gone(player.getByText(/^Now take the sun’s/))
      );
      await button(player, 'Pause').click();
      await button(player, 'Forward 10 seconds').click();
      const left = Number(await place.inputValue());
      await page.reload();
      record(
        'the place is kept when the page loads again',
        (await shows(place)) &&
          Math.abs(Number(await place.inputValue()) - left) <= 1,
        `${await place.inputValue()} / ${left}`
      );
      await place.focus();
      await page.keyboard.press('Home');
      await page.reload();
      await shows(place);
      record(
        'and so is the start, once it’s taken back there',
        (await place.inputValue()) === '0',
        await place.inputValue()
      );
      await place.focus();
      await page.keyboard.press('End');
      record(
        'the end marks it done',
        await shows(page.getByRole('button', { name: 'Done', pressed: true }))
      );
      await page.close();
    }

    if (scenarios.includes('notes')) {
      const record = recorder('notes');
      const page = await open('lessons/find-your-latitude', 390, 844);
      const tab = page.getByRole('tab', { name: 'Notes' });
      await tab.click();
      await page.getByLabel('A new note').fill('Bring a spare pencil.');
      await button(page, 'Save note').click();
      record(
        'a note is saved with its time',
        await shows(button(page, 'Delete the note at 8:20'))
      );
      await page.getByRole('tab', { name: 'Questions' }).click();
      const inside = await page
        .getByRole('tab', { name: 'Questions' })
        .evaluate(node => {
          const box = node.getBoundingClientRect();
          return box.left >= -1 && box.right <= window.innerWidth + 1;
        });
      record('the tab picked comes into view on a phone', inside);
      await tab.click();
      await button(page, 'Play from 2:10').click();
      const place = page.getByRole('slider', { name: 'Place in the video' });
      record(
        'a note’s time plays from there',
        Math.abs(Number(await place.inputValue()) - 130) <= 2
      );
      await button(page, 'Delete the note at 8:20').click();
      record(
        'a note is deleted',
        await gone(button(page, 'Delete the note at 8:20'))
      );
      await button(page, 'Lessons').click();
      const drawer = page.getByRole('dialog', { name: 'Lessons' });
      await link(drawer, /Correct the angle/).click();
      record(
        'the drawer goes to another lesson and closes',
        (await shows(
          page.getByRole('heading', { name: 'Correct the angle', level: 1 })
        )) && (await gone(drawer))
      );
      await page.close();
    }

    if (scenarios.includes('questions')) {
      const record = recorder('questions');
      const page = await open('lessons/find-your-latitude');
      await page.getByRole('tab', { name: 'Questions' }).click();
      await page.getByLabel('Ask about this lesson').fill('Why noon?');
      await button(page, 'Ask').click();
      record(
        'a question joins the list and waits',
        (await shows(page.getByText('Why noon?'))) &&
          (await shows(page.getByText('Waiting for Thea')))
      );
      await page.close();
    }

    if (scenarios.includes('progress')) {
      const record = recorder('progress');
      const page = await open('lessons/what-happens-at-noon');
      const mark = page.getByRole('button', { name: 'Done', pressed: true });
      await mark.click();
      await link(page, 'My course').first().click();
      record(
        'a lesson unmarked is the one that’s next',
        (await shows(page.getByText('You’re 10 lessons in'))) &&
          (await shows(
            page.getByRole('heading', { name: 'What happens at noon' })
          ))
      );
      await page.goto(`${base}lessons/three-noons`);
      record(
        'a practice lesson opens its set',
        (await shows(page.getByText('Sight 1 of 3', { exact: false }))) &&
          page.url().endsWith('/practice/three-noons')
      );
      await page.close();
    }

    if (scenarios.includes('practice')) {
      const record = recorder('practice');
      const page = await open('practice/three-noons');
      const answer = async (degrees, minutes, side) => {
        await page
          .getByLabel(/^(Degrees|Hours)$/)
          .last()
          .fill(degrees);
        await page.getByLabel('Minutes').last().fill(minutes);
        if (side) await press(page.getByRole('radio', { name: side }).last());
        await page.getByLabel('Minutes').last().press('Enter');
      };
      await button(page, 'Check').click();
      record(
        'an empty answer says what to fill in',
        await shows(page.getByText('Fill in the degrees.'))
      );
      await answer('54', '23.0');
      record(
        'a borrowing mistake is named',
        await shows(page.getByText('You’re one degree too high'))
      );
      await answer('53', '23.0');
      record(
        'the right answer opens the next step',
        (await shows(page.getByText('That’s it.'))) &&
          (await shows(page.getByText('2. What’s your latitude?')))
      );
      record(
        'and takes the keyboard to it',
        await focused(page.getByLabel('Degrees').last())
      );
      await answer('67', '18.4', 'North');
      record(
        'adding for taking away is named',
        await shows(page.getByText('You added the 13° 55.4′'))
      );
      await page.reload();
      await answer('53', '23.0');
      await answer('39', '27.6');
      record(
        'a missing side leaves the numbers unmarked',
        (await shows(page.getByText('Which side?'))) &&
          (await page.locator('input[aria-invalid="true"]').count()) === 0
      );
      // What's wrong takes the focus a moment later, so the next try waits.
      await focused(page.getByRole('alert'));
      await answer('39', '27.6', 'South');
      record(
        'so is the wrong side',
        await shows(page.getByText('The number’s right. The side isn’t.'))
      );
      await answer('39', '27.6', 'North');
      record(
        'the sight comes out on the chart',
        (await shows(page.getByText('39° 27.6′ N. You’re on the chart.'))) &&
          (await shows(page.getByText(/2\.4 miles south of it/)))
      );
      await link(page, 'Next sight').click();
      record(
        'and the next one opens',
        await shows(
          page.getByRole('heading', { name: 'Noon off Morrowick Head' })
        )
      );
      await button(page, 'Show me how').click();
      record(
        'the working shows when asked for',
        await shows(page.getByText(/^90° 00\.0′ less/))
      );
      record(
        'without marking an answer',
        (await page.getByText('Fill in the degrees.').count()) === 0
      );
      await link(page, 'Practice').first().click();
      record(
        'the set keeps count, and the chart takes the sight',
        (await shows(page.getByText('1 of 3 sights'))) &&
          (await shows(page.getByText('2.4 miles')))
      );
      record(
        'the chart keeps the goal in sight',
        await shows(page.getByText('Goal: under 5'))
      );
      await page.goto(`${base}practice/noon-by-the-clock`);
      await answer('3', '20');
      await answer('50', '0', 'West');
      record(
        'a longitude comes from the clock',
        await shows(page.getByText('50° 00.0′ W', { exact: false }))
      );
      await page.goto(`${base}practice/this-week`);
      record(
        'this week’s sight is dated Monday',
        await shows(page.getByText('December 21'))
      );
      await page.close();
    }

    if (scenarios.includes('arc')) {
      const record = recorder('arc');
      const eight = [1, 2, 3, 4, 5, 6, 7].map(n => `read-the-arc/${n}`);
      const page = await openAs('practice/read-the-arc', { solved: eight });
      record(
        'a set opens on the first one not worked',
        await shows(page.getByText('Reading 8 of 8', { exact: false }))
      );
      await page.getByLabel('Degrees').fill('74');
      await page.getByLabel('Minutes').fill('9');
      await button(page, 'Check').click();
      await shows(page.getByText('74° 09.0′. That’s it.'));
      const { done } = await page.evaluate(
        () => JSON.parse(localStorage.getItem('noon-sight')).student
      );
      record(
        'the last one finishes the lesson',
        done.includes('read-the-arc'),
        done.join(', ')
      );
      await page.close();
    }

    if (scenarios.includes('order')) {
      const record = recorder('order');
      const page = await openAs('practice/read-the-arc?sight=8', {
        solved: [1, 2, 4, 5, 6, 7].map(n => `read-the-arc/${n}`),
      });
      const read = async (degrees, minutes) => {
        await page.getByLabel('Degrees').fill(degrees);
        await page.getByLabel('Minutes').fill(minutes);
        await button(page, 'Check').click();
      };
      await read('74', '9');
      const back = link(page, 'Go back to reading 3');
      record('the last reading goes back to one skipped', await shows(back));
      await back.click();
      await page.getByText('Reading 3 of 8', { exact: false }).waitFor();
      await read('58', '5');
      record(
        'and on to the next lesson once none are left',
        await shows(link(page, 'Next lesson: What happens at noon'))
      );
      await page.close();
    }

    if (scenarios.includes('tabs')) {
      const record = recorder('tabs');
      const context = await browser.newContext({ reducedMotion: 'reduce' });
      const tabs = [await context.newPage(), await context.newPage()];
      for (const tab of tabs) {
        await tab.goto(`${base}lessons/find-your-latitude`);
        await tab.getByRole('tab', { name: 'Notes' }).click();
      }
      const [one, two] = tabs;
      await one.getByLabel('A new note').fill('From the first tab.');
      await button(one, 'Save note').click();
      record(
        'a note reaches the other tab',
        await shows(two.getByText('From the first tab.'))
      );
      await button(two, 'Forward 10 seconds').click();
      await two.goto(`${base}my-course`);
      await one.reload();
      await one.getByRole('tab', { name: 'Notes' }).click();
      record(
        'and closing that one keeps it',
        await shows(one.getByText('From the first tab.'))
      );
      await context.close();
    }

    if (scenarios.includes('schedule')) {
      const record = recorder('schedule');
      const page = await open('schedule');
      const events = page.getByRole('button', {
        name: /2026|2027/,
      });
      record(
        'the calendar opens on this month with its events',
        (await shows(page.getByText('December 2026'))) &&
          (await events.count()) >= 10,
        `${await events.count()} events`
      );
      const cut = await page.evaluate(() =>
        [...document.querySelectorAll('.noon-event')]
          .filter(node => {
            const box = node.getBoundingClientRect();
            const words = document.createRange();
            words.selectNodeContents(node);
            const held = node.parentElement.getBoundingClientRect();
            return words.getBoundingClientRect().right > held.right + 1 || !box;
          })
          .map(node => node.textContent)
      );
      record('no name on it is cut short', cut.length === 0, cut.join(' | '));
      await button(page, /^New sight, Monday, December 28/).click();
      const dialog = page.getByRole('dialog');
      record(
        'an event opens its details, and the address keeps it',
        (await shows(dialog.getByText('Monday, December 28'))) &&
          page.url().endsWith('?event=sight-2026-12-28')
      );
      await page.keyboard.press('Escape');
      record(
        'Escape closes it, and the event has the keyboard again',
        (await gone(dialog)) &&
          (await focused(button(page, /^New sight, Monday, December 28/)))
      );
      await press(page.getByRole('checkbox', { name: 'New sight to work' }));
      record(
        'the key takes a kind off the calendar and the list',
        await gone(button(page, /New sight/))
      );
      await button(page, /Details: Live class: your questions/).click();
      await button(dialog, 'Save my seat').click();
      record(
        'a seat is saved',
        await shows(dialog.getByText('You have a seat.', { exact: false }))
      );
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        button(dialog, 'Add to calendar').click(),
      ]);
      const ics = await readFile(await file.path(), 'utf8');
      const start = new Date(2027, 0, 7, 19)
        .toISOString()
        .replace(/[-:]|\.\d{3}/g, '');
      record(
        'the file holds the class at its own time',
        file.suggestedFilename() === 'live-2027-01-07.ics' &&
          ics.includes(`DTSTART:${start}`) &&
          ics.split('\r\n').every(line => line.length <= 75)
      );
      await page.goto(`${base}schedule?event=away-2026-12-16`);
      record(
        'a trip over several days says its dates',
        await shows(
          page.getByText('Wednesday, December 16 to Saturday, December 19')
        )
      );
      await page.goto(`${base}schedule`);
      await page.getByText('Week', { exact: true }).click();
      record(
        'the week has the times',
        await shows(page.getByText(/12:00 PM.*Open hour/))
      );
      await page.close();
    }

    if (scenarios.includes('tables')) {
      const record = recorder('tables');
      const page = await open('tables');
      await page.getByLabel('Month').selectOption('March');
      const row = page.getByRole('row').filter({
        has: page.getByRole('rowheader', { name: '4', exact: true }),
      });
      record(
        'a day has the sun’s place the lessons use',
        /^4\s+6° 19\.\d′ S\s+12:1[12]$/.test((await row.innerText()).trim()),
        await row.innerText()
      );
      await page.emulateMedia({ media: 'print' });
      record(
        'on paper there’s the table and no navbar',
        (await page.getByRole('table').isVisible()) &&
          !(await page.getByRole('navigation').first().isVisible()) &&
          !(await button(page, 'Print this page').isVisible())
      );
      await page.close();
    }

    if (scenarios.includes('certificate')) {
      const record = recorder('certificate');
      const early = await open('certificate');
      record(
        'before the end it’s a sample',
        (await shows(early.getByText('A sample. It will say that'))) &&
          (await shows(link(early, 'Continue the course')))
      );
      await early.close();
      const slugs = await (async () => {
        const page = await open('syllabus');
        const closed = page
          .locator('main')
          .getByRole('button', { expanded: false });
        while (await closed.count()) await closed.first().click();
        const count = await page.locator('.noon-row').count();
        await page.close();
        return count;
      })();
      record('the syllabus lists 24 lessons', slugs === 24, `${slugs}`);
      const page = await openAs('lessons/put-it-together', {
        done: ALL.filter(slug => slug !== 'put-it-together'),
      });
      await button(page, 'Mark as done').click();
      await link(page, 'Certificate').click();
      record(
        'the last lesson earns it, with today’s date',
        (await shows(page.getByText('All 24 lessons done'))) &&
          (await shows(page.getByText('December 23, 2026')))
      );
      await button(page, 'Send it').click();
      record(
        'a review needs its stars',
        await shows(page.getByText('Pick a number of stars first.'))
      );
      await press(page.getByRole('radio').nth(3));
      await button(page, 'Send it').click();
      record(
        'and thanks for them',
        await shows(page.getByText('You gave it 4 out of 5', { exact: false }))
      );
      await page.close();
    }

    if (scenarios.includes('menu')) {
      const record = recorder('menu');
      const page = await open('my-course', 390, 844);
      await button(page, /menu/i).click();
      await link(page, 'Schedule').first().click();
      record(
        'the phone’s menu goes to a page and closes',
        (await shows(
          page.getByRole('heading', { name: 'Schedule', level: 1 })
        )) && !(await link(page, 'Practice').first().isVisible())
      );
      await page.close();
    }

    if (scenarios.includes('contrast')) {
      const record = recorder('contrast');
      for (const scheme of ['light', 'dark'])
        for (const path of [
          '',
          'syllabus',
          'my-course',
          'lessons/find-your-latitude',
          'practice',
          'practice/three-noons',
          'schedule',
          'certificate',
        ]) {
          const page = await open(path, 1280, 900, scheme);
          const weak = await page.evaluate(weakText);
          record(
            `/${path} reads at 4.5:1 in ${scheme}`,
            weak.length === 0,
            weak.slice(0, 4).join(' | ')
          );
          await page.close();
        }
    }

    if (scenarios.includes('focus')) {
      const record = recorder('focus');
      for (const [path, name] of [
        ['', 'Try a free lesson'],
        ['', 'Enroll with feedback'],
        ['lessons/find-your-latitude', 'Play'],
        ['lessons/find-your-latitude', 'Place in the video'],
      ]) {
        const page = await open(path);
        const on = () =>
          page.evaluate(() => {
            const { activeElement: at } = document;
            const name = at.getAttribute('aria-label') ?? at.textContent;
            const { outlineColor, outlineStyle } = getComputedStyle(at);
            return {
              name: name.trim(),
              ring: `${outlineStyle} ${outlineColor}`,
            };
          });
        let at = { name: '', ring: '' };
        for (let i = 0; i < 80 && !at.name.startsWith(name); i++) {
          await page.keyboard.press('Tab');
          at = await on();
        }
        record(
          `the keyboard gets a white ring on “${name}”`,
          at.name.startsWith(name) && at.ring === 'solid rgb(255, 255, 255)',
          `${at.name} ${at.ring}`
        );
        await page.close();
      }
    }

    if (scenarios.includes('lost')) {
      const record = recorder('lost');
      for (const path of [
        'no/such/page',
        'lessons/no-such',
        'practice/no-such',
      ]) {
        const page = await open(path);
        record(
          `/${path} says there’s no page`,
          await shows(page.getByRole('heading', { name: 'Off the chart' }))
        );
        await page.close();
      }
    }

    if (scenarios.includes('widths')) {
      const record = recorder('widths');
      for (const width of [390, 320]) {
        for (const path of PAGES) {
          const page = await open(path, width, 844);
          // Nothing reaches past the window, whether the page would pan to it
          // or a box would cut it off, but the drawings.
          const over = await page.evaluate(() => {
            const wide = document.documentElement.clientWidth;
            const cut = [...document.querySelectorAll('main *, footer *')]
              .filter(
                element =>
                  !element.closest('svg') &&
                  // The tabs scroll in their own row.
                  !element.closest('[role="tablist"]') &&
                  getComputedStyle(element).visibility !== 'hidden'
              )
              .filter(element => {
                const box = element.getBoundingClientRect();
                return (
                  box.width > 1 &&
                  box.height > 1 &&
                  (box.right > wide + 1 || box.left < -1)
                );
              })
              .map(element => element.textContent.trim().slice(0, 40));
            // A table wider than the box round it is cut there. The chart's own
            // table, for screen readers, sits in a box of one pixel.
            const tables = [...document.querySelectorAll('table')]
              .filter(
                table =>
                  table.parentElement.clientWidth > 1 &&
                  table.offsetWidth > table.parentElement.clientWidth + 1
              )
              .map(() => 'a table');
            return {
              pans: document.documentElement.scrollWidth > wide,
              cut: [...cut, ...tables],
            };
          });
          record(
            `/${path} fits ${width} px`,
            !over.pans && over.cut.length === 0,
            over.cut.slice(0, 3).join(' | ')
          );
          await page.close();
        }
      }
      for (const [width, columns] of [
        [390, 1],
        [900, 2],
        [1280, 3],
      ]) {
        const sets = await open('practice', width, 900);
        const lefts = await sets
          .locator('.noon-set')
          .evaluateAll(cards =>
            cards.map(card => Math.round(card.getBoundingClientRect().left))
          );
        record(
          `the practice sets stand ${columns} across at ${width} px`,
          new Set(lefts).size === columns,
          `${lefts}`
        );
        await sets.close();
      }
      const page = await open('schedule?event=live-2027-01-07', 320, 844);
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      const wide = await dialog.evaluate(node => {
        const body = node.querySelector('.modal-card-body');
        const edges = [...node.querySelectorAll('.modal-card *')].map(
          part => part.getBoundingClientRect().right
        );
        return Math.max(
          body.scrollWidth - body.clientWidth,
          Math.ceil(Math.max(...edges) - document.documentElement.clientWidth)
        );
      });
      record('an event’s details fit 320 px', wide <= 0, `${wide}`);
      await page.close();
    }

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      // A word broken in the middle takes two lines on its own.
      const broken = page =>
        page.evaluate(() => {
          const cut = [];
          const texts = document.createTreeWalker(
            document.querySelector('main'),
            4
          );
          while (texts.nextNode()) {
            const { currentNode: node } = texts;
            if (node.parentElement.closest('svg, .noon-event')) continue;
            for (const { 0: word, index } of node.data.matchAll(/[\w’%]+/g)) {
              const range = document.createRange();
              range.setStart(node, index);
              range.setEnd(node, index + word.length);
              const tops = [...range.getClientRects()].map(box =>
                Math.round(box.top)
              );
              if (new Set(tops).size > 1) cut.push(word);
            }
          }
          return cut;
        });
      for (const path of PAGES) {
        const page = await open(path, 320, 640);
        // React writes `35` and `%` as two texts, which read as one word.
        await page.evaluate(() => document.querySelector('main').normalize());
        const cut = await broken(page);
        record(`/${path} breaks no word`, cut.length === 0, cut.join(' | '));
        await page.close();
      }
      const page = await open('lessons/find-your-latitude', 320, 640);
      await page.getByRole('tab', { name: 'Transcript' }).click();
      await button(page, 'Play from 12:45').click();
      const player = page.getByRole('group', { name: /^Video/ });
      const top = await player.evaluate(
        node => node.getBoundingClientRect().top
      );
      record('a time played brings the video into view', top >= -1, `${top}`);
      const cut = await broken(page);
      record('the transcript breaks no word', !cut.length, cut.join(' | '));
      await page.getByRole('tab', { name: 'Notes' }).click();
      await page.getByLabel('A new note').fill('Bring a spare pencil.');
      await button(page, 'Save note').click();
      record(
        'a note saved says so beside the button',
        await page.getByText(/^Saved below, at 12:4\d\.$/).isVisible()
      );
      await page.goto(`${base}practice/read-the-arc?sight=8`);
      await page.getByLabel('Degrees').fill('74');
      await page.getByLabel('Minutes').fill('9');
      await button(page, 'Check').click();
      const next = link(page, 'Next lesson: What happens at noon');
      await next.waitFor();
      const right = await next.evaluate(
        node => node.getBoundingClientRect().right
      );
      record('a long lesson’s button wraps', right <= 320, `${right}`);
      const inView = locator =>
        locator.evaluate(node => {
          const box = node.getBoundingClientRect();
          return box.top >= -1 && box.bottom <= window.innerHeight + 1;
        });
      await page.goto(`${base}my-course`);
      await button(page, 'Start the demo over').click();
      const hello = page.getByRole('heading', { level: 1 });
      record('starting over goes back to the top', await inView(hello));
      await page.goto(`${base}lessons/find-your-latitude`);
      await button(page, 'Forward 10 seconds').click();
      await button(page, 'Start the demo over').click();
      record(
        'and puts a video back to where it was',
        await shows(page.getByText('You stopped at 8:20.'))
      );
      const done = await openAs('certificate', { done: ALL });
      await done.setViewportSize({ width: 320, height: 640 });
      // The button at the top of the screen, with the stars above it.
      const send = button(done, 'Send it');
      const press = async () => {
        await send.evaluate(node => node.scrollIntoView({ block: 'start' }));
        await send.evaluate(node => node.click());
        await done.waitForTimeout(200);
      };
      await press();
      record(
        'a rating with no stars says so in view',
        await inView(done.getByText('Pick a number of stars first.'))
      );
      await done
        .getByRole('radio')
        .nth(3)
        .evaluate(node => node.click());
      await press();
      record(
        'and so does one that’s sent',
        await inView(done.getByText(/^Thank you\. You gave it 4/))
      );
      await done.close();
      await page.close();
    }

    // Each browser restores a page's place in its own way, so each is tried.
    if (scenarios.includes('back-after-a-section-link')) {
      const record = recorder('back-after-a-section-link');
      for (const type of ['chromium', 'firefox', 'webkit']) {
        const other = await playwright[type].launch();
        try {
          const page = await other.newPage({
            viewport: { width: 1000, height: 400 },
            reducedMotion: 'reduce',
          });
          /** Checks the window comes to `y` and is still there a moment later. */
          const isAt = async (step, y) => {
            const at = () => page.evaluate(() => window.scrollY);
            const near = async () => Math.abs((await at()) - y) <= 2;
            for (let i = 0; i < 100 && !(await near()); i++)
              await page.waitForTimeout(50);
            await page.waitForTimeout(300);
            record(`${step} in ${type}`, await near(), `${await at()} / ${y}`);
          };
          const leaveAt = async (step, y) => {
            await page.evaluate(top => window.scrollTo(0, top), y);
            await isAt(step, y);
          };
          // Pressed where it is, since a mouse would scroll to it first.
          const press = async (selector, address) => {
            const found = page.locator(selector).first();
            await found.waitFor({ state: 'attached' });
            await found.evaluate(node => node.click());
            await page.waitForURL(url => url.href.endsWith(address));
            // Some browsers go to the section a moment after the address changes.
            await page.waitForTimeout(300);
          };
          await page.goto(new URL('syllabus', base).href);
          await page.locator('a[href="#main"]').first().waitFor();
          await leaveAt('the page scrolls', 150);
          await press('a[href="#main"]', '#main');
          await leaveAt('and so does its section', 500);
          await page.goBack();
          await isAt('Back returns to where the link was followed', 150);
          await page.goForward();
          await isAt('and Forward to where the section was left', 500);
          await page.close();
        } finally {
          await other.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
