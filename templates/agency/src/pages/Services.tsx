import { Link as RouterLink } from 'react-router';
import {
  Box,
  Cell,
  Column,
  Columns,
  Container,
  Divider,
  Flex,
  Grid,
  IconText,
  Link,
  Paragraph,
  Section,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { AskUs, Faq } from '../blocks/faq';
import { IconTile } from '../blocks/marketing-kit';
import { Engagements } from '../composites/Engagements';
import { ProjectCta } from '../composites/ProjectCta';
import { Eyebrow, Lead, PageTitle, SectionTitle } from '../composites/Type';
import { FAQ, SERVICES, STUDIO } from '../content';

export function Services() {
  return (
    <>
      <Section>
        <Container>
          <Eyebrow>Services</Eyebrow>
          <PageTitle>Design that does its job, start to finish</PageTitle>
          <Lead mt="4">
            Four kinds of work, one team. Most projects mix two or three of
            them, and we shape each one around what you need to ship.
          </Lead>
        </Container>
      </Section>
      <Section pt="0">
        <Container>
          <Grid isFixed fixedCols={1} fixedColsDesktop={2} gap={3}>
            {SERVICES.map(service => (
              <Cell key={service.n}>
                <Box fullHeight mb="0" p="5">
                  <Flex justifyContent="space-between" alignItems="center">
                    <IconTile name={service.icon} />
                    <Title
                      as="p"
                      textSize="5"
                      textColor="grey"
                      mb="0"
                      aria-hidden="true"
                    >
                      {service.n}
                    </Title>
                  </Flex>
                  <Title as="h2" textSize="3" mt="5" mb="2">
                    {service.title}
                  </Title>
                  <Paragraph>{service.text}</Paragraph>
                  <Grid
                    role="list"
                    aria-label={`${service.title}: what you get`}
                    isFixed
                    fixedCols={1}
                    fixedColsTablet={2}
                    gap={1}
                    mt="4"
                  >
                    {service.deliverables.map(item => (
                      <Cell key={item} role="listitem">
                        <IconText
                          iconProps={{
                            name: 'check',
                            textColor: 'primary',
                            colorShade: 'on-scheme',
                          }}
                        >
                          {item}
                        </IconText>
                      </Cell>
                    ))}
                  </Grid>
                  <Divider mt="5" mb="4" />
                  <Flex
                    justifyContent="space-between"
                    alignItems="center"
                    flexWrap="wrap"
                    gap="2"
                    textSize="7"
                  >
                    <IconText iconProps={{ name: 'clock', textColor: 'grey' }}>
                      Usually {service.length}
                    </IconText>
                    <Link
                      as={RouterLink}
                      to="/work"
                      textWeight="semibold"
                      textColor="primary"
                      colorShade="on-scheme"
                    >
                      See examples
                      <Span visibility="sr-only"> of our work</Span>
                    </Link>
                  </Flex>
                </Box>
              </Cell>
            ))}
          </Grid>
        </Container>
      </Section>
      <Section bgColor="scheme-main-bis">
        <Container py="5">
          <Columns isCentered mb="5">
            <Column sizeDesktop="7" textAlign="centered">
              <Eyebrow>Ways to work with us</Eyebrow>
              <SectionTitle>Pick the shape that fits</SectionTitle>
              <Lead mt="3">
                Every engagement starts with a written estimate. No surprises on
                the invoice.
              </Lead>
            </Column>
          </Columns>
          <Engagements />
        </Container>
      </Section>
      <Section>
        <Container py="5">
          <Faq
            questions={FAQ}
            head={
              <>
                <Eyebrow>Questions</Eyebrow>
                <SectionTitle>Before you ask</SectionTitle>
              </>
            }
            aside={
              <Box shadow="shadowless" p="0" mt="5">
                <AskUs icon="envelope" title="Something we didn’t cover?">
                  <Paragraph>
                    Mira reads every message to{' '}
                    <Link
                      href={`mailto:${STUDIO.email}`}
                      textColor="inherit"
                      textTransform="underlined"
                    >
                      {STUDIO.email}
                    </Link>{' '}
                    herself.
                  </Paragraph>
                </AskUs>
              </Box>
            }
          />
        </Container>
      </Section>
      <ProjectCta />
    </>
  );
}
