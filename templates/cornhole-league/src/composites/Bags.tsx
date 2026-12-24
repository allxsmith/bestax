import { Flex, Icon, IconText, Span } from '@allxsmith/bestax-bulma';

export type BagSide = 'red' | 'blue';

/** Red bags take Bulma's danger red and blue bags its link blue. */
export const SIDE_COLOR = { red: 'danger', blue: 'link' } as const;

export const SIDE_NAME = { red: 'Red', blue: 'Blue' } as const;

/**
 * A frame's four bags as marks: a filled circle for a bag in the hole, a
 * filled square for one on the board, and an empty ring for one off it. The
 * shapes differ, so the row reads without its color, and its words are
 * there for a screen reader.
 */
export function BagDots({
  side,
  holes,
  boards,
}: {
  side: BagSide;
  holes: number;
  boards: number;
}) {
  const off = Math.max(0, 4 - holes - boards);
  const color = SIDE_COLOR[side];
  return (
    <Flex display="inline-flex" alignItems="center">
      <Span visibility="sr-only">
        {holes} in, {boards} on, {off} off
      </Span>
      {Array.from({ length: holes }, (_, k) => (
        <Icon
          key={`in-${k}`}
          name="circle"
          size="small"
          textSize="7"
          textColor={color}
          aria-hidden
        />
      ))}
      {Array.from({ length: boards }, (_, k) => (
        <Icon
          key={`on-${k}`}
          name="square"
          size="small"
          textSize="7"
          textColor={color}
          colorShade="70"
          aria-hidden
        />
      ))}
      {Array.from({ length: off }, (_, k) => (
        <Icon
          key={`off-${k}`}
          name="circle"
          variant="regular"
          size="small"
          textSize="7"
          textColor="grey-light"
          aria-hidden
        />
      ))}
    </Flex>
  );
}

/** What the three marks mean, and what each is worth. */
export function BagLegend() {
  return (
    <Flex gap="4" flexWrap="wrap" textSize="7" textColor="grey">
      <IconText
        iconProps={{ name: 'circle', size: 'small' }}
        display="inline-flex"
        alignItems="center"
        flexWrap="nowrap"
      >
        <span>In the hole, 3</span>
      </IconText>
      <IconText
        iconProps={{
          name: 'square',
          size: 'small',
          colorShade: '70',
          textColor: 'grey',
        }}
        display="inline-flex"
        alignItems="center"
        flexWrap="nowrap"
      >
        <span>On the board, 1</span>
      </IconText>
      <IconText
        iconProps={{ name: 'circle', variant: 'regular', size: 'small' }}
        display="inline-flex"
        alignItems="center"
        flexWrap="nowrap"
      >
        <span>Off, 0</span>
      </IconText>
    </Flex>
  );
}
