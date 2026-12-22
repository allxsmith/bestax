import { useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Container,
  Control,
  Field,
  Icon,
  Input,
  ListItem,
  Notification,
  Pagination,
  Paragraph,
  SegmentedControl,
  Tag,
  Tags,
  Timeline,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { Band } from '../../blocks/marketing-kit';
import { PageHead } from '../../composites/site/PageHead.tsx';
import { pageOf, useAddress } from '../../composites/useAddress.ts';
import { useKeepFocus } from '../../composites/useKeepFocus.ts';
import { CHANGES, type ChangeKind } from '../../site/content.ts';

const PER_PAGE = 4;
const KINDS: ('All' | ChangeKind)[] = ['All', 'New', 'Improved', 'Fixed'];
const COLOR = {
  New: 'success',
  Improved: 'primary',
  Fixed: 'warning',
} as const;
const ICON = { New: 'star', Improved: 'arrow-up', Fixed: 'wrench' } as const;

/** The changelog by email: an address, then a word that it was taken. */
function Subscribe() {
  const [sent, setSent] = useState(false);
  const keepFocus = useKeepFocus();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSent(true);
    keepFocus('#subscribed');
  };
  return (
    <Box hasShadow={false} bgColor="scheme-main-bis" mt="6" mb="0">
      <Title as="h2" textSize="5">
        Get the changelog by email, once a month
      </Title>
      {sent ? (
        <Notification
          id="subscribed"
          tabIndex={-1}
          color="success"
          isLight
          mb="0"
        >
          You’re on the list. This demo sends nothing.
        </Notification>
      ) : (
        <form onSubmit={submit}>
          <Field hasAddons>
            <Control isExpanded hasIconsLeft iconLeftName="envelope">
              <Input
                type="email"
                required
                aria-label="Your email address"
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Control>
            <Control>
              <Button type="submit" color="primary">
                Subscribe
              </Button>
            </Control>
          </Field>
        </form>
      )}
    </Box>
  );
}

export function Changelog() {
  const [chosen, choose] = useAddress('kind', 'page');
  const kind = KINDS.find(each => each === chosen.kind) ?? 'All';
  const shown = CHANGES.filter(
    change => kind === 'All' || change.kind === kind
  );
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const current = Math.min(pageOf(chosen.page), pages);
  return (
    <>
      <PageHead
        icon="clock-rotate-left"
        eyebrow="Changelog"
        title="What’s new in Skimstone"
        text="Everything we ship, newest first."
      >
        <SegmentedControl
          aria-label="Kind of change"
          color="primary"
          isCentered
          value={kind}
          onChange={next =>
            choose({ kind: next === 'All' ? '' : String(next), page: '' })
          }
        >
          {KINDS.map(each => (
            <SegmentedControl.Segment key={each} value={each}>
              {each}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      </PageHead>

      <Band>
        <Container style={{ maxWidth: '46rem' }}>
          <Timeline titleAs="h2">
            {shown
              .slice((current - 1) * PER_PAGE, current * PER_PAGE)
              .map(change => (
                <Timeline.Item
                  key={change.title}
                  title={change.title}
                  time={change.date}
                  dateTime={change.dateTime}
                  color={COLOR[change.kind]}
                  icon={<Icon name={ICON[change.kind]} size="small" />}
                >
                  <Tags mb="2">
                    <Tag isRounded isLight color={COLOR[change.kind]}>
                      {change.kind}
                    </Tag>
                  </Tags>
                  <Paragraph>{change.text}</Paragraph>
                  {change.points.length > 0 && (
                    <UnorderedList ml="5" mt="2" style={{ listStyle: 'disc' }}>
                      {change.points.map(point => (
                        <ListItem key={point}>{point}</ListItem>
                      ))}
                    </UnorderedList>
                  )}
                </Timeline.Item>
              ))}
          </Timeline>
          {pages > 1 && (
            <Pagination
              aria-label="Changelog pages"
              align="centered"
              total={pages}
              current={current}
              onPageChange={next => choose({ page: String(next) }, true)}
              previousLabel="Newer"
              nextLabel="Older"
            />
          )}
          <Subscribe />
        </Container>
      </Band>
    </>
  );
}
