import { Span } from '@allxsmith/bestax-bulma';

/**
 * An amount in a ticket's narrow column: "1,834.82145 BMTH" may break before
 * its coin, never inside the number, and a long number is written smaller on
 * a phone so the column holds it.
 */
export function WholeAmount({ children }: { children: string }) {
  const [number, unit] = children.split(' ');
  return (
    <>
      <Span
        display="inline-block"
        textSizeMobile={number.length > 9 ? '7' : '6'}
      >
        {number}
      </Span>
      {unit && ` ${unit}`}
    </>
  );
}
