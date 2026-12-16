import { Link } from 'react-router';
import { Button, Icon, Tag } from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { Band } from '../blocks/marketing-kit';
import { PRACTICE } from '../content';

/** The new-patient offer, on the home and services pages. */
export function OfferCta() {
  return (
    <Band aria-labelledby="offer-title">
      <CallToAction
        titleId="offer-title"
        eyebrow={
          <Tag isRounded color="white">
            <Icon name="gift" size="small" />
            <span>New patients</span>
          </Tag>
        }
        title="Your first exam, cleaning and X-rays for $99"
        text="No insurance needed. Book online in two minutes, or call and we find you a time."
        actions={
          <>
            <Button as={Link} to="/book" color="white" size="medium">
              <Icon name="calendar-check" />
              <span>Book your first visit</span>
            </Button>
            <Button
              as="a"
              href={PRACTICE.phoneHref}
              color="white"
              isOutlined
              size="medium"
            >
              <Icon name="phone" />
              <span>{PRACTICE.phone}</span>
            </Button>
          </>
        }
      />
    </Band>
  );
}
