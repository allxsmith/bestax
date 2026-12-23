import { useState } from 'react';
import {
  Block,
  Box,
  Button,
  Cell,
  Column,
  Columns,
  Flex,
  Grid,
  Icon,
  IconButton,
  IconText,
  Paragraph,
  SegmentedControl,
  Span,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { saveMenu } from '../composites/files';
import { Note } from '../composites/Note';
import { PageHead } from '../composites/PageHead';
import { sayDay, TODAY, WEEKS, type LunchDay } from '../content';

function Day({ day, breakfast }: { day: LunchDay; breakfast: boolean }) {
  const isToday = day.date === TODAY;
  return (
    <Box
      fullHeight
      display="flex"
      flexDirection="column"
      mb="0"
      p="4"
      className={isToday ? 'lunch-today' : undefined}
      aria-current={isToday ? 'date' : undefined}
    >
      <Flex justifyContent="space-between" alignItems="center" mb="3">
        <Title as="h3" textSize="6" mb="0">
          {sayDay(day.date, { weekday: 'long' })}
        </Title>
        {isToday ? (
          <Tag color="primary">Today</Tag>
        ) : (
          <Span textSize="7" textColor="grey">
            {sayDay(day.date)}
          </Span>
        )}
      </Flex>
      <Title as="p" textSize="5" mb="2">
        {breakfast ? day.breakfast : day.main}
      </Title>
      {!breakfast && (
        <>
          {day.veg && (
            <IconText
              iconProps={{ name: 'leaf' }}
              textSize="7"
              textColor="success"
              colorShade="on-scheme"
              mb="2"
            >
              Or {day.veg.toLowerCase()}
            </IconText>
          )}
          <Flex flexDirection="column" gap="1" textSize="7" mb="3">
            <Flex gap="1">
              <Icon name="bowl-food" textColor="grey" />
              <span>{day.sides}</span>
            </Flex>
            <Flex gap="1">
              <Icon name="apple-whole" textColor="grey" />
              <span>{day.fruit}</span>
            </Flex>
          </Flex>
          <Tags mt="auto">
            {day.tags?.map(tag => (
              <Tag
                key={tag}
                backgroundColor={tag === 'Vegetarian' ? 'success' : 'info'}
                backgroundColorShade="soft"
              >
                <Span
                  textColor={tag === 'Vegetarian' ? 'success' : 'info'}
                  colorShade="bold"
                >
                  {tag}
                </Span>
              </Tag>
            ))}
            {day.note && (
              <Tag backgroundColor="warning" backgroundColorShade="soft">
                <Icon
                  name="clock"
                  size="small"
                  textColor="warning"
                  colorShade="bold"
                />
                <Span textColor="warning" colorShade="bold">
                  {day.note}
                </Span>
              </Tag>
            )}
          </Tags>
        </>
      )}
    </Box>
  );
}

export function Lunch() {
  const [at, setAt] = useState(
    WEEKS.findIndex(week => week.some(day => day.date === TODAY))
  );
  const [meal, setMeal] = useState('lunch');
  const week = WEEKS[at];
  return (
    <>
      <PageHead
        title="Lunch menu"
        icon="utensils"
        text="Breakfast and lunch for the week, cooked in our own kitchen. Milk, fruit and the salad bar come with every lunch."
        under={{ label: 'Families', to: '/families' }}
        actions={
          <Button onClick={saveMenu}>
            <Icon name="file-arrow-down" />
            <span>Save the menu</span>
          </Button>
        }
      />
      <Band aria-label="The week’s menu">
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="2"
          mb="5"
        >
          <SegmentedControl
            aria-label="Meal"
            color="primary"
            value={meal}
            onChange={setMeal}
          >
            <SegmentedControl.Segment value="lunch">
              <Icon name="utensils" />
              <span>Lunch</span>
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="breakfast">
              <Icon name="mug-hot" />
              <span>Breakfast</span>
            </SegmentedControl.Segment>
          </SegmentedControl>
          {/* A spent arrow stays enabled to the browser, so it keeps focus. */}
          <Flex alignItems="center" gap="2" className="week-arrows">
            <IconButton
              aria-label="The week before"
              icon={<Icon name="chevron-left" />}
              aria-disabled={at === 0}
              onClick={() => setAt(Math.max(at - 1, 0))}
            />
            <Title as="h2" textSize="5" mb="0">
              Week of {sayDay(week[0].date)}
            </Title>
            <IconButton
              aria-label="The week after"
              icon={<Icon name="chevron-right" />}
              aria-disabled={at === WEEKS.length - 1}
              onClick={() => setAt(Math.min(at + 1, WEEKS.length - 1))}
            />
          </Flex>
        </Flex>
        <Paragraph role="status" visibility="sr-only">
          {`${meal === 'lunch' ? 'Lunch' : 'Breakfast'}, week of ${sayDay(week[0].date)}`}
        </Paragraph>
        <Grid isFixed fixedCols={1} fixedColsTablet={2} fixedColsDesktop={5}>
          {week.map(day => (
            <Cell key={day.date}>
              <Day day={day} breakfast={meal === 'breakfast'} />
            </Cell>
          ))}
        </Grid>
        <Block mt="6">
          <Columns>
            <Column>
              <Note icon="circle-info" title="Food allergies" tone="info">
                Tell the office and Mr. Samuel Tran, our cafeteria manager, and
                he’ll plan your child’s tray with you.
              </Note>
            </Column>
            <Column>
              <Note icon="carrot" title="Every day" tone="success">
                The salad bar, a fruit, milk or water, and a sunflower butter
                sandwich for anyone who’d rather.
              </Note>
            </Column>
          </Columns>
        </Block>
        <Paragraph textSize="7" textColor="grey">
          There’s no menu for Dec 21 to Jan 1, when school is closed.
        </Paragraph>
      </Band>
    </>
  );
}
