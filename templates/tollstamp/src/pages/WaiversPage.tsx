import { useId } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Container,
  DescriptionList,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { NOW, md, s, words } from '../blocks/skelderby-world';
import { Paper, StampMark } from '../composites/Stamps';
import { useTitle } from '../composites/hooks';
import { useReleasing } from '../composites/releasing';
import {
  checkOf,
  daysTo,
  nameOf,
  openWaivers,
  until,
  type OpenWaiver,
} from '../data/passport';

/** The waivers that haven't ended, read from the stamps themselves. */
export function WaiversPage() {
  useTitle('Waivers');
  const { releases } = useReleasing();
  const open = openWaivers(releases, NOW);
  return (
    <Container className="page-width page-top">
      <Title as="h1" mb="4">
        {open.length
          ? `${words(open.length)} ${s(open.length, 'waiver')} still open`
          : 'No waiver is open'}
      </Title>
      <Paragraph className="is-quiet page-lead">
        A waiver lets one release through once. Each has a reason, two names and
        an end. Nobody can allow their own.
      </Paragraph>
      <div className="pair">
        {open.map(one => (
          <Waiver key={`${one.release.id} ${one.stamp.check}`} {...one} />
        ))}
      </div>
    </Container>
  );
}

function Waiver({ release, stamp }: OpenWaiver) {
  const { checks, next } = useReleasing();
  const id = useId();
  const check = checkOf(checks, stamp.check);
  const { waiver } = stamp;
  return (
    <section aria-labelledby={id} className="sheet waiver">
      <Box>
        <Paper seed={Number(release.id.replace(/\D/g, ''))} />
        <div className="on-paper">
          <div className="waiver-head">
            <div>
              <Title as="h2" id={id} mb="2">
                <Link
                  to={
                    release.id === next?.id
                      ? '/evidence'
                      : `/evidence/${release.id}`
                  }
                >
                  {nameOf(release)}
                </Link>
              </Title>
              <p className="is-pale">
                {release.id}. {check.name}
              </p>
            </div>
            <StampMark check={check} stamp={stamp} />
          </div>
          <Paragraph className="panel-lead">{waiver.why}</Paragraph>
          <DescriptionList
            hasDividers
            orientation="horizontal"
            className="waiver-facts"
          >
            <DescriptionList.Item label="Asked" value={waiver.asked} />
            <DescriptionList.Item label="Allowed" value={stamp.by} />
            <DescriptionList.Item
              label="Ends"
              value={`${md(waiver.ends)}, ${until(daysTo(waiver.ends, NOW))}`}
            />
            <DescriptionList.Item label="After that" value={waiver.then} />
          </DescriptionList>
        </div>
      </Box>
    </section>
  );
}
