import { Link } from 'react-router';
import { Button, Container, Icon, Section } from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { STUDIO } from '../content';

/** The band every page ends on: start a project, or write to the studio. */
export function ProjectCta() {
  return (
    <Section aria-labelledby="project-cta">
      <Container>
        <CallToAction
          titleId="project-cta"
          title="Have a project in mind?"
          text="Tell us about it. We read every brief and reply within two working days."
          actions={
            <>
              <Button as={Link} to="/contact" color="white" isRounded>
                <span>Start a project</span>
                <Icon name="arrow-right" />
              </Button>
              <Button
                as="a"
                href={`mailto:${STUDIO.email}`}
                color="white"
                isOutlined
                isRounded
              >
                <Icon name="envelope" />
                <span>Email us</span>
              </Button>
            </>
          }
        />
      </Container>
    </Section>
  );
}
