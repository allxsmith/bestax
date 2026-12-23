import { Block, Span } from '@allxsmith/bestax-bulma';
import { part } from '../content';

/** A day as a small calendar leaf: the month, the date and the weekday. */
export function DateTile({ day }: { day: string }) {
  return (
    <Block
      className="date-tile"
      bgColor="primary"
      backgroundColorShade="soft"
      textColor="primary"
      colorShade="bold"
      radius="normal"
      textAlign="centered"
      textSize="7"
      py="2"
      mb="0"
      flexShrink="0"
    >
      <time dateTime={day}>
        <Span display="block" textWeight="bold" textTransform="uppercase">
          {part(day, { month: 'short' })}
        </Span>
        <Span display="block" textWeight="bold" textSize="4">
          {part(day, { day: 'numeric' })}
        </Span>
        <Span display="block">{part(day, { weekday: 'short' })}</Span>
      </time>
    </Block>
  );
}
