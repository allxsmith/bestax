import { useState } from 'react';
import { Box, Title } from '@allxsmith/bestax-bulma';
import { NewsletterForm } from '../blocks/newsletter';

/**
 * The band's letter. Nothing is sent: hand the address to your own mailing
 * list where `setJoined` is called.
 */
export function JoinBox() {
  const [joined, setJoined] = useState(false);
  return (
    <Box>
      <Title as="h2" textSize="5" mb="2">
        {joined ? 'You’re on the list' : 'Hear the next song first'}
      </Title>
      <NewsletterForm
        onJoin={() => setJoined(true)}
        text="A letter about once a month, with new songs a week early."
        button="Join the list"
        thanks={() =>
          'The next song lands in your inbox a week before anywhere else. We write about once a month.'
        }
      />
    </Box>
  );
}
