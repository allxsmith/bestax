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
import { screen } from './_screens';
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsMarketing', group: 'Patterns', page: 'Marketing sections', sets: [],
  screens: [
    screen("Hero", () => <Hero />),
    screen("Marketing kit", () => <MarketingKit />),
    screen("Feature grid", () => <FeatureGrid />),
    screen("Steps", () => <Steps />),
    screen("Stats band", () => <StatsBand />),
    screen("Logo row", () => <LogoRow />),
    screen("Testimonials", () => <Testimonials />),
    screen("Pricing", () => <Pricing />),
    screen("FAQ", () => <Faq />),
    screen("Call to action", () => <CallToAction />),
    screen("App download", () => <AppDownload />),
    screen("Device frame", () => <DeviceFrame />, { css: '.screen{overflow:hidden}' }),
    screen("Newsletter sign-up", () => <Newsletter />),
    screen("Waitlist", () => <Waitlist />),
    screen("Countdown", () => <Countdown />),
    screen("Campaign progress", () => <CampaignProgress />),
    screen("Notice bar", () => <NoticeBar />),
    screen("Work grid", () => <WorkGrid />),
    screen("Team grid", () => <TeamGrid />),
    screen("Pale tones", () => <PaleTones />),
  ],
});
