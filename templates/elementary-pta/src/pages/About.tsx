import {
  Block,
  Button,
  Cell,
  Flex,
  Grid,
  Icon,
  IconButton,
  Title,
} from '@allxsmith/bestax-bulma';
import { FeatureGrid } from '../blocks/feature-grid';
import { Band, Eyebrow } from '../blocks/marketing-kit';
import { TeamGrid } from '../blocks/team-grid';
import { IconLine } from '../composites/IconLine';
import { PageHead } from '../composites/PageHead';
import { BOARD, CHAIRS, PTA } from '../content';

/** Everyone writes to one address, with the name in the subject. */
const mailTo = (name: string) =>
  `mailto:${PTA.email}?subject=${encodeURIComponent(`For ${name}`)}`;

export function About() {
  return (
    <>
      <PageHead
        title="About us"
        text="A volunteer group of Thimbleberry families and teachers. We raise money for the classrooms, throw the family nights and say thank you to the staff."
      />
      <Band aria-label="What we do">
        <FeatureGrid
          headingLevel="h2"
          features={[
            {
              icon: 'book-open',
              title: 'Readers',
              text: 'Books for every classroom and the library, and the Read-a-thon to fund them.',
            },
            {
              icon: 'people-roof',
              title: 'Families',
              text: 'Family nights, the welcome breakfast and a newsletter that says what is on.',
            },
            {
              icon: 'chalkboard-user',
              title: 'Teachers',
              text: 'Classroom grants, a thank-you week every May and lunch on conference days.',
            },
          ]}
        />
      </Band>
      <Band id="board" tone="muted" aria-labelledby="board-title">
        <Flex
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap="2"
          mb="5"
        >
          <div>
            <Eyebrow icon="people-group">The board</Eyebrow>
            <Title as="h2" id="board-title" textSize="3" mt="3" mb="0">
              Who to ask
            </Title>
          </div>
          <Button as="a" href={`mailto:${PTA.email}`}>
            <Icon name="envelope" />
            <span>Write to the board</span>
          </Button>
        </Flex>
        <TeamGrid
          layout="compact"
          columns={{ mobile: 1, tablet: 2, desktop: 3 }}
          people={BOARD.map(({ name, role }) => ({
            name,
            role,
            avatar: {
              color: 'primary',
              initials: name
                .replace(/^Mr\. /, '')
                .split(' ')
                .map(part => part[0])
                .join(''),
            },
            end: (
              <IconButton
                as="a"
                href={mailTo(name)}
                color="ghost"
                aria-label={`Email ${name}`}
                icon={<Icon name="envelope" />}
              />
            ),
          }))}
        />
        <Block mt="6" mb="0">
          <Title as="h3" textSize="4" mb="4">
            Committee chairs
          </Title>
          <Grid isFixed fixedCols={1} fixedColsTablet={2} fixedColsDesktop={3}>
            {CHAIRS.map(({ what, who, icon }) => (
              <Cell key={what}>
                <IconLine icon={icon} title={what}>
                  {who}
                </IconLine>
              </Cell>
            ))}
          </Grid>
        </Block>
      </Band>
    </>
  );
}
