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
 * The original's two quotes, with its placeholder names. Each client shows as
 * the initials of their name in an `Avatar`, in place of a drawn face, so a
 * name changed here changes both; the colors tell the two apart.
 */
const testimonials = [
  {
    id: 'first',
    name: 'Some Name',
    handle: '@somename',
    color: 'link',
    text: 'Pellentesque nec nam aliquam sem et tortor.Tristique et egestas quis ipsum suspendisse.',
  },
  {
    id: 'second',
    name: 'Some Name',
    handle: '@somename',
    color: 'info',
    text: 'Libero id faucibus nisl tincidunt eget. Adipiscing elit pellentesque habitant morbi tristique senectus et netus et.',
  },
] as const;

/** Two client quotes, side by side. */
function Testimonials() {
  return (
    <Section id="users-feed" className="wedding-quotes">
      <Container>
        <Columns>
          {testimonials.map(testimonial => (
            <Column key={testimonial.id}>
              <Box>
                <Media>
                  {/* At the size the port's avatars drew at, 64 points, and
                      decorative, as they were: the name beside it says who. */}
                  <Media.Left as="div">
                    <Avatar
                      name={testimonial.name}
                      alt=""
                      size={85}
                      color={testimonial.color}
                    />
                  </Media.Left>
                  <Media.Content>
                    <Content>
                      <p>
                        <strong>{testimonial.name}</strong>{' '}
                        <small>{testimonial.handle}</small>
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
