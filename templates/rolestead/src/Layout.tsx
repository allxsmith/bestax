import { Outlet, useNavigation } from 'react-router';
import { Progress } from '@allxsmith/bestax-bulma';
import { DemoBar } from './composites/DemoBar';
import { Footer } from './composites/Footer';
import { SiteNav } from './composites/SiteNav';

/** Every page but the home page: the demo notice, the navbar, the page and the footer. */
export function Layout() {
  const busy = useNavigation().state !== 'idle';
  return (
    <>
      <DemoBar />
      <SiteNav />
      {busy && <Progress size="small" color="primary" aria-label="Loading" />}
      <main id="main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
