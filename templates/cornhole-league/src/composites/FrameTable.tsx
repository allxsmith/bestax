import { Span, Table, Tbody, Td, Th, Thead, Tr } from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { playerById } from '../data/league';
import type { Frame } from '../data/season';
import { BagDots, SIDE_COLOR, SIDE_NAME } from './Bags';
import { ColumnHead } from '../blocks/standings';

const firstName = (id: string) => playerById(id)?.name.split(' ')[0] ?? '';

/** What a frame scored: "Red +2", "Blue +4", or a wash. */
export function FramePoints({ frame }: { frame: Pick<Frame, 'side' | 'pts'> }) {
  if (!frame.side) return <Span textColor="grey">Wash</Span>;
  return (
    <PaleTag color={SIDE_COLOR[frame.side]}>
      <Span displayTablet="none" visibility="sr-only">
        {SIDE_NAME[frame.side]}{' '}
      </Span>
      <Span displayMobile="none">{SIDE_NAME[frame.side]}&nbsp;</Span>+
      {frame.pts}
    </PaleTag>
  );
}

/**
 * A game, a frame a row: each side's four bags and who threw them, what the
 * frame scored once the sides cancel, and the game's score after it.
 */
export function FrameTable({
  label,
  frames,
}: {
  label: string;
  frames: readonly Frame[];
}) {
  return (
    <Table isResponsive isFullwidth isNarrow aria-label={label} mb="0">
      <Thead>
        <Tr>
          <Th pl="5" isNarrow>
            <Span displayMobile="none">Frame</Span>
            <Span displayTablet="none" aria-hidden>
              #
            </Span>
          </Th>
          <Th>
            Red<Span displayMobile="none"> bags</Span>
          </Th>
          <Th>
            Blue<Span displayMobile="none"> bags</Span>
          </Th>
          <Th>
            <ColumnHead label="Pts" title="Points the frame scored" />
          </Th>
          <Th pr="5" textAlign="right">
            Game
          </Th>
        </Tr>
      </Thead>
      <Tbody>
        {frames.map(frame => (
          <Tr key={frame.n}>
            <Th scope="row" pl="5" isVcentered textWeight="normal">
              {frame.n}
            </Th>
            <Td isVcentered>
              <BagDots side="red" holes={frame.redIn} boards={frame.redOn} />
              <Span displayMobile="none" textSize="7" textColor="grey" ml="2">
                {firstName(frame.red)}
              </Span>
            </Td>
            <Td isVcentered>
              <BagDots side="blue" holes={frame.blueIn} boards={frame.blueOn} />
              <Span displayMobile="none" textSize="7" textColor="grey" ml="2">
                {firstName(frame.blue)}
              </Span>
            </Td>
            <Td isVcentered>
              <FramePoints frame={frame} />
            </Td>
            <Td isVcentered pr="5" textAlign="right" textWeight="semibold">
              {frame.redTotal}–{frame.blueTotal}
            </Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}
