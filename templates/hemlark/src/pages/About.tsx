import { Suspense, lazy } from 'react';
import {
  Block,
  Box,
  Column,
  Columns,
  Container,
  Emphasis,
  Flex,
  Paragraph,
  Section,
  Skeleton,
  Strong,
} from '@allxsmith/bestax-bulma';
import { formatMoney } from '../blocks/store-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { PiecePicture } from '../composites/Pictures';
import { SectionTitle } from '../composites/SectionTitle';
import { findPiece } from '../data/products';

// Charts are a download of their own, so they come once the page is up.
const CostChart = lazy(() => import('../composites/CostChart'));

const RAIL = [
  { id: 'longmere-wool-coat', color: 'Rust' },
  { id: 'fieldwork-overshirt', color: 'Clay' },
  { id: 'brackenrib-crew-knit', color: 'Cream' },
];

/** Every cost behind the overshirt's price, in cents. They add up to it. */
const COSTS = [
  { name: 'Cloth and buttons', amount: 3400 },
  { name: 'Cutting and sewing', amount: 4100 },
  { name: 'Dye and wash', amount: 1200 },
  { name: 'Future repairs', amount: 900 },
  { name: 'The studio, and us', amount: 3200 },
];

/** Who makes the clothes, how it started, and where the money goes. */
export function About() {
  const shirt = findPiece('fieldwork-overshirt');
  return (
    <>
      <Section>
        <Container breakpoint="tablet" isMax textAlign="centered">
          <DisplayTitle as="h1" textSize="1" mb="4">
            Fewer clothes, <Emphasis>better kept.</Emphasis>
          </DisplayTitle>
          <Paragraph textSize="5" mb="6">
            Hemlark is nineteen people, one studio and a very patient sewing
            machine called Agnes.
          </Paragraph>
        </Container>
        <Container breakpoint="desktop" isMax>
          <Columns isMobile gap="4">
            {RAIL.map(({ id, color }) => {
              const piece = findPiece(id);
              return (
                piece && (
                  <Column key={id}>
                    <Block mb="0" className="framed">
                      <PiecePicture piece={piece} color={color} />
                    </Block>
                  </Column>
                )
              );
            })}
          </Columns>
        </Container>
      </Section>
      <Section>
        <Container>
          <Columns gap="6">
            <Column size="5">
              <DisplayTitle as="h2" textSize="2" mb="0">
                We started by fixing other people’s clothes
              </DisplayTitle>
            </Column>
            <Column>
              <Paragraph textSize="5" mb="4">
                In 2014 we ran a mending table at a Saturday market. The same
                faults came round every week: thin cloth, short seams, buttons
                on two threads.
              </Paragraph>
              <Paragraph textSize="5">
                So we cut a shirt without them. Twelve pieces later the mending
                table is still here, only now most of what lands on it is ours.
              </Paragraph>
            </Column>
          </Columns>
        </Container>
      </Section>
      {shirt && (
        <Section>
          <Container>
            <SectionTitle>
              Where your {formatMoney(shirt.price)} goes
            </SectionTitle>
            <Box>
              <Columns isVCentered gap="6">
                <Column size="5">
                  <Flex alignItems="center" gap="5">
                    <Block mb="0" className="framed cost-picture">
                      <PiecePicture piece={shirt} />
                    </Block>
                    <Block mb="0">
                      <Strong textSize="5" display="block">
                        {shirt.name}
                      </Strong>
                      <Paragraph>
                        Every cost behind its price, to the dollar.
                      </Paragraph>
                    </Block>
                  </Flex>
                </Column>
                <Column>
                  <Suspense fallback={<Skeleton lines={5} />}>
                    <CostChart
                      label={`Where the price of the ${shirt.name} goes`}
                      costs={COSTS}
                    />
                  </Suspense>
                </Column>
              </Columns>
            </Box>
          </Container>
        </Section>
      )}
    </>
  );
}
