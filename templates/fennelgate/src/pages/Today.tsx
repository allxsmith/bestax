import { Column, Columns, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { useClinic } from '../clinic.tsx';
import { BuildingChart } from '../composites/BuildingChart.tsx';
import { RoomsChart, StaffChart, WaitChart } from '../composites/DayCharts.tsx';
import { LaterNotice } from '../composites/LaterNotice.tsx';
import { NoShows } from '../composites/NoShows.tsx';
import { RoomsNow, WaitingNow } from '../composites/RightNow.tsx';
import { Turns } from '../composites/Turns.tsx';
import { useTitle } from '../composites/useTitle.ts';
import { inStage, NO_SHOWS } from '../data/day.ts';
import { count, time, word } from '../data/format.ts';

/** Fewer minutes than this behind is close to time. */
const BEHIND = 15;

/** The clinic's day on one page: who runs behind, and who waits for it. */
export function Today() {
  useTitle('Today');
  const { day, later } = useClinic();
  const [most, next] = day.byBehind;
  const inRooms =
    inStage(day, 'in-room').length + inStage(day, 'seen-now').length;
  const visits = day.visits.length + NO_SHOWS.length;
  return (
    <>
      <Columns className="page-head" isVCentered={false}>
        <Column>
          <Title as="h1" textSize="1" mb="3">
            {most.behind >= BEHIND
              ? `${most.clinician.short} is ${most.behind} minutes behind`
              : 'Everyone is close to time'}
          </Title>
          <Paragraph className="is-quiet lead">
            The other {word(day.turns.length - 1)} are at most{' '}
            {count(next.behind, 'minute')} behind. Of today’s {visits} visits,{' '}
            {inStage(day, 'done').length} are done, {inRooms} are in rooms,{' '}
            {inStage(day, 'waiting').length} are in the waiting room,{' '}
            {inStage(day, 'to-come').length} are still to come and{' '}
            {NO_SHOWS.length} did not come. The last should end at{' '}
            {time(day.lastEnds)}.
          </Paragraph>
        </Column>
        {later && (
          <Column sizeDesktop={5}>
            <LaterNotice later={later} />
          </Column>
        )}
      </Columns>
      <Turns day={day} />
      <div className="building">
        <BuildingChart day={day} />
        <div className="building-side">
          <WaitingNow day={day} />
          <RoomsNow />
        </div>
      </div>
      <Columns className="pair">
        <Column sizeDesktop="half">
          <WaitChart />
        </Column>
        <Column sizeDesktop="half">
          <StaffChart />
        </Column>
      </Columns>
      <Columns className="pair">
        <Column sizeDesktop="half">
          <RoomsChart />
        </Column>
        <Column sizeDesktop="half">
          <NoShows />
        </Column>
      </Columns>
      <Paragraph className="is-quiet" mt="5">
        Fennelgate and its figures are made up. Visits carry a number and
        nothing about the person, and nothing here is medical advice.
      </Paragraph>
    </>
  );
}
