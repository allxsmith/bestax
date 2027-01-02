import { useEffect } from 'react';
import { useParams } from 'react-router';
import { Title } from '@allxsmith/bestax-bulma';
import { Keys } from '../composites/Keys';
import { Ticket } from '../composites/Ticket';
import { useTicket } from '../composites/useTicket';
import { useTitle } from '../composites/useTitle';
import { goTo, isPlace, useLunch } from '../lunch';
import { NotFound } from './NotFound';

export function Till() {
  const room = useLunch();
  const { place = room.at } = useParams();
  return isPlace(room, place) ? <TillAt place={place} /> : <NotFound />;
}

function TillAt({ place }: { place: string }) {
  const ticket = useTicket(place);
  const { tab, room } = ticket;
  useTitle(`Till, ${tab.name}`);
  // Both screens and the Till tab open at whoever was served last.
  useEffect(() => goTo(place), [place]);
  return (
    <div className="page is-till">
      <Title as="h1" className="is-sr-only">
        Till, {tab.name}
      </Title>
      <Keys place={place} name={tab.name} draft={tab.draft} left={room.left} />
      <Ticket ticket={ticket} />
    </div>
  );
}
