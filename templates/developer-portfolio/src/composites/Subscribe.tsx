import { Box, Icon, Title } from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';
import { NewsletterForm } from '../blocks/newsletter';

/**
 * New posts by email. Nothing is sent: give the form an `onJoin` that hands
 * the address to your own mailing list.
 */
export function Subscribe() {
  return (
    <Box>
      <IconTile name="envelope-open-text" />
      <Title as="h2" textSize="5" mt="4" mb="2">
        New posts by email
      </Title>
      <NewsletterForm
        text="One email a month, when there’s a post. Nothing else, ever."
        button={
          <>
            <Icon name="paper-plane" />
            <span>Subscribe</span>
          </>
        }
        thanks={email => `You’re on the list. The next post goes to ${email}.`}
      />
    </Box>
  );
}
