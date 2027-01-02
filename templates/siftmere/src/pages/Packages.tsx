import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Box,
  Table,
  Tag,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { low, s, service } from '../blocks/skelderby-world';
import { useFocusAfter, useIsPhone, useTitle } from '../composites/hooks.ts';
import { Move } from '../composites/Move.tsx';
import { ShowMore } from '../composites/ShowMore.tsx';
import type { Alert, Package } from '../scanner.ts';
import { sift } from '../sift.ts';
import { useSiftmere } from '../siftmere.tsx';

const ROWS = 14;
const TWO_YEARS = 24;

const AGES = [
  { name: 'Under 3', from: 0, to: 3 },
  { name: '3 to 11', from: 3, to: 12 },
  { name: '12 to 23', from: 12, to: TWO_YEARS },
  { name: '24+', from: TWO_YEARS, to: Infinity },
];

/** How many of a list fall under each name, most first. */
function tally(names: (string | undefined)[]) {
  const counts = new Map<string, number>();
  for (const name of names)
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].sort((one, two) => two[1] - one[1]);
}

const usersOf = ({ isBuildOnly, usedBy }: Package) => {
  if (isBuildOnly) return 'Builds and tests only';
  const more = usedBy.length - 2;
  const names = usedBy.slice(0, 2).map(id => service(id).name);
  return names.join(', ') + (more > 0 ? ` and ${more} more` : '');
};

function Row({
  pkg,
  alerts,
  fix,
  isPhone,
}: {
  pkg: Package;
  alerts: number;
  /** The alert of its own that's still to be fixed. */
  fix?: Alert | undefined;
  isPhone: boolean;
}) {
  const name = (
    <>
      {pkg.name}
      {fix && (
        <Link to={`/alerts/${fix.finding}`}>
          <Tag className="is-few">needs a fix</Tag>
        </Link>
      )}
    </>
  );
  const behind = `${pkg.behind} ${s(pkg.behind, 'month')}`;
  const license = (
    <span className={pkg.license ? undefined : 'is-missing'}>
      {pkg.license ?? 'None found'}
    </span>
  );
  const versions = <Move from={pkg.has} to={pkg.latest} />;
  if (isPhone)
    return (
      <Tr>
        <Th scope="row">
          <span className="package-name">{name}</span>
          <span className="under">{behind} behind</span>
          <span className="under is-quiet">{usersOf(pkg)}</span>
        </Th>
        <Td className="row-end">
          {versions}
          <span className="under">{license}</span>
          <span className="under is-quiet">
            {alerts} {s(alerts, 'alert')}
          </span>
        </Td>
      </Tr>
    );
  return (
    <Tr>
      <Th scope="row">
        <span className="package-name">{name}</span>
      </Th>
      <Td>{versions}</Td>
      <Td className="is-whole">{behind}</Td>
      <Td className="is-whole">{license}</Td>
      <Td className="is-quiet">{usersOf(pkg)}</Td>
      <Td className="row-end">{alerts}</Td>
    </Tr>
  );
}

/** Every package the scanner read: how old, under which license, and who brought it. */
export function Packages() {
  useTitle('Packages');
  const isPhone = useIsPhone();
  const [params] = useSearchParams();
  const { alerts, packages } = useSiftmere();
  // With every sieve in, whatever you lifted out of your view.
  const matters = useMemo(() => sift(alerts).left, [alerts]);
  const [most, setMost] = useState(ROWS);
  const sorted = useMemo(
    () => [...packages].sort((one, two) => two.behind - one.behind),
    [packages]
  );
  const find = params.get('find');
  const listRef = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter(listRef, find);
  const matching = find ? sorted.filter(({ name }) => name === find) : sorted;
  const shown = matching.slice(0, most);
  const old = packages.filter(({ behind }) => behind >= TWO_YEARS).length;
  const ages = AGES.map(({ name, from, to }) => ({
    name,
    packages: packages.filter(({ behind }) => behind >= from && behind < to)
      .length,
  }));
  const licenses = tally(packages.map(({ license }) => license));
  const unlicensed = packages.filter(({ license }) => !license).length;
  const bringers = tally(alerts.map(({ via }) => via?.name));
  return (
    <div className="wrap page">
      <Title as="h1" className="heading-1">
        {packages.length} packages, {old} at&nbsp;least two years behind
      </Title>
      <div className="thirds">
        <Box className="sheet">
          <Title as="h2" className="heading-2">
            How far behind
          </Title>
          <BarChart
            className="ages"
            label="How far behind the packages are"
            description="Packages by how much older the version in use is than the latest one."
            data={ages}
            dataKey="name"
            series={[
              {
                name: 'packages',
                label: 'Packages',
                color: 'var(--siftmere-lake-bar)',
              },
            ]}
            barProps={{ radius: [6, 6, 0, 0] }}
            chartProps={{
              barCategoryGap: 6,
              margin: { top: 24, right: 0, bottom: 0, left: 0 },
            }}
            grid="none"
            hasYAxis={false}
            xAxisProps={{
              interval: 0,
              tickLine: false,
              axisLine: false,
              height: 44,
            }}
            xAxisLabel="Months behind"
            showLabels
            height={262}
          />
        </Box>
        <Box className="sheet">
          <Title as="h2" className="heading-2">
            Licenses
          </Title>
          <dl className="lines pairs">
            {licenses.map(([name, count]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{count}</dd>
              </div>
            ))}
            {unlicensed > 0 && (
              <div className="is-missing">
                <dt>None found</dt>
                <dd>{unlicensed}</dd>
              </div>
            )}
          </dl>
        </Box>
        <Box className="sheet">
          <Title as="h2" className="heading-2">
            What brings them in
          </Title>
          <p className="is-quiet">
            Move one of these and its alerts go with it.
          </p>
          <dl className="lines pairs is-names">
            {bringers.map(([name, count]) => {
              const matter = matters.filter(({ via }) => via?.name === name);
              return (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>
                    {count} {s(count, 'alert')},{' '}
                    {matter.length ? matter.length : low(0)} that{' '}
                    {s(matter.length, 'matters', 'matter')}
                  </dd>
                </div>
              );
            })}
          </dl>
        </Box>
      </div>
      <Box className="sheet sheet-table">
        <div ref={listRef} tabIndex={-1} role="group" aria-label="The list">
          <Table isFullwidth className="rows" aria-label="Packages">
            <Thead>
              <Tr>
                <Th>Package</Th>
                {isPhone ? (
                  <Th className="row-end">Versions</Th>
                ) : (
                  <>
                    <Th>Have, and newest</Th>
                    <Th>Behind</Th>
                    <Th>License</Th>
                    <Th>Used by</Th>
                    <Th className="row-end">Alerts</Th>
                  </>
                )}
              </Tr>
            </Thead>
            <Tbody>
              {shown.map(pkg => (
                <Row
                  key={pkg.name}
                  pkg={pkg}
                  alerts={alerts.filter(alert => alert.pkg === pkg.name).length}
                  fix={matters.find(
                    alert => alert.finding && alert.pkg === pkg.name
                  )}
                  isPhone={isPhone}
                />
              ))}
            </Tbody>
          </Table>
        </div>
        {find ? (
          <p className="more is-quiet">
            {matching.length
              ? `Only ${find}. `
              : `No package is called ${find}. `}
            <Link
              to="/packages"
              replace
              preventScrollReset
              onClick={focusAfter}
            >
              Show all {packages.length}
            </Link>
          </p>
        ) : (
          <ShowMore
            shown={shown.length}
            of={matching.length}
            onMore={() => setMost(most + ROWS)}
          >
            , furthest behind first
          </ShowMore>
        )}
      </Box>
    </div>
  );
}
