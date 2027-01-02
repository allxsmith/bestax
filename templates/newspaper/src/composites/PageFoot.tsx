import { Link } from 'react-router';
import { Footer, Paragraph } from '@allxsmith/bestax-bulma';
import { PAPER } from '../data/paper';

export function PageFoot() {
  return (
    <Footer className="page-foot">
      <div className="page-width page-foot-row">
        <Paragraph className="word">{PAPER}</Paragraph>
        <Paragraph className="is-quiet">
          A demo. The town, its people and all of its news are made up.
        </Paragraph>
        <nav aria-label="The paper" className="page-foot-links">
          <Link to="/opinion/letters">Write to us</Link>
          <Link to="/corrections">Corrections</Link>
          <Link to="/subscribe">Subscribe</Link>
        </nav>
      </div>
    </Footer>
  );
}
