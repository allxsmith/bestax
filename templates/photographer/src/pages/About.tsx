import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Content,
  DescriptionList,
  Icon,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { useTitle } from '../composites/useTitle';
import { Over } from '../composites/Words';
import { BAG, RECOGNITION } from '../content';
import { NightCamera } from '../scenes/night-camera';

const Facts = ({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: ReactNode;
}) => (
  <Column sizeDesktop="one-third">
    <Box fullHeight>
      <Title as="h2" textSize="5" fontFamily="secondary" textWeight="medium">
        <Icon name={icon} textColor="primary" colorShade="on-scheme" mr="1" />{' '}
        {title}
      </Title>
      {children}
    </Box>
  </Column>
);

const Rows = ({ rows }: { rows: { label: string; value: string }[] }) => (
  <DescriptionList hasDividers>
    {rows.map(({ label, value }) => (
      <DescriptionList.Item key={value} label={label} value={value} />
    ))}
  </DescriptionList>
);

export function About() {
  useTitle('About');
  return (
    <>
      <Section>
        <Container>
          <Columns isDesktop isVCentered gap="6">
            <Column>
              <Block radius="large" overflow="hidden" mb="0">
                <NightCamera />
              </Block>
            </Column>
            <Column>
              <Over>About</Over>
              <Title
                as="h1"
                textSize="1"
                textSizeMobile="2"
                fontFamily="secondary"
                textWeight="medium"
              >
                Hello, I’m Ines.
              </Title>
              <Content size="medium">
                <p>
                  I grew up on the coast at Skerry Point, where the nights are
                  long and the sky is very big. I started photographing it with
                  a borrowed camera at fourteen and never stopped.
                </p>
                <p>
                  Since 2020 I’ve done it full time: prints, a few commissions a
                  year, and workshops for people who want to learn to see in the
                  dark.
                </p>
              </Content>
              <Buttons>
                <Button
                  as={RouterLink}
                  to="/contact?topic=commission"
                  color="primary"
                >
                  <Icon name="envelope" />
                  <span>Work with me</span>
                </Button>
                <Button as={RouterLink} to="/workshops">
                  <Icon name="moon" />
                  <span>Join a workshop</span>
                </Button>
              </Buttons>
            </Column>
          </Columns>
        </Container>
      </Section>
      <Band tone="muted">
        <Columns isDesktop>
          <Facts icon="award" title="Recognition">
            <Rows rows={RECOGNITION} />
          </Facts>
          <Facts icon="camera" title="In my bag">
            <Rows rows={BAG} />
          </Facts>
          <Facts icon="briefcase" title="Commissions">
            <Paragraph mb="4">
              I take on a few a year: hotels and lodges, tourism boards, and
              book covers. Licensing for the existing work is open too.
            </Paragraph>
            <Button
              as={RouterLink}
              to="/contact?topic=commission"
              color="primary"
              isLight
            >
              <span>Ask about a commission</span>
              <Icon name="arrow-right" />
            </Button>
          </Facts>
        </Columns>
      </Band>
    </>
  );
}
