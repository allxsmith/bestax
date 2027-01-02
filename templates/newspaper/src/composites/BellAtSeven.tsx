import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import { NewsletterForm } from '../blocks/newsletter';

/** The morning letter's sign-up, on the paper's brass in either scheme. */
export function BellAtSeven() {
  return (
    <div data-theme="light" className="brass-box">
      <section aria-labelledby="bell-at-seven">
        <Title as="h2" className="hd is-44" id="bell-at-seven" mb="0">
          The Bell at Seven
        </Title>
        <Paragraph className="read is-18">
          The town in five minutes, in your inbox each morning at seven. Free.
        </Paragraph>
      </section>
      <div>
        <NewsletterForm
          layout="row"
          button="Sign up"
          label="Email for The Bell at Seven"
          thanks={email => (
            <>
              You’re in. The first one goes to <strong>{email}</strong> at seven
              tomorrow. It’s a demo, so it won’t really.
            </>
          )}
        />
      </div>
    </div>
  );
}
