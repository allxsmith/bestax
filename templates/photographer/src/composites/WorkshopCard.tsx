import { Link as RouterLink } from 'react-router';
import {
  Button,
  Card,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Icon,
  Progress,
  Span,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Workshop } from '../content';
import { askAbout } from './askAbout';
import { PhotoBox } from './PhotoArt';

/** A workshop: where and when, how many places are left, and a way to book one. */
export function WorkshopCard({
  workshop,
  headingLevel = 'h3',
}: {
  workshop: Workshop;
  headingLevel?: 'h2' | 'h3';
}) {
  const { name, when, where, level, price, booked, of, photo } = workshop;
  const isFull = booked >= of;
  const action = isFull ? 'Join the waiting list' : 'Book a place';
  return (
    <Card overflow="hidden" mb="5">
      <Columns gap="0" mb="0">
        <Column sizeTablet="5">
          <PhotoBox
            drawing={photo}
            label={photo.title}
            shape="filling"
            isSharp
          />
        </Column>
        <Column p="5">
          <Tags>
            <Tag color="primary">
              <Icon name="calendar" size="small" />
              <span>{when}</span>
            </Tag>
            <Tag>{level}</Tag>
            {isFull && <Tag color="warning">Waiting list</Tag>}
          </Tags>
          <Title
            as={headingLevel}
            textSize="4"
            fontFamily="secondary"
            textWeight="medium"
          >
            {name}
          </Title>
          <DescriptionList hasDividers>
            <DescriptionList.Item label="Where" value={where} />
            <DescriptionList.Item label="Group" value={`Up to ${of} people`} />
            <DescriptionList.Item
              label="Includes"
              value="Two nights’ lodging, meals and a print"
            />
          </DescriptionList>
          <Span display="block" textSize="7" mt="4" mb="1">
            {booked} of {of} places booked
          </Span>
          <Progress
            color={isFull ? 'warning' : 'primary'}
            size="small"
            value={booked}
            max={of}
            mb="4"
            aria-label={`${booked} of ${of} places booked`}
          />
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap="3"
          >
            <Span textSize="4" textWeight="semibold">
              ${price}
            </Span>
            <Button
              as={RouterLink}
              to={askAbout(
                'workshop',
                isFull ? `the waiting list for ${name}` : `a place on ${name}`
              )}
              color={isFull ? undefined : 'primary'}
              aria-label={`${action}: ${name}`}
            >
              <Icon name={isFull ? 'bell' : 'ticket'} />
              <span>{action}</span>
            </Button>
          </Flex>
        </Column>
      </Columns>
    </Card>
  );
}
