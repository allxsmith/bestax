import { Fragment } from 'react';
import { Link, useParams } from 'react-router';
import {
  Box,
  Button,
  Container,
  DescriptionList,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  SOURCE,
  date,
  md,
  s,
  service,
  team,
  words,
} from '../blocks/skelderby-world';
import { Panel } from '../composites/Panel';
import { SeverityMark } from '../composites/Stitches';
import { Timeline } from '../composites/Timeline';
import { useDesk } from '../composites/desk';
import { useTitle } from '../composites/hooks';
import { teamOf, withMore, type Job } from '../data/plan';
import type { Fix } from '../data/tracker';
import { NotFound } from './NotFound';

const MORE = [2, 4, 6];

export function FindingPage() {
  const { id } = useParams();
  const { fixes } = useDesk();
  const fix = fixes.find(one => one.id === id);
  return fix ? <Finding key={fix.id} fix={fix} /> : <NotFound />;
}

function Finding({ fix }: { fix: Fix }) {
  useTitle(`${fix.id}, ${fix.title}`);
  const { jobs, hours, markDone } = useDesk();
  const job = jobs.find(one => one.fix.id === fix.id);
  const on = service(fix.service);
  const its = team(teamOf(fix));

  return (
    <Container className="page-width">
      <Link to="/findings" className="back">
        <Icon name="arrow-left" size="small" />
        Findings
      </Link>
      <div className="finding-page">
        <div>
          <div className="finding-facts">
            <strong>{fix.id}</strong>
            <SeverityMark severity={fix.severity} />
            <span className="is-quiet">
              From {SOURCE[fix.source].toLowerCase()}, found{' '}
              {md(date(fix.found))}
            </span>
          </div>
          <Title as="h1" mb="5">
            {fix.title}
          </Title>
          <Box className="finding-when">
            {job && <Timeline job={job} />}
            <div className="finding-state">
              <Paragraph mb="0">
                {job ? <Turn job={job} /> : 'It’s fixed, and out of the plan.'}
              </Paragraph>
              {/* One button for both, so a press leaves the keyboard on it. */}
              <Button onClick={() => markDone(fix, !fix.isDone)}>
                {fix.isDone ? 'It isn’t done' : 'Mark it done'}
              </Button>
            </div>
          </Box>
          <Box className="finding-words">
            <DescriptionList hasDividers>
              <DescriptionList.Item label="What’s wrong" value={fix.wrong} />
              <DescriptionList.Item
                label="What it touches"
                value={`${fix.touches}.`}
              />
              <DescriptionList.Item label="How to fix it" value={fix.fix} />
              <DescriptionList.Item label="Done when" value={fix.done} />
            </DescriptionList>
          </Box>
        </div>
        <div className="finding-side">
          <Panel title={its.name}>
            <DescriptionList
              hasDividers
              orientation="horizontal"
              className="facts"
            >
              <DescriptionList.Item label="Service" value={on.name} />
              <DescriptionList.Item
                label="Address"
                value={<Host name={on.host} />}
              />
              <DescriptionList.Item label="Holds" value={on.holds} />
              <DescriptionList.Item label="Lead" value={its.lead} />
              <DescriptionList.Item
                label="Hours this takes"
                value={fix.hours}
              />
              <DescriptionList.Item
                label="Hours a week"
                value={hours[its.id]}
              />
            </DescriptionList>
            <Link to={`/teams/${its.id}`} className="more">
              The plan for {its.name}
              <Icon name="arrow-right" size="small" />
            </Link>
          </Panel>
          {job && <MoreHours job={job} />}
        </div>
      </div>
    </Container>
  );
}

/** An address, which breaks after a dot where it has to. */
const Host = ({ name }: { name: string }) =>
  name.split('.').map((part, place) => (
    <Fragment key={part}>
      {place > 0 && (
        <>
          .<wbr />
        </>
      )}
      {part}
    </Fragment>
  ));

/** Where the fix stands in its team's line, in a sentence. */
function Turn({ job }: { job: Job }) {
  const { jobs } = useDesk();
  const { name } = team(job.team);
  const ahead = jobs.filter(
    one => one.team === job.team && one.end < job.end
  ).length;
  const ends = job.late
    ? `ends ${job.late} working ${s(job.late, 'day')} late`
    : 'ends in time';
  return ahead === 0
    ? `It’s first in line for ${name}, so it starts today and ${ends}.`
    : `${words(ahead)} ${s(ahead, 'fix', 'fixes')} from ${name} ${s(ahead, 'comes', 'come')} first, so this one starts ${md(job.startOn)} and ${ends}.`;
}

/** What a few hours more a week would do for it. */
function MoreHours({ job }: { job: Job }) {
  const { desk, hours } = useDesk();
  return (
    <Panel title="With more hours">
      <DescriptionList hasDividers orientation="horizontal" className="facts">
        {MORE.map(more => {
          const then = withMore(desk, hours, job, more);
          return (
            <DescriptionList.Item
              key={more}
              label={`${words(more)} more a week`}
              value={
                <span className={then.late ? 'is-late' : undefined}>
                  {md(then.doneOn)}
                  {then.late ? `, ${then.late} late` : ', in time'}
                </span>
              }
            />
          );
        })}
      </DescriptionList>
      <Paragraph className="is-quiet sheet-note">
        A date here is a guess from hours, not a promise.
      </Paragraph>
    </Panel>
  );
}
