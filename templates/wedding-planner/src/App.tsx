import { Block } from '@allxsmith/bestax-bulma';
import Contact from './Contact.tsx';
import Gallery from './Gallery.tsx';
import Header from './Header.tsx';
import SiteFooter from './SiteFooter.tsx';
import Steps from './Steps.tsx';
import Testimonials from './Testimonials.tsx';

function App() {
  return (
    <Block textAlignMobile="centered">
      <Header />
      <Testimonials />
      <Steps />
      <Gallery />
      <Contact />
      <SiteFooter />
    </Block>
  );
}

export default App;
