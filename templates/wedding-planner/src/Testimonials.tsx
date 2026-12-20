import {
  Avatar,
  Box,
  Column,
  Columns,
  Container,
  Content,
  Media,
  Section,
} from '@allxsmith/bestax-bulma';

/**
 * The original's two quotes. Each client shows as the initials of their name
 * in an `Avatar`, in place of a drawn face; the colors tell the two apart.
 */
const testimonials = [
  {
    id: 'first',
    color: 'link',
    text: 'Pellentesque nec nam aliquam sem et tortor.Tristique et egestas quis ipsum suspendisse.',
  },
  {
    id: 'second',
    color: 'info',
    text: 'Libero id faucibus nisl tincidunt eget. Adipiscing elit pellentesque habitant morbi tristique senectus et netus et.',
  },
] as const;

/** Two client quotes, side by side. */
function Testimonials() {
  return (
    <Section id="users-feed">
      <Container>
        <Columns>
          {testimonials.map(testimonial => (
            <Column key={testimonial.id}>
              <Box>
                <Media>
                  {/* At the original's avatars' own size, 64 pixels, and
                      decorative, as they were: the name beside it says who. */}
                  <Media.Left as="div">
                    <Avatar
                      name="Some Name"
                      alt=""
                      size="64x64"
                      color={testimonial.color}
                    />
                  </Media.Left>
                  <Media.Content>
                    <Content>
                      <p>
                        <strong>Some Name</strong> <small>@somename</small>
                        <br />
                        {testimonial.text}
                      </p>
                    </Content>
                  </Media.Content>
                </Media>
              </Box>
            </Column>
          ))}
        </Columns>
      </Container>
    </Section>
  );
}

export default Testimonials;
