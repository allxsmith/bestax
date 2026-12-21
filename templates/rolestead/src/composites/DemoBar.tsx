import { Link } from 'react-router';
import { Icon, Paragraph, Section, Strong } from '@allxsmith/bestax-bulma';
import { SITE } from '../data/jobs';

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
        textSize="7"
        textColor="warning"
        colorShade="on-scheme"
      >
        <Icon name="flask" size="small" />{' '}
        <Strong textColor="inherit">Demo site.</Strong> {SITE.name} is invented.
        Nothing you send here goes anywhere.{' '}
        <Link to="/legal/terms">About this demo</Link>
      </Paragraph>
    </Section>
  );
}
