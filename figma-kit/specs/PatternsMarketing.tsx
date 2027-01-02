import Hero from '../../templates/_blocks/hero/preview/App';
import MarketingKit from '../../templates/_blocks/marketing-kit/preview/App';
import FeatureGrid from '../../templates/_blocks/feature-grid/preview/App';
import Steps from '../../templates/_blocks/steps/preview/App';
import StatsBand from '../../templates/_blocks/stats-band/preview/App';
import LogoRow from '../../templates/_blocks/logo-row/preview/App';
import Testimonials from '../../templates/_blocks/testimonials/preview/App';
import Pricing from '../../templates/_blocks/pricing/preview/App';
import Faq from '../../templates/_blocks/faq/preview/App';
import CallToAction from '../../templates/_blocks/call-to-action/preview/App';
import AppDownload from '../../templates/_blocks/app-download/preview/App';
import DeviceFrame from '../../templates/_blocks/device-frame/preview/App';
import Newsletter from '../../templates/_blocks/newsletter/preview/App';
import Waitlist from '../../templates/_blocks/waitlist/preview/App';
import Countdown from '../../templates/_blocks/countdown/preview/App';
import CampaignProgress from '../../templates/_blocks/campaign-progress/preview/App';
import NoticeBar from '../../templates/_blocks/notice-bar/preview/App';
import WorkGrid from '../../templates/_blocks/work-grid/preview/App';
import TeamGrid from '../../templates/_blocks/team-grid/preview/App';
import PaleTones from '../../templates/_blocks/pale-tones/preview/App';
import { kit } from 'kit';
import { say, screen } from './_screens';
// Each screen is a block's own demo, as bestax.io/templates/blocks shows it. Where the demo talks about the block, the screen says what a site would say.
export default kit({
  name: 'PatternsMarketing',
  group: 'Patterns',
  page: 'Marketing sections',
  sets: [],
  screens: [
    screen('Hero', () => <Hero />, {
      act: say({
        'An invented bookshop on': 'A bookshop on',
        'A dark band whose picture fills it from a tablet up.':
          'An author, a long table and a pot of tea. Members sit for free.',
      }),
    }),
    screen('Marketing kit', () => <MarketingKit />, {
      act: say({
        Features: 'Our care',
        'A section head': 'Gentle dentistry, close to home',
        'An eyebrow, a size 3 heading and a line under it.':
          'Check-ups, cleanings and repairs for the whole family.',
        'A soft tag': 'New patients welcome',
        'Muted band': 'For families',
        "On the scheme's second shade": 'Children under six are seen for free',
        'On primary': 'Book online',
        'White words on primary': 'Your visit starts on time',
        'A white eyebrow': '4.9 from 860 patients',
        'fa-rocket': 'fa-calendar-check',
      }),
    }),
    screen('Feature grid', () => <FeatureGrid />),
    screen('Steps', () => <Steps />),
    screen('Stats band', () => <StatsBand />),
    screen('Logo row', () => <LogoRow />, {
      act: say({ 'Brackenborough Readers': 'Bracken Readers' }),
    }),
    screen('Testimonials', () => <Testimonials />),
    screen('Pricing', () => <Pricing />),
    screen('FAQ', () => <Faq />),
    screen('Call to action', () => <CallToAction />),
    screen('App download', () => <AppDownload />, {
      css: '.section>.container{max-width:53rem!important}.section>.container>:nth-child(2){margin-bottom:1.5rem!important}',
      act: h =>
        h
          .querySelectorAll('.container > .block, .container > [role=status]')
          .forEach(e => e.remove()),
    }),
    screen('Device frame', () => <DeviceFrame />, {
      css: '.screen{overflow:hidden}.section>div{justify-content:center!important}',
    }),
    screen('Newsletter sign-up', () => <Newsletter />),
    screen('Waitlist', () => <Waitlist />),
    screen('Countdown', () => <Countdown />, {
      act: say(
        {
          Countdown: 'Coming up at Fernhill',
          'In a box, with a heading': 'Summer book fair',
          'Raised, in the code family, shrunk to fit a narrow card':
            'Next invites',
          'Flat, hours to seconds': 'The shop is at lunch',
          'Running out': 'An evening with Ines Varga',
          'onReached has run 0 times.': 'Forty seats, one for each reader.',
          'Large, on a clock that stands still': 'The winter sale ends in',
        },
        h => h.querySelector('[data-sample=never]')!.closest('.cell')!.remove()
      ),
    }),
    screen('Campaign progress', () => <CampaignProgress />),
    screen('Notice bar', () => <NoticeBar />, {
      act: say({
        'Demo site.': 'We are moving.',
        'Marlow & Finch and everyone on this site are invented, and nothing here is legal advice.':
          'Our Westvale office opens at 40 Canal Street on January 4.',
        'About this template': 'See the new address',
        'A notice over every page': 'Marlow & Finch, attorneys at law',
        'Demo.': 'Planned work.',
        'No real money moves here.':
          'Card payments pause on Sunday from 2 to 4 AM.',
        'fa-flask': 'fa-screwdriver-wrench',
      }),
    }),
    screen('Work grid', () => <WorkGrid />, {
      act: say({
        'Work grid': 'Our work',
        'gutterglow-for-very-long-project-names --since': 'gutterglow --since',
        'gutterglow-for-very-long-project-names': 'gutterglow',
      }),
    }),
    screen('Team grid', () => <TeamGrid />, {
      act: say({ 'Team grid': 'The people here' }, h => {
        for (const [from, to] of [
          ['Sam Ellery', 'Tess Ellery'],
          ['SE', 'TE'],
        ])
          [...h.querySelectorAll('*')].filter(
            e => !e.children.length && e.textContent === from
          )[1].textContent = to;
      }),
    }),
    screen('Pale tones', () => <PaleTones />),
  ],
});
