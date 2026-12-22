import { Fragment } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Divider,
  Flex,
  Icon,
  Link as TextLink,
  Paragraph,
  Strong,
  Table,
  Title,
} from '@allxsmith/bestax-bulma';
import { DocList } from '../blocks/doc-list';
import { Faq } from '../blocks/faq';
import { FeatureGrid } from '../blocks/feature-grid';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { saveForm } from '../composites/files';
import { PageHead } from '../composites/PageHead';
import { ToneTile } from '../composites/ToneTile';
import { SCHOOL } from '../content';

const BELLS = [
  ['Doors open', '8:05 AM', '8:05 AM'],
  ['First bell', '8:20 AM', '8:20 AM'],
  ['Lunch and recess, K to 2', '11:10 to 11:55 AM', '11:10 to 11:55 AM'],
  ['Lunch and recess, 3 to 5', '11:55 AM to 12:40 PM', '11:55 AM to 12:40 PM'],
  ['Dismissal', '2:50 PM', '1:20 PM'],
];

const FORMS = [
  {
    name: 'Emergency contacts',
    meta: 'Update it each fall',
    asks: [
      'Child',
      'Grade',
      'First contact and phone',
      'Second contact and phone',
      'Signed',
    ],
  },
  {
    name: 'Medicine at school',
    meta: 'Signed by your doctor',
    asks: [
      'Child',
      'Medicine',
      'How much, and when',
      'Doctor and phone',
      'Signed',
    ],
  },
  {
    name: 'Field trip permission',
    meta: 'One for the year',
    asks: ['Child', 'Grade', 'Anything we should know', 'Signed'],
  },
  {
    name: 'Pickup by another adult',
    meta: 'We keep it on file',
    asks: ['Child', 'Who may pick them up', 'Their phone', 'Signed'],
  },
];

export function Families() {
  return (
    <>
      <PageHead
        title="Family resources"
        icon="house-chimney-window"
        text="The everyday things: when the day starts, who to call and which form is which."
      />
      <Band aria-label="Everyday things">
        <FeatureGrid
          headingLevel="h2"
          features={[
            {
              icon: 'car-side',
              title: 'Arrival and pickup',
              text: 'Drop off in the front loop from 8:05 AM. Walkers use the path from the lower lot.',
            },
            {
              icon: 'user-clock',
              title: 'Attendance',
              text: (
                <>
                  Call{' '}
                  <TextLink href={SCHOOL.attendanceHref}>
                    {SCHOOL.attendance}
                  </TextLink>{' '}
                  before 9 AM when your child is out.
                </>
              ),
            },
            {
              icon: 'kit-medical',
              title: 'Health office',
              text: 'Mr. Ansel Brightwater, our nurse, keeps medicines and allergy plans.',
            },
            {
              icon: 'book-open-reader',
              title: 'Library',
              text: 'Open 8:05 AM to 3:30 PM, and from 7:45 AM on Tuesdays. Two books at a time.',
            },
            {
              icon: 'hands-holding-child',
              title: 'Counseling',
              text: 'Ms. Rosalind Quayle is in room 4 when something is hard.',
            },
            {
              icon: 'pencil',
              title: 'Supplies',
              text: 'Each teacher sends a list in August. The office has extras of everything on it.',
            },
          ]}
        />
      </Band>
      <Band tone="muted" aria-label="Bells and forms">
        <Columns isDesktop gap="5">
          <Column id="bells">
            <Box fullHeight mb="0">
              <Flex alignItems="center" gap="2" mb="4">
                <ToneTile name="bell" />
                <Title as="h2" id="bells-title" textSize="5" mb="0">
                  Bell schedule
                </Title>
              </Flex>
              {/* A phone hasn't the width for two columns of times. */}
              <Table
                isFullwidth
                isResponsive
                visibilityMobile="hidden"
                aria-labelledby="bells-title"
              >
                <thead>
                  <tr>
                    <th scope="col">The day</th>
                    <th scope="col">Most days</th>
                    <th scope="col">Wednesdays</th>
                  </tr>
                </thead>
                <tbody>
                  {BELLS.map(([what, most, wednesday]) => (
                    <tr key={what}>
                      <th scope="row">{what}</th>
                      <td>{most}</td>
                      <td>{wednesday}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Block visibilityTablet="hidden" mb="0">
                {BELLS.map(([what, most, wednesday], index) => (
                  <Fragment key={what}>
                    {index > 0 && <Divider my="3" />}
                    <Flex justifyContent="space-between" gap="2">
                      <Strong>{what}</Strong>
                      <Block mb="0" flexShrink="0" textAlign="right">
                        {most}
                        {wednesday !== most && (
                          <Paragraph textSize="7">
                            {wednesday} on Wednesdays
                          </Paragraph>
                        )}
                      </Block>
                    </Flex>
                  </Fragment>
                ))}
              </Block>
            </Box>
          </Column>
          <Column id="forms">
            <Box fullHeight mb="0">
              <Flex alignItems="center" gap="2" mb="4">
                <ToneTile name="file-signature" tone="info" />
                <Title as="h2" textSize="5" mb="0">
                  Forms
                </Title>
              </Flex>
              <DocList
                surface="bare"
                label="Forms"
                documents={FORMS.map(({ name, meta, asks }) => ({
                  name,
                  meta: `${meta}. A text file to print`,
                  kind: 'doc',
                  onOpen: () => saveForm(name, asks),
                }))}
              />
            </Box>
          </Column>
        </Columns>
      </Band>
      <Band aria-label="Common questions">
        <Faq
          head={
            <SectionHead
              align="left"
              title="Common questions"
              text="Can’t find it? The office answers the phone from 7:45 AM to 3:30 PM."
            />
          }
          aside={
            <Button as={Link} to="/contact">
              <Icon name="envelope" />
              <span>Ask the office</span>
            </Button>
          }
          questions={[
            {
              question: 'My child is sick. Do I call or email?',
              answer: `Either. Call ${SCHOOL.attendance} before 9 AM, or email the office with your child’s name and teacher.`,
            },
            {
              question: 'Can I eat lunch with my child?',
              answer:
                'Yes, on Fridays. Sign in at the office and meet your child in the cafeteria.',
            },
            {
              question: 'How do I change how my child gets home?',
              answer:
                'Send a note or call the office before 1 PM, so we can tell the teacher in time.',
            },
            {
              question: 'Where is the lost and found?',
              answer:
                'By the gym doors. What’s left at the end of the month goes to a coat drive.',
            },
          ]}
        />
      </Band>
    </>
  );
}
