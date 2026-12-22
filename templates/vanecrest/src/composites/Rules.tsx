// What makes a market Yes, who says so, and where it is on its way there.
import {
  Column,
  Columns,
  DescriptionList,
  Paragraph,
  Span,
  Timeline,
} from '@allxsmith/bestax-bulma';
import { SectionBox } from '../blocks/section-box';
import { dateAndHour, longDate, shortDate } from '../data/dates.ts';
import type { Market } from '../data/markets.ts';

export function Rules({ market }: { market: Market }) {
  const { opened, closes, result, rules, source, outcomes } = market;
  const winner = outcomes.find(({ id }) => id === result?.yes)?.name;
  const steps = [
    { title: 'Market opened', when: longDate(-opened), icon: 'flag' },
    {
      title: result ? 'Trading closed' : 'Trading closes',
      when: dateAndHour(closes),
      icon: 'lock',
    },
    {
      title: 'Outcome proposed',
      when: result
        ? 'From the source, the same day'
        : 'From the source, within a day',
      icon: 'gavel',
    },
    {
      title: 'Challenge window',
      when: result ? 'Nobody disputed it' : 'Two hours to dispute it',
      icon: 'hourglass-half',
    },
    {
      title: 'Paid out',
      when: result
        ? `${shortDate(closes)}, $1 a share to ${winner ?? 'No'}`
        : '$1 a share to the right side',
      icon: 'coins',
    },
  ];
  return (
    <SectionBox
      id="rules"
      icon="scale-balanced"
      title="Rules"
      note="How this market resolves"
      mb="5"
    >
      <Columns>
        <Column sizeWidescreen="7">
          <Paragraph mb="4">{rules}</Paragraph>
          <DescriptionList orientation="horizontal">
            <DescriptionList.Item label="Source" value={source} />
            <DescriptionList.Item
              label="Resolver"
              value="The Vanecrest market desk"
            />
            <DescriptionList.Item
              label="If cancelled"
              value="Every share is refunded at what it cost"
            />
          </DescriptionList>
        </Column>
        <Column sizeWidescreen="5">
          <Timeline active={result ? steps.length : 1} titleAs="p">
            {steps.map(({ title, when, icon }, at) => {
              const done = Boolean(result) || at === 0;
              return (
                <Timeline.Item
                  key={title}
                  icon={done ? 'check' : icon}
                  color={done ? 'success' : undefined}
                  title={
                    <>
                      {title}
                      {done && <Span visibility="sr-only">, done</Span>}
                    </>
                  }
                >
                  <Paragraph textSize="7" textColor="grey">
                    {when}
                  </Paragraph>
                </Timeline.Item>
              );
            })}
          </Timeline>
        </Column>
      </Columns>
    </SectionBox>
  );
}
