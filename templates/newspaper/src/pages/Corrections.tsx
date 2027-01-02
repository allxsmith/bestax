import { Link } from 'react-router';
import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/hooks';
import { RuledHead } from '../composites/Story';
import { clock } from '../data/paper';
import { BRIDGE, CORRECTION } from '../data/stories';

const MADE = [
  {
    when: `Today, ${clock(CORRECTION.time)}`,
    text: CORRECTION.text,
    to: `/stories/${BRIDGE}`,
    story: 'The swing bridge',
  },
  {
    when: 'Yesterday',
    text: 'We said the steps to Needle Cove were 60. There are 62. Our reporter counted them again, both ways.',
    to: '/stories/needle-cove-path',
    story: 'The cliff path to Needle Cove',
  },
  {
    when: 'April 28',
    text: 'The triangle at Saltgate’s concert rested for 88 bars, not 80. We’re sorry, and so would you be.',
    to: '/stories/saltgate-spring-concert',
    story: 'Saltgate’s concert',
  },
];

/** What the paper got wrong, and put right. */
export function Corrections() {
  useTitle('Corrections');
  return (
    <div className="page-width page-body form-page">
      <Title as="h1" className="hd is-story" mb="0">
        Corrections
      </Title>
      <Paragraph className="read is-story-dek">
        When we get something wrong we fix it, and say so on the story and here.
      </Paragraph>
      <div className="block-gap">
        <RuledHead
          more={{ to: '/opinion/letters', text: 'Tell us about another' }}
        >
          This spring
        </RuledHead>
        <ul className="corrections">
          {MADE.map(each => (
            <li key={each.when}>
              <Paragraph className="is-strong is-small">{each.when}</Paragraph>
              <Paragraph className="read is-18">{each.text}</Paragraph>
              <Link to={each.to} className="plain-link is-small">
                {each.story}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
