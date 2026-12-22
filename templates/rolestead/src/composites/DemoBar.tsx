import { Icon, Paragraph, Section, Strong } from '@allxsmith/bestax-bulma';
import { SITE } from '../data/jobs';
import { PlainLink } from './PlainLink';

/**
 * The band over every page that says the board is invented. It stands in
 * for the gallery's notice-bar block until that lands.
 */
export function DemoBar() {
  return (
    <Section
      aria-label="Demo notice"
      bgColor="warning"
      backgroundColorShade="soft"
      py="2"
    >
      <Paragraph
        textAlign="centered"
        textSize="6"
        textColor="warning"
        colorShade="on-scheme"
      >
        <Icon name="flask" /> <Strong textColor="inherit">Demo site.</Strong>{' '}
        {SITE.name} is invented. Nothing you send here goes anywhere.{' '}
        <PlainLink to="/legal/terms">
          <Strong textColor="inherit">About this demo</Strong>
        </PlainLink>
      </Paragraph>
    </Section>
  );
}
