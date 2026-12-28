import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import {
  Block,
  Button,
  Column,
  Columns,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { BookingStep } from '../composites/BookingStep';
import { FirstOpen, Heading, bookPath } from '../composites/Parts';
import { lasts } from '../data/dates';
import { SALON, SERVICES, doers, serviceOf, type Service } from '../data/salon';

const names = (service: Service) =>
  new Intl.ListFormat('en-US', { type: 'disjunction' }).format(
    doers(service).map(person => person.first)
  );

const GROUPS = [
  { kind: 'hair', title: 'Hair', icon: 'scissors' },
  { kind: 'spa', title: 'Spa', icon: 'spa' },
] as const;

/** The first step: what the visit is for. */
export function BookService() {
  const [params] = useSearchParams();
  const [picked, setPicked] = useState(
    () => serviceOf(params.get('service')) ?? SERVICES[0]
  );
  const [shown, setShown] = useState('all');
  const groups = GROUPS.filter(
    group => shown === 'all' || group.kind === shown
  );
  return (
    <BookingStep
      step={0}
      title="What are you in for?"
      lead="Pick one to see who does it and when they're free."
      rows={[
        ['Service', picked.name],
        ['Takes', lasts(picked.slots)],
        ['Price', `$${picked.price}`],
      ]}
      action={full => (
        <Button
          isFullwidth={full}

          as={RouterLink}
          to={bookPath(picked)}
          color="primary"
          flexShrink="0"
        >
          See open times
        </Button>
      )}
      note={`Not sure? Call ${SALON.phone} and we'll help you choose.`}
      bar={
        <>
          <Strong display="block">{picked.name}</Strong>
          <Span textSize="7">
            {lasts(picked.slots)}, {`$${picked.price}`}
          </Span>
        </>
      }
    >
      <SegmentedControl
        aria-label="Show"
        color="primary"
        value={shown}
        onChange={value => {
          setShown(value);
          // A service that's no longer on the page can't stay picked.
          if (value !== 'all' && picked.kind !== value)
            setPicked(SERVICES.find(service => service.kind === value)!);
        }}
        mb="5"
      >
        <SegmentedControl.Segment value="all">All</SegmentedControl.Segment>
        <SegmentedControl.Segment value="hair">Hair</SegmentedControl.Segment>
        <SegmentedControl.Segment value="spa">Spa</SegmentedControl.Segment>
      </SegmentedControl>
      <Radios
        name="service"
        aria-label="Service"
        value={picked.id}
        onChange={value => setPicked(serviceOf(value) ?? SERVICES[0])}
      >
        {groups.map(group => (
          <Block key={group.kind} mb="5">
            <Heading small icon={group.icon}>
              {group.title}
            </Heading>
            <Columns isMultiline>
              {SERVICES.filter(service => service.kind === group.kind).map(
                service => (
                  <Column key={service.id} sizeTablet="half">
                    <RadioCard
                      value={service.id}
                      color="primary"
                      height="100"
                      mb="0"
                      title={`${service.name}, $${service.price}`}
                      description={
                        <>
                          {service.text} {lasts(service.slots)} with{' '}
                          {names(service)}.
                          <Span
                            display="block"
                            mt="2"
                            textColor="success"
                            colorShade="on-scheme"
                            textWeight="medium"
                          >
                            <FirstOpen service={service} />
                          </Span>
                        </>
                      }
                    />
                  </Column>
                )
              )}
            </Columns>
          </Block>
        ))}
      </Radios>
      <Paragraph textSize="7" textColor="grey">
        A full color that needs a lot of lightening may take two visits. Bastian
        will tell you at the first one.
      </Paragraph>
    </BookingStep>
  );
}
