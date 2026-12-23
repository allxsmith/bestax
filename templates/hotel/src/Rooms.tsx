import { useState } from 'react';
import {
  Button,
  Column,
  Columns,
  Container,
  Content,
  Hero,
  Image,
  Title,
} from '@allxsmith/bestax-bulma';
import RoomDetailsModal from './RoomDetailsModal.tsx';
import { HomeRoom } from './scenes/home-room';
import type { SceneProps } from './scenes/scene-kit';

/**
 * The rooms, each with its picture: the scene library's bedroom, sunlit for
 * the gold rooms and at dusk for the diamond ones. An even seed draws a
 * single bed and an odd one a double. README.md says more.
 */
const rooms: {
  name: string;
  intro: string;
  palette: SceneProps['palette'];
  seed: number;
  guests: number;
  price: number;
}[] = [
  {
    name: 'Executive Gold Single',
    intro: 'The Executive Gold Single Rooms',
    palette: 'sunlit',
    seed: 2,
    guests: 2,
    price: 119,
  },
  {
    name: 'Executive Gold Double',
    intro: 'The Executive Gold Double Rooms',
    palette: 'sunlit',
    seed: 1,
    guests: 3,
    price: 239,
  },
  {
    name: 'Premier Diamond Single',
    intro: 'The Premier Diamond Single rooms',
    palette: 'dusk',
    seed: 4,
    guests: 2,
    price: 399,
  },
  {
    name: 'Premier Diamond Double',
    intro: 'The Premier Diamond Double rooms',
    palette: 'dusk',
    seed: 3,
    guests: 3,
    price: 499,
  },
];

/**
 * The rooms, side by side from the tablet breakpoint up. Each room's button
 * opens the hotel's details in a modal, which the original's buttons were
 * meant to open but never did.
 */
function Rooms() {
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <>
      <Hero id="rooms">
        <Hero.Body>
          <Container>
            <Columns className="rooms">
              {rooms.map(room => (
                <Column key={room.name}>
                  <Image as="figure" size="3by2">
                    <HomeRoom
                      kind="bedroom"
                      palette={room.palette}
                      seed={room.seed}
                      className="has-ratio"
                      fit="cover"
                      label={room.name}
                    />
                  </Image>
                  <Content>
                    {/* The original's empty div, which spaces the title as a heading that is not the first child. */}
                    <div />
                    <Title textSize="6">{room.name}</Title>
                    <p>
                      {room.intro} can hold <b>{room.guests} guests</b> (with
                      extra bed €50).
                    </p>
                    <Button
                      color="primary"
                      className="room-details"
                      aria-haspopup="dialog"
                      onClick={() => setDetailsOpen(true)}
                    >
                      View Details €{room.price}/day
                    </Button>
                  </Content>
                </Column>
              ))}
            </Columns>
          </Container>
        </Hero.Body>
      </Hero>
      <RoomDetailsModal
        active={detailsOpen}
        onClose={() => setDetailsOpen(false)}
      />
    </>
  );
}

export default Rooms;
