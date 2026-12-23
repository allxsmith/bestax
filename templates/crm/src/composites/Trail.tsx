// What's happened on a deal or with a contact, under the days it happened,
// with a choice of what kind to show.
import { useState } from 'react';
import {
  Block,
  Paragraph,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { ActivityFeed } from '../blocks/activity-feed';
import { SectionBox } from '../blocks/section-box';
import { TODAY, type Activity } from '../data/seed';
import { daysBetween } from '../dates';
import { useFeed } from './useFeed';

const SHOW: { value: string; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'email', label: 'Emails' },
  { value: 'call', label: 'Calls' },
  { value: 'meeting', label: 'Meetings' },
  { value: 'note', label: 'Notes' },
];

const DAYS: { title: string; has: (days: number) => boolean }[] = [
  { title: 'Today', has: days => days <= 0 },
  { title: 'This week', has: days => days > 0 && days < 7 },
  { title: 'Earlier', has: days => days >= 7 },
];

export function Trail({
  title,
  activities,
}: {
  title: string;
  activities: Activity[];
}) {
  const feed = useFeed();
  const [show, setShow] = useState('all');
  const shown = activities
    .filter(a => show === 'all' || a.kind === show)
    .sort((a, b) => b.day.localeCompare(a.day));
  return (
    <SectionBox icon="clock-rotate-left" title={title}>
      <SegmentedControl
        aria-label="Show"
        size="small"
        value={show}
        onChange={value => setShow(value)}
        mb="4"
      >
        {SHOW.map(one => (
          <SegmentedControl.Segment key={one.value} value={one.value}>
            {one.label}
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
      {DAYS.map(day => {
        const held = shown.filter(a => day.has(daysBetween(a.day, TODAY)));
        return (
          held.length > 0 && (
            <Block key={day.title}>
              <Title as="h3" textSize="7" mb="3">
                {day.title}
              </Title>
              <ActivityFeed events={feed(held)} />
            </Block>
          )
        );
      })}
      {!shown.length && <Paragraph>Nothing here yet.</Paragraph>}
    </SectionBox>
  );
}
