import { Link } from 'react-router';
import { Box, Container, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { NOW, md, service, team } from '../blocks/skelderby-world';
import { Marks, Mini, type Kind } from '../composites/Marks';
import { Rosette } from '../composites/Stamps';
import { useTitle } from '../composites/hooks';
import { useReleasing } from '../composites/releasing';
import { failed, nameOf, noteOf } from '../data/passport';
import type { Release } from '../data/store';

const KINDS: [Kind, string][] = [
  ['stamped', 'Stamped'],
  ['waived', 'Waived'],
  ['turned back', 'Turned back'],
  ['no stamp yet', 'No stamp yet'],
];

/** The day it left, was turned back, or is wanted. */
function dayOf(release: Release) {
  const day = release.left ?? failed(release)[0]?.at ?? release.wanted;
  return md(day) === md(NOW) ? 'Today' : md(day);
}

/** Every release, the newest first, with a box for each check. */
export function PastPage() {
  useTitle('Past');
  const { checks, releases, next } = useReleasing();
  return (
    <Container className="page-width page-top">
      <Title as="h1" mb="4">
        Where every release has been
      </Title>
      <Paragraph className="is-quiet page-lead">
        A box for each check, in the order they’re asked for.
      </Paragraph>
      <ul className="kinds" aria-label="What the boxes mean">
        {KINDS.map(([kind, name]) => (
          <li key={kind}>
            <Mini kind={kind} />
            {name}
          </li>
        ))}
      </ul>
      <Box className="past">
        {releases.length === 0 && (
          <Paragraph className="is-quiet">No release yet.</Paragraph>
        )}
        <ul aria-label="Releases">
          {releases.map(release => (
            <li key={release.id} className="past-line">
              <Rosette id={release.id} />
              <div>
                <h2>
                  <Link
                    to={
                      release.id === next?.id ? '/' : `/evidence/${release.id}`
                    }
                  >
                    {nameOf(release)}
                  </Link>
                </h2>
                <p className="is-quiet">
                  {release.id}, {team(service(release.service).team).name}
                </p>
              </div>
              <Marks checks={checks} release={release} />
              <p className="past-note">{noteOf(checks, release)}</p>
              <p className="past-day is-quiet">{dayOf(release)}</p>
            </li>
          ))}
        </ul>
      </Box>
    </Container>
  );
}
