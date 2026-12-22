import { Link } from 'react-router';
import {
  Avatar,
  Avatars,
  Button,
  Cell,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { Band } from '../blocks/marketing-kit';
import { PageIntro } from '../composites/PageIntro';
import { TypeCard } from '../composites/TypeCard';
import { COACHES, FORMATS, TYPES, TYPE_KEYS } from '../content';

/** Each kind of class: what it's like, who it suits, its formats and coaches. */
export function Classes() {
  return (
    <>
      <PageIntro
        icon="layer-group"
        crumb="Classes"
        title="Classes"
        text="Six kinds of class, fourteen formats, and a coach in every one. Here is what each is like, and who it suits."
      />
      <Band tone="muted">
        <Grid isFixed fixedCols={1} fixedColsDesktop={2} gap={5}>
          {TYPE_KEYS.map(type => {
            const formats = Object.entries(FORMATS).filter(
              ([, format]) => format.type === type
            );
            const coaches = COACHES.filter(coach =>
              coach.teaches.some(name => FORMATS[name].type === type)
            );
            return (
              <Cell key={type}>
                <TypeCard type={type} headingLevel="h2">
                  <Paragraph mb="4">
                    <Strong>Good for:</Strong>{' '}
                    {TYPES[type].good.toLowerCase().replace('5k', '5K')}
                  </Paragraph>
                  {formats.map(([name, format]) => (
                    <Flex
                      key={name}
                      className="yard-ruled"
                      justifyContent="space-between"
                      gap="2"
                      py="3"
                    >
                      <div>
                        <Strong display="block">{name}</Strong>
                        <Span textSize="7">{format.blurb}</Span>
                      </div>
                      <Span textAlign="right" flexShrink="0" textSize="7">
                        <Strong display="block">{format.minutes} min</Strong>
                        {format.level}
                      </Span>
                    </Flex>
                  ))}
                  <Flex
                    justifyContent="space-between"
                    alignItems="center"
                    flexWrap="wrap"
                    gap="1.5"
                    mt="auto"
                    pt="4"
                  >
                    <Flex alignItems="center" gap="1.5">
                      <Avatars size={32}>
                        {coaches.map(coach => (
                          <Avatar
                            key={coach.id}
                            name={coach.name}
                            color={TYPES[coach.type].color}
                          />
                        ))}
                      </Avatars>
                      <Span textSize="7">
                        {coaches.map(coach => coach.short).join(', ')}
                      </Span>
                    </Flex>
                    <Button
                      as={Link}
                      to={`/timetable?type=${type}`}
                      size="small"
                      color="primary"
                      isOutlined
                      aria-label={`See times for ${TYPES[type].name}`}
                    >
                      <span>See times</span>
                      <Icon name="arrow-right" />
                    </Button>
                  </Flex>
                </TypeCard>
              </Cell>
            );
          })}
        </Grid>
      </Band>
      <Band>
        <CallToAction
          icon="seedling"
          title="Not sure where to start?"
          text="Barbell Basics and Boxing Basics are built for day one, and your first class is free."
          actions={
            <Button
              as={Link}
              to="/timetable?first=1"
              color="white"
              size="medium"
            >
              <Icon name="ticket" />
              <span>Book a free class</span>
            </Button>
          }
        />
      </Band>
    </>
  );
}
