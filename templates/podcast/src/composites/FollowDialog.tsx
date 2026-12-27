import {
  Control,
  CopyButton,
  Divider,
  Field,
  Input,
  Modal,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { NewsletterForm } from '../blocks/newsletter';
import { SHOW } from '../content';

/**
 * Two ways to follow the show: copy its feed into a podcast app, or leave
 * an email. Nothing leaves the page: give the form an `onJoin` that hands the
 * address to your mailing list.
 */
export function FollowDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      active
      type="card"
      onClose={onClose}
      modalCardTitle={`Follow ${SHOW.name}`}
    >
      <Paragraph mb="1">
        <Strong>In your podcast app</Strong>
      </Paragraph>
      <Paragraph textSize="7" mb="4">
        Paste this feed into any podcast app, and new episodes arrive on their
        own.
      </Paragraph>
      <Field hasAddons>
        <Control isExpanded hasIconsLeft iconLeftName="square-rss">
          <Input readOnly aria-label="The show’s feed" value={SHOW.feed} />
        </Control>
        <Control>
          <CopyButton value={SHOW.feed} color="primary" />
        </Control>
      </Field>
      <Divider />
      <Paragraph mb="1">
        <Strong>By email</Strong>
      </Paragraph>
      <Paragraph textSize="7">
        One email when an episode comes out, and nothing else.
      </Paragraph>
      <NewsletterForm
        layout="row"
        button="Sign up"
        problem="Enter an email address, like you@example.com."
        thanks={email =>
          `You’re signed up. The next episode comes to ${email}.`
        }
      />
    </Modal>
  );
}
