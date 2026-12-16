// A leaderboard: the people or things a dashboard ranks, best first, each
// with its place, a picture, its name and a line under it, a figure, and a
// bar for how far it has come toward its goal. The first place wears a
// crown. It sits flush in a section box, its rows divided edge to edge.
import type { ReactNode } from 'react';
import {
  Avatar,
  Block,
  Column,
  Columns,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Progress,
  Skeleton,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

type Tone = 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export interface LeaderboardEntry {
  id: string;
  /** Who or what is ranked. The avatar's initials come from it. */
  name: string;
  /** A line under the name, such as a region or a class. */
  detail?: ReactNode;
  /** A figure before the bar, such as what it booked. */
  value?: ReactNode;
  /** How far toward its goal, in percent. Past 100 is past the goal. */
  progress?: number;
  /** A picture in place of the avatar drawn from the name. */
  avatar?: ReactNode;
}

export interface LeaderboardProps {
  /** The ranked entries, best first. */
  entries: LeaderboardEntry[];
  /** What the list is called to a screen reader, such as "Top reps". */
  label: string;
  /** What `progress` is a share of, read after each bar's figure. */
  goalLabel?: string;
  /** The name as it's shown, to make it a link with a router's `Link`. */
  renderName?: (entry: LeaderboardEntry, name: ReactNode) => ReactNode;
  /** The bar's color for a progress. Left out: success at the goal, then primary, warning and danger. */
  progressColor?: (progress: number) => Tone;
  /** The first entry's place, for a page after the first. */
  start?: number;
  /**
   * Puts each bar under its name at every width, for a list in a narrow
   * column. Left out, the bar sits beside the name from a tablet up.
   */
  stacked?: boolean;
  /** Skeleton rows while the entries load. */
  loading?: boolean;
  /** How many skeleton rows `loading` shows. */
  rows?: number;
  /** What shows with no entries, such as an `EmptyState`. */
  empty?: ReactNode;
}

const byProgress = (progress: number): Tone =>
  progress >= 100
    ? 'success'
    : progress >= 85
      ? 'primary'
      : progress >= 70
        ? 'warning'
        : 'danger';

function Row({ first, children }: { first: boolean; children: ReactNode }) {
  return (
    <li>
      {!first && <Divider my="0" />}
      <Columns isMobile isVCentered gap="2" px="5" py="1" mx="0" my="0">
        {children}
      </Columns>
    </li>
  );
}

export function Leaderboard({
  entries,
  label,
  goalLabel = 'of goal',
  renderName = (_entry, name) => name,
  progressColor = byProgress,
  start = 1,
  stacked = false,
  loading = false,
  rows = 5,
  empty,
}: LeaderboardProps) {
  if (loading) {
    return (
      <Flex
        as="ul"
        role="list"
        flexDirection="column"
        aria-label={label}
        aria-busy
      >
        {Array.from({ length: rows }, (_, k) => (
          <Row key={k} first={k === 0}>
            <Column isNarrow>
              <Icon name="user" textColor="grey" />
            </Column>
            <Column>
              {/* A stacked row's bar is a third line, under the name. */}
              <Skeleton variant="lines" lines={stacked ? 3 : 2} />
            </Column>
            {!stacked && (
              <Column size="5" displayMobile="none">
                <Skeleton variant="lines" lines={1} />
              </Column>
            )}
          </Row>
        ))}
      </Flex>
    );
  }
  if (entries.length === 0 && empty) return <>{empty}</>;
  return (
    <Flex as="ul" role="list" flexDirection="column" aria-label={label}>
      {entries.map((entry, k) => {
        const place = start + k;
        const crowned = place === 1;
        const progress = entry.progress;
        // One bar, beside the name from a tablet up and under it on a
        // phone, where the row has no room for both, or under it at every
        // width when the list is stacked.
        const bar = progress !== undefined && (
          <Flex alignItems="center" gap="2">
            <Progress
              value={Math.min(progress, 100)}
              max={100}
              size="small"
              color={progressColor(progress)}
              mb="0"
              aria-label={`${entry.name}: ${progress}% ${goalLabel}`}
            />
            <Strong textSize="7" aria-hidden>
              {progress}%
            </Strong>
          </Flex>
        );
        return (
          <Row key={entry.id} first={k === 0}>
            <Column isNarrow>
              {crowned ? (
                <Icon name="crown" textColor="warning" colorShade="bold" />
              ) : (
                <Icon textColor="grey" textWeight="semibold">
                  <Span>{place}</Span>
                </Icon>
              )}
              <Span visibility="sr-only">Place {place}</Span>
            </Column>
            <Column isNarrow>
              {entry.avatar ?? (
                <Avatar name={entry.name} size="32x32" aria-hidden />
              )}
            </Column>
            <Column>
              <Strong display="block">{renderName(entry, entry.name)}</Strong>
              {entry.detail && (
                <Paragraph textSize="7" textColor="grey">
                  {entry.detail}
                </Paragraph>
              )}
              {bar && (
                <Block
                  mt="1"
                  mb="0"
                  displayTablet={stacked ? undefined : 'none'}
                >
                  {bar}
                </Block>
              )}
            </Column>
            {entry.value !== undefined && (
              <Column isNarrow textWeight="semibold" displayMobile="none">
                {entry.value}
              </Column>
            )}
            {bar && !stacked && (
              <Column size="5" displayMobile="none">
                {bar}
              </Column>
            )}
          </Row>
        );
      })}
    </Flex>
  );
}
