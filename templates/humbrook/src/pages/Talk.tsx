import { Link, Navigate } from 'react-router';
import {
  FloatButton,
  FloatButtons,
  Icon,
  Title,
} from '@allxsmith/bestax-bulma';
import { useScrollPlace } from '../blocks/scroll-memory';
import { ListColumn } from '../composites/ListColumn';
import { PhoneTabs } from '../composites/PhoneTabs';
import { addressOf, useHumbrook } from '../composites/humbrook';
import { useWidth } from '../composites/useWidth';
import { FIRST } from '../data/script';

/** The list as a page, on a phone. Anywhere wider it's beside a channel. */
export function Talk() {
  return useWidth() === 'phone' ? (
    <TalkPage />
  ) : (
    <Navigate to={addressOf(FIRST)} replace />
  );
}

function TalkPage() {
  const place = useScrollPlace();
  const { knockOn } = useHumbrook();
  return (
    <div className="talk">
      <Title as="h1" visibility="sr-only" tabIndex={-1}>
        Talk
      </Title>
      <div className="talk-list" ref={place}>
        <ListColumn hasPlaces={false} />
      </div>
      <FloatButtons className="talk-new">
        <FloatButton
          showLabel
          icon={<Icon name="phone" />}
          aria-label="New call"
          onClick={() => knockOn()}
        />
        <FloatButton
          as={Link}
          to="/app/new"
          color="primary"
          showLabel
          icon={<Icon name="pen-to-square" />}
          aria-label="New message"
        />
      </FloatButtons>
      <PhoneTabs />
    </div>
  );
}
