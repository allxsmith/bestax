import type { CSSProperties } from 'react';
import {
  Block,
  Box,
  Column,
  Columns,
  Icon,
  Span,
} from '@allxsmith/bestax-bulma';

/** Tasks in a plan of six weeks: the weekday each starts on, and its length. */
const TASKS = [
  { name: 'Research', start: 1, days: 6, color: 'link' },
  { name: 'Design review', start: 7, days: 6, color: 'primary' },
  { name: 'Build the importer', start: 13, days: 8, color: 'success' },
  { name: 'Beta with 5 teams', start: 21, days: 5, color: 'warning' },
  { name: 'Launch', start: 26, days: 3, color: 'danger' },
] as const;

/**
 * A drawn look at the product: linked tasks on a timeline. It stands in for
 * a screenshot, so a screen reader gets one line in place of its parts.
 */
export function PlanPreview() {
  return (
    <Box
      role="img"
      aria-label="A plan’s timeline: research, a design review, building the importer, a beta with 5 teams and the launch, each linked to the one before it."
      bgColor="scheme-main-bis"
      shadow="shadowless"
      p="4"
    >
      <Span display="block" textSize="7" textWeight="medium" mb="3">
        <Icon name="timeline" size="small" /> Q1 launch, timeline
      </Span>
      <Box p="4">
        {TASKS.map(({ name, start, days, color }, at) => {
          const place = { '--start': start, '--days': days } as CSSProperties;
          return (
            <Columns key={name} isMobile isVCentered gap="2" mb="0">
              <Column sizeMobile="5" sizeTablet="3" textSize="7">
                {name}
              </Column>
              <Column>
                <div className="plan-lane" style={place}>
                  {at > 0 && <span className="plan-link" />}
                  <Block mb="0" bgColor={color} className="plan-bar" />
                </div>
              </Column>
            </Columns>
          );
        })}
      </Box>
    </Box>
  );
}
