import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Link,
  Paragraph,
  Section,
  SegmentedControl,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { Faq } from '../blocks/faq';
import { FeatureGrid } from '../blocks/feature-grid';
import { Band } from '../blocks/marketing-kit';
import { askAbout } from '../composites/askAbout';
import { Matted } from '../composites/Matted';
import { useTitle } from '../composites/useTitle';
import { Head, PageHead } from '../composites/Words';
import {
  PAPER,
  PRINTS,
  QUESTIONS,
  SIZES,
  yearOf,
  type Photo,
} from '../content';

/** A print on its mat: how many are left, its sizes and the price of each. */
function PrintCard({ photo, left }: { photo: Photo; left: number }) {
  const [size, setSize] = useState(SIZES[0].value);
  const { label, price } = SIZES.find(each => each.value === size) ?? SIZES[0];
  const isGone = left === 0;
  const action = isGone ? 'Tell me about a reprint' : 'Request this print';
  return (
    <article>
      <Matted photo={photo} />
      <Flex
        justifyContent="space-between"
        alignItems="flex-start"
        gap="3"
        mt="4"
      >
        <div>
          <Title
            as="h2"
            textSize="5"
            fontFamily="secondary"
            textWeight="medium"
            mb="1"
          >
            {photo.title}
          </Title>
          <Paragraph textSize="7">
            {photo.where}, {yearOf(photo)}
          </Paragraph>
        </div>
        <Tag color={isGone ? undefined : 'success'}>
          {isGone ? 'Sold out' : `${left} left`}
        </Tag>
      </Flex>
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="3"
        my="4"
      >
        <SegmentedControl
          aria-label={`Size of ${photo.title}, in inches`}
          size="small"
          color="primary"
          value={size}
          onChange={setSize}
        >
          {SIZES.map(each => (
            <SegmentedControl.Segment key={each.value} value={each.value}>
              {each.label}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
        <Span textSize="5" textWeight="semibold">
          ${price}
        </Span>
      </Flex>
      <Button
        as={RouterLink}
        to={askAbout(
          'print',
          `a ${isGone ? 'reprint' : 'print'} of ${photo.title}, ${label} inches`
        )}
        color={isGone ? undefined : 'primary'}
        isFullwidth
        aria-label={`${action}: ${photo.title}`}
      >
        <Icon name={isGone ? 'bell' : 'envelope'} />
        <span>{action}</span>
      </Button>
    </article>
  );
}

export function Prints() {
  useTitle('Prints');
  return (
    <>
      <PageHead
        over="Prints"
        title="Prints for your wall"
        text="Signed, numbered editions of 25, made by hand on archival cotton paper. Framed or unframed, sent anywhere in the US. Sizes are in inches."
      />
      <Section>
        <Container>
          <Columns isMultiline gap="6">
            {PRINTS.map(({ photo, left }) => (
              <Column
                key={photo.title}
                sizeTablet="half"
                sizeDesktop="one-third"
              >
                <PrintCard photo={photo} left={left} />
              </Column>
            ))}
          </Columns>
        </Container>
      </Section>
      <Band aria-labelledby="made">
        <Head id="made" over="By hand" title="How a print is made" />
        <FeatureGrid features={PAPER} />
      </Band>
      <Band tone="muted" aria-labelledby="questions">
        <Faq
          head={
            <Head id="questions" over="Questions" title="Before you order" />
          }
          aside={
            <Paragraph>
              Anything else,{' '}
              <Link
                as={RouterLink}
                to="/contact?topic=print"
                textTransform="underlined"
              >
                write to me
              </Link>{' '}
              and I’ll answer the same week.
            </Paragraph>
          }
          questions={QUESTIONS}
        />
      </Band>
    </>
  );
}
