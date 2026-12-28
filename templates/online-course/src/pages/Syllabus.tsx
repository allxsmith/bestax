import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Icon,
  Paragraph,
  SubTitle,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { Crumbs } from '../composites/Crumbs';
import { IconLine } from '../composites/IconRow';
import { Modules } from '../composites/Modules';
import { PLANS } from '../content';
import { inHours, KINDS, LESSONS, PARTS, totalOf } from '../lessons';

const count = (kind: keyof typeof KINDS) =>
  LESSONS.filter(lesson => lesson.kind === kind).length;

const READY = [
  ['pencil', 'A pencil and squared paper'],
  ['table', 'The course’s tables, printed'],
  ['clock', 'A watch set to the second'],
  ['compass-drafting', 'A sextant from part four on, borrowed or cardboard'],
];

/** Every lesson, in order. */
export function Syllabus() {
  return (
    <>
      <Band tone="muted">
        <Crumbs under="The course" to="/" here="Syllabus" />
        <Title as="h1" textSize="2">
          Every lesson, in order
        </Title>
        <SubTitle as="p" textSize="5" mt="3">
          {PARTS.length} parts, {LESSONS.length} lessons and{' '}
          {inHours(totalOf(LESSONS))}. The first two lessons are free to watch.
        </SubTitle>
        <Tags>
          {[
            [KINDS.video.icon, `${count('video')} videos`],
            [KINDS.practice.icon, `${count('practice')} practice sets`],
            [KINDS.read.icon, `${count('read')} readings`],
            ['print', 'Tables to print'],
          ].map(([name, words]) => (
            <Tag key={name} size="medium">
              <Icon name={name} size="small" />
              <span>{words}</span>
            </Tag>
          ))}
        </Tags>
      </Band>
      <Band>
        <Columns isDesktop gap="5">
          <Column sizeDesktop="8">
            <Modules opened={[0, 1, 2]} />
          </Column>
          <Column>
            <Block className="noon-sticky">
              <Box>
                <Title as="h2" textSize="5" mb="4">
                  What to have ready
                </Title>
                {READY.map(([icon, words]) => (
                  <IconLine key={icon} icon={icon}>
                    {words}
                  </IconLine>
                ))}
              </Box>
              <Box
                shadow="shadowless"
                bgColor="primary"
                backgroundColorShade="soft"
              >
                <Title as="h2" textSize="5" mb="2">
                  Start with part one
                </Title>
                <Paragraph mb="4">
                  From {`$${PLANS[0].price}`}, one payment.
                </Paragraph>
                <Button
                  as={RouterLink}
                  to="/enroll"
                  color="primary"
                  isFullwidth
                  mb="2"
                >
                  Enroll
                </Button>
                <Button
                  as={RouterLink}
                  to="/lessons/why-the-sun-knows"
                  isFullwidth
                >
                  <Icon name="play" />
                  <span>Watch lesson one</span>
                </Button>
              </Box>
            </Block>
          </Column>
        </Columns>
      </Band>
    </>
  );
}
