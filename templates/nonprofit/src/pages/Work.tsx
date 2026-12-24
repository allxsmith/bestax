import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Card,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { PageIntro } from '../composites/PageIntro';
import { softly, ToneTile } from '../composites/Tones';
import { PROGRAMS, PROGRAM_KEYS } from '../content';
import type { ProgramKey } from '../types';

/** One program: what it is and how it works, beside its figures and a neighbor's words. */
function ProgramCard({ id, flipped }: { id: ProgramKey; flipped: boolean }) {
  const { icon, tone, name, line, stats, how, action, quote } = PROGRAMS[id];
  return (
    <Card id={id} mb="5">
      <Card.Content>
        <Columns
          isDesktop
          gap="5"
          className={flipped ? 'grove-flipped' : undefined}
        >
          <Column sizeDesktop="7">
            <Flex alignItems="center" gap="1.5" mb="3">
              <ToneTile name={icon} tone={tone} />
              <Title as="h2" textSize="3" textWeight="bold" mb="0">
                {name}
              </Title>
            </Flex>
            <Paragraph textSize="5" mb="4">
              {line}
            </Paragraph>
            <Title as="h3" textSize="6" textWeight="semibold" mb="2">
              How it works
            </Title>
            <ol role="list" className="grove-steps">
              {how.map((step, index) => (
                <li key={step}>
                  <Flex gap="1" alignItems="flex-start" mb="2">
                    <Span
                      radius="rounded"
                      textSize="7"
                      textWeight="bold"
                      px="2"
                      py="1"
                      {...softly(tone)}
                      aria-hidden="true"
                    >
                      {index + 1}
                    </Span>
                    <span>{step}</span>
                  </Flex>
                </li>
              ))}
            </ol>
            <Button as={Link} to={action.to} color="primary" mt="4">
              <span>{action.label}</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
          <Column>
            <Box
              shadow="shadowless"
              fullHeight
              mb="0"
              p="5"
              display="flex"
              flexDirection="column"
              {...softly(tone)}
            >
              <Flex
                flexDirection="column"
                justifyContent="space-around"
                flexGrow="1"
                gap="2"
                mb="4"
              >
                {stats.map(({ value, label }) => (
                  <Flex
                    key={label}
                    justifyContent="space-between"
                    alignItems="baseline"
                    gap="2"
                  >
                    <Title
                      as="p"
                      textSize="4"
                      textWeight="bold"
                      textColor="inherit"
                      flexShrink="0"
                      mb="0"
                    >
                      {value}
                    </Title>
                    <Paragraph textAlign="right">{label}</Paragraph>
                  </Flex>
                ))}
              </Flex>
              <Block className="grove-ruled-tint" pt="4" mb="0">
                <figure>
                  <Icon name="quote-left" />
                  <Block textWeight="semibold" my="2">
                    <blockquote>{quote.words}</blockquote>{' '}
                  </Block>
                  <figcaption>
                    <Span textSize="7">{quote.who}</Span>
                  </figcaption>
                </figure>
              </Block>
            </Box>
          </Column>
        </Columns>
      </Card.Content>
    </Card>
  );
}

export function Work() {
  return (
    <>
      <PageIntro
        icon="seedling"
        crumb="Our work"
        title="Our work"
        text="Four programs, one valley. Each is run by neighbors, with a small staff to keep the trees ordered and the tools sharp."
      />
      <Band>
        {PROGRAM_KEYS.map((key, index) => (
          <ProgramCard key={key} id={key} flipped={index % 2 === 1} />
        ))}
      </Band>
    </>
  );
}
