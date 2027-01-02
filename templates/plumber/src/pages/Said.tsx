import { Box, Container, Paragraph } from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead.tsx';
import { Reviews } from '../composites/Reviews.tsx';
import { REVIEWS } from '../site.ts';

export const Said = () => (
  <Container className="plain">
    <PageHead title="What we said, and what they paid">
      Every review shows both. Usually they’re the same. When they aren’t, it
      says why.
    </PageHead>
    <div className="reading">
      <Box>
        <Reviews reviews={REVIEWS} />
      </Box>
      <Paragraph>
        We ask everybody, a week after the visit, and we put up what they write.
        We don’t pay for reviews.
      </Paragraph>
    </div>
  </Container>
);
