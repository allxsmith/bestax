import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Box,
  Button,
  Cell,
  Flex,
  Grid,
  Icon,
  IconText,
  Paragraph,
  Span,
  Strong,
  SubTitle,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { BackdropHero } from '../blocks/hero';
import { LogoRow } from '../blocks/logo-row';
import { Band, IconTile, SectionHead } from '../blocks/marketing-kit';
import { SearchBar } from '../blocks/search-bar';
import { StatsBand } from '../blocks/stats-band';
import { Steps } from '../blocks/steps';
import { CitySkyline } from '../scenes/city-skyline';
import { DemoBar } from '../composites/DemoBar';
import { Footer } from '../composites/Footer';
import { JobCard } from '../composites/JobCard';
import { PlainLink } from '../composites/PlainLink';
import { SiteNav } from '../composites/SiteNav';
import { CATEGORIES, COMPANIES, JOBS } from '../data/jobs';

const TOWNS = ['Sablewater', 'Brackenport', 'Fennick Hollow', 'Remote'];
const POPULAR = ['Remote', 'Nurse', 'Designer', 'Part time', 'Technician'];
const NEW = [...JOBS].sort((a, b) => a.posted - b.posted).slice(0, 6);

const HIRING = [
  'brightkiln',
  'otterline',
  'wrenmoor',
  'fenlight',
  'tallyrook',
  'gannet-vale',
];

/** The home page: the search over the city at night, then what is on the board. */
export function Home() {
  const navigate = useNavigate();
  const [what, setWhat] = useState('');
  const [where, setWhere] = useState('Sablewater');
  const search = (values: Record<string, string>) =>
    navigate(`/jobs?${new URLSearchParams(values)}`);
  return (
    <>
      <DemoBar />
      <BackdropHero
        size="medium"
        navbar={<SiteNav overHero />}
        backdrop={
          <div className="home-hero-sky">
            <CitySkyline fit="cover" still />
          </div>
        }
      >
        <div className="home-hero-words">
          <Tag isRounded color="white">
            <Icon name="briefcase" size="small" />
            <span>{JOBS.length} open roles this week</span>
          </Tag>
          <Title
            as="h1"
            textSize="1"
            textSizeMobile="2"
            textWeight="bold"
            textColor="white"
            mt="4"
          >
            Find work worth staying for.
          </Title>
          <SubTitle as="p" textSize="5" textColor="white" mt="2" mb="5">
            Every job on Rolestead shows its pay, so you can skip the guessing
            and apply where it fits.
          </SubTitle>
          <SearchBar
            variant="card"
            label="Search jobs"
            buttonLabel="Find jobs"
            onSearch={search}
            fields={[
              {
                id: 'what',
                label: 'What',
                icon: 'magnifying-glass',
                placeholder: 'Job title, skill or company',
                value: what,
                onChange: setWhat,
                grow: 2,
              },
              {
                id: 'where',
                label: 'Where',
                icon: 'location-dot',
                placeholder: 'Town, or anywhere',
                value: where,
                onChange: setWhere,
                suggestions: TOWNS,
              },
            ]}
            foot={
              <Flex alignItems="center" flexWrap="wrap" gap="1">
                <Span textSize="7" textColor="grey">
                  Popular:
                </Span>
                <Tags mb="0">
                  {POPULAR.map(word => (
                    <Tag key={word} isRounded>
                      <Link to={`/jobs?what=${encodeURIComponent(word)}`}>
                        {word}
                      </Link>
                    </Tag>
                  ))}
                </Tags>
              </Flex>
            }
          />
          <Flex as="ul" flexWrap="wrap" columnGap="2.5" rowGap="1" mt="5">
            {[
              ['money-bill-wave', 'Pay on every listing'],
              ['user-check', 'Employers checked by a person'],
              ['heart', 'Always free for job seekers'],
            ].map(([icon, text]) => (
              <li key={text}>
                <IconText iconProps={{ name: icon }} textColor="white">
                  {text}
                </IconText>
              </li>
            ))}
          </Flex>
        </div>
      </BackdropHero>
      <main id="main">
        <Band aria-labelledby="categories">
          <SectionHead
            id="categories"
            icon="layer-group"
            eyebrow="Categories"
            title="Browse by what you do"
            text="Every opening in the three towns, sorted by the work itself."
          />
          <Grid isFixed fixedCols={1} fixedColsTablet={2} fixedColsDesktop={4}>
            {CATEGORIES.map(([icon, name]) => {
              const count = JOBS.filter(j => j.category === name).length;
              return (
                <Cell key={name}>
                  <Box mb="0" fullHeight className="is-outlined">
                    <Flex alignItems="center" gap="1.5">
                      <IconTile name={icon} />
                      <Paragraph>
                        <Strong display="block">
                          <PlainLink
                            to={`/jobs?category=${encodeURIComponent(name)}`}
                          >
                            {name}
                          </PlainLink>
                        </Strong>
                        <Span textSize="7" textColor="grey">
                          {count} {count === 1 ? 'job' : 'jobs'}
                        </Span>
                      </Paragraph>
                    </Flex>
                  </Box>
                </Cell>
              );
            })}
          </Grid>
        </Band>
        <Band tone="muted" aria-labelledby="new">
          <Flex
            justifyContent="space-between"
            alignItems="flex-end"
            flexWrap="wrap"
            gap="2"
            mb="5"
          >
            <SectionHead
              id="new"
              align="left"
              icon="bolt"
              eyebrow="Just posted"
              title="New this week"
            />
            <Button as={Link} to="/jobs" color="primary" isOutlined>
              <span>See all {JOBS.length} jobs</span>
              <Icon name="arrow-right" />
            </Button>
          </Flex>
          <Grid isFixed fixedCols={1} fixedColsDesktop={2}>
            {NEW.map(job => (
              <Cell key={job.id}>
                <JobCard job={job} />
              </Cell>
            ))}
          </Grid>
        </Band>
        <LogoRow
          caption="Hiring on Rolestead this week"
          logos={COMPANIES.filter(c => HIRING.includes(c.id)).map(c => ({
            icon: c.icon,
            name: c.name,
          }))}
        />
        <Band aria-labelledby="how">
          <SectionHead
            id="how"
            icon="route"
            eyebrow="How it works"
            title="From search to start date"
            text="No account needed to look. Make one to apply, and to follow every application."
          />
          <Steps
            label="How it works"
            steps={[
              {
                icon: 'magnifying-glass',
                title: 'Search and filter',
                text: 'Narrow by place, pay, hours and the kind of work.',
              },
              {
                icon: 'bookmark',
                title: 'Save and set alerts',
                text: 'Keep the ones you like, and hear about new ones by email.',
              },
              {
                icon: 'paper-plane',
                title: 'Apply and follow along',
                text: 'Send your details in four short steps, and see where each application stands.',
              },
            ]}
          />
        </Band>
        <StatsBand
          tone="primary"
          figures={[
            {
              icon: 'briefcase',
              value: String(JOBS.length),
              label: 'open roles this week',
            },
            {
              icon: 'building',
              value: String(COMPANIES.length),
              label: 'employers hiring now',
            },
            {
              icon: 'money-bill-wave',
              value: '100%',
              label: 'of listings show the pay',
            },
            {
              icon: 'reply',
              value: '9 days',
              label: 'median time to a first reply',
            },
          ]}
        />
        <Band>
          <CallToAction
            icon="bullhorn"
            layout="centered"
            tone="deep"
            title="Hiring? Post a job for free"
            text="Reach people in the three towns who are looking right now. A standard post runs for 30 days at no cost."
            actions={
              <Button as={Link} to="/post" color="white" size="medium">
                <Icon name="plus" />
                <span>Post a job</span>
              </Button>
            }
          />
        </Band>
      </main>
      <Footer />
    </>
  );
}
