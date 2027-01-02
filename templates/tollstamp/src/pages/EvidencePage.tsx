import { Link, useParams } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Container,
  EmptyState,
  Icon,
  Paragraph,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { COMPANY, service, team } from '../blocks/skelderby-world';
import { Rosette } from '../composites/Stamps';
import { useTitle } from '../composites/hooks';
import { useReleasing } from '../composites/releasing';
import {
  askedFor,
  failed,
  moment,
  nameOf,
  stampOf,
  stateOf,
  toCsv,
} from '../data/passport';
import type { Check, Release, Stamp } from '../data/store';
import { NotFound } from './NotFound';

/** A release's stamps, line by line: the next one's, or the one in the address. */
export function EvidencePage() {
  const { id } = useParams();
  const { releases, next } = useReleasing();
  const release = id ? releases.find(one => one.id === id) : next;
  if (!id && !next) return <NoEvidence />;
  return release ? <Evidence release={release} isPast={!!id} /> : <NotFound />;
}

function NoEvidence() {
  useTitle('Evidence');
  return (
    <Container className="page-width page-top">
      <EmptyState
        titleAs="h1"
        title="No evidence yet"
        description="It comes with the first release’s first stamp."
        py="6"
      />
    </Container>
  );
}

function save(name: string, text: string) {
  // The mark at the start tells a spreadsheet the text is UTF-8.
  const url = URL.createObjectURL(
    new Blob([`\ufeff${text}`], { type: 'text/csv;charset=utf-8' })
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Safari reads it a moment after the press.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Evidence({ release, isPast }: { release: Release; isPast: boolean }) {
  useTitle(isPast ? `${nameOf(release)}, evidence` : 'Evidence');
  const { checks } = useReleasing();
  const owner = team(service(release.service).team).name;
  const state = stateOf(checks, release);
  const went =
    state === 'left'
      ? `left ${moment(release.left!)}, sent by ${release.sentBy}`
      : state === 'turned back'
        ? `turned back ${moment(failed(release)[0]!.at)}`
        : `wanted ${moment(release.wanted)}, and not sent yet`;
  return (
    <Container className="page-width page-top">
      {isPast && (
        <Link to="/past" className="back">
          <Icon name="arrow-left" size="small" />
          Past releases
        </Link>
      )}
      <div className="page-head">
        <div>
          <Title as="h1" mb="4">
            The same stamps, as evidence
          </Title>
          <Paragraph className="is-quiet page-lead">
            Nobody fills this in. Each line is a stamp from the passport, with
            who, when, and where to find the proof.
          </Paragraph>
        </div>
        <Buttons className="page-buttons">
          <Button
            onClick={() =>
              save(`${release.id}-evidence.csv`, toCsv(checks, release))
            }
          >
            <Icon name="download" />
            <span>Save as CSV</span>
          </Button>
          <Button color="primary" onClick={() => window.print()}>
            <Icon name="print" />
            <span>Print</span>
          </Button>
        </Buttons>
      </div>
      <Box className="evidence">
        <div className="evidence-head">
          <div>
            <Title as="h2" mb="2">
              {nameOf(release)}
            </Title>
            <Paragraph className="is-quiet">
              {release.id}, {went}. {owner}
            </Paragraph>
          </div>
          <Rosette id={release.id} />
        </div>
        {/* One of the two shows: a phone gets the lines, and paper the table. */}
        <Rows checks={checks} release={release} />
        <Lines checks={checks} release={release} />
        <Paragraph className="is-quiet evidence-foot">
          These are {COMPANY.name}’s own checks. This page isn’t a certificate,
          and it doesn’t say the company meets anybody else’s standard. A stamp
          says a check was done, and not that nothing is wrong.
        </Paragraph>
      </Box>
    </Container>
  );
}

interface Shown {
  checks: Check[];
  release: Release;
}

/** What a stamp says, with a word first where it isn't a plain yes. */
function Says({ stamp }: { stamp: Stamp | undefined }) {
  if (!stamp) return <span className="is-warn">No stamp yet</span>;
  return (
    <>
      {stamp.waiver && <span className="waived-tag">Waived</span>}
      {stamp.hasFailed && <strong className="is-warn">Turned back. </strong>}
      {stamp.says}
    </>
  );
}

const waitingOn = (release: Release, check: Check) => {
  const who = askedFor(release, check.id)?.who;
  return who ? `Waiting on ${who}` : 'Nobody was asked';
};

const Rows = ({ checks, release }: Shown) => (
  <Table
    isFullwidth
    className="evidence-table"
    aria-label={`The stamps of ${nameOf(release)}`}
  >
    <Thead className="is-sr-only">
      <Tr>
        <Th>Number</Th>
        <Th>Check</Th>
        <Th>What it says</Th>
        <Th>Who and when</Th>
        <Th>Proof</Th>
      </Tr>
    </Thead>
    <Tbody>
      {checks.map((check, place) => {
        const stamp = stampOf(release, check.id);
        return (
          <Tr key={check.id}>
            <Td className="is-quiet">{place + 1}</Td>
            <Th scope="row">{check.name}</Th>
            <Td>
              <Says stamp={stamp} />
            </Td>
            <Td>
              {stamp ? (
                <>
                  {stamp.by}
                  <span className="is-quiet is-under">{moment(stamp.at)}</span>
                </>
              ) : (
                <span className="is-quiet">{waitingOn(release, check)}</span>
              )}
            </Td>
            <Td className="is-quiet">{stamp?.proof}</Td>
          </Tr>
        );
      })}
    </Tbody>
  </Table>
);

const Lines = ({ checks, release }: Shown) => (
  <ol
    className="evidence-lines"
    aria-label={`The stamps of ${nameOf(release)}`}
  >
    {checks.map((check, place) => {
      const stamp = stampOf(release, check.id);
      return (
        <li key={check.id}>
          <span className="is-quiet" aria-hidden="true">
            {place + 1}
          </span>
          <div>
            <strong>{check.name}</strong>
            <span className="is-under">
              <Says stamp={stamp} />
            </span>
            {stamp ? (
              <>
                <span className="is-under">
                  {stamp.by},{' '}
                  <span className="is-quiet">{moment(stamp.at)}</span>
                </span>
                <span className="is-under is-quiet">{stamp.proof}</span>
              </>
            ) : (
              <span className="is-under is-quiet">
                {waitingOn(release, check)}
              </span>
            )}
          </div>
        </li>
      );
    })}
  </ol>
);
