import { Link as RouterLink } from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { Band } from '../blocks/marketing-kit';

/** The offer at the foot of the home page. */
export function ContactBand() {
  return (
    <Band aria-labelledby="hire">
      <CallToAction
        titleId="hire"
        icon="gauge-high"
        title="Is your build slower than it should be?"
        text="I take on two contract projects a year, on build speed, release tooling and developer experience. February is open."
        actions={
          <>
            <Button
              as={RouterLink}
              to="/contact?topic=work"
              color="white"
              size="medium"
            >
              <Icon name="paper-plane" />
              <span>Tell me about it</span>
            </Button>
            <Button
              as={RouterLink}
              to="/projects/kettlecache"
              color="white"
              isOutlined
              size="medium"
            >
              <Icon name="book-open" />
              <span>Read a case study</span>
            </Button>
          </>
        }
      />
    </Band>
  );
}
