import { Link as RouterLink } from 'react-router';
import {
  Content,
  Link,
  Section,
  SubTitle,
  Tag,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { Words } from '../composites/Words';
import { useTitle } from '../composites/useTitle';
import { RELEASES } from '../content';

/** What changed in each version, and how long each is looked after. */
export function Releases() {
  useTitle('Release notes');
  return (
    <Section px="5" py="6">
      <article className="doc-page">
        <Title as="h1" textSize="2" textSizeMobile="3" mb="3">
          Release notes
        </Title>
        <SubTitle as="p" textSize="5" mb="6">
          What changed in each version, and how long we look after it.
        </SubTitle>
        <Timeline titleAs="h2">
          {RELEASES.map((release, at) => (
            <Timeline.Item
              key={release.id}
              id={release.id}
              title={
                <>
                  {release.version}{' '}
                  <Tag color={at === 0 ? 'primary' : undefined}>
                    {release.note}
                  </Tag>
                </>
              }
              time={release.date}
              color={at === 0 ? 'primary' : undefined}
            >
              <Content>
                <ul>
                  {release.changes.map(change => (
                    <li key={change}>
                      <Words text={change} />
                    </li>
                  ))}
                </ul>
                {release.link && (
                  <p>
                    <Link as={RouterLink} to={release.link.to}>
                      {release.link.label}
                    </Link>
                  </p>
                )}
              </Content>
            </Timeline.Item>
          ))}
        </Timeline>
      </article>
    </Section>
  );
}
