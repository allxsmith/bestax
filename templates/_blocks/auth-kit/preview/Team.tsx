import { Container, Content, Section, Title } from '@allxsmith/bestax-bulma';

// Open to owners and admins only (requireRole in router.tsx), so a member
// sees the 403 page here.
export function Team() {
  return (
    <Section>
      <Container>
        <Title as="h1">Team</Title>
        <Content>
          <p>
            Owners and admins invite people and set their roles here. A member
            who opens this page gets the 403 page instead.
          </p>
        </Content>
      </Container>
    </Section>
  );
}
