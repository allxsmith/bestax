import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import {
  Avatar,
  Avatars,
  Block,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  Table,
} from '@allxsmith/bestax-bulma';
import { Treemap } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Leaderboard } from '../blocks/leaderboard';
import { SectionBox } from '../blocks/section-box';
import { money, salesApi, scopeOf } from '../api';
import { personInitials } from '../data/seed';
import { ScopeBar, useRepHref } from '../composites/Scope';
import { TerritoryMap } from '../composites/TerritoryMap';
import { useNarrow } from '../composites/useNarrow';

export async function territoriesLoader({ request }: LoaderFunctionArgs) {
  return salesApi.territories(scopeOf(request.url));
}

const INDUSTRY_COLORS = ['link', 'primary', 'info', 'success', 'warning'];

function Insight({
  icon,
  color,
  label,
  value,
  note,
}: {
  icon: string;
  color: 'success' | 'link' | 'danger';
  label: string;
  value: string;
  note: string;
}) {
  return (
    <Flex alignItems="flex-start" gap="3">
      <Icon
        name={icon}
        size="medium"
        bgColor={color}
        backgroundColorShade="soft"
        textColor={color}
        colorShade="bold"
        radius="normal"
        flexShrink="0"
      />
      <Block mb="0">
        <Paragraph textSize="7" textColor="grey">
          {label}
        </Paragraph>
        <Strong display="block">{value}</Strong>
        <Paragraph textSize="7" textColor="grey">
          {note}
        </Paragraph>
      </Block>
    </Flex>
  );
}

export function Territories() {
  const data = useLoaderData<typeof territoriesLoader>();
  const narrow = useNarrow();
  const repHref = useRepHref();
  const ranked = [...data.territories].sort(
    (a, b) => b.attainment - a.attainment
  );
  const ahead = ranked[0];
  const behind = ranked[ranked.length - 1];
  const growing = [...data.territories].sort((a, b) => b.growth - a.growth)[0];
  return (
    <>
      <ScopeBar
        range={data.range}
        title="Territories"
        hasTerritory={false}
        description="The eight territories, their reps, and how each tracks against its target."
      />
      <Columns isMultiline>
        <Column sizeDesktop="two-thirds" display="flex" flexDirection="column">
          <ChartPanel
            icon="map-location-dot"
            title="Attainment by territory"
            note="Booked against each territory's target"
            flexGrow="1"
          >
            <TerritoryMap data={data.territories} height={narrow ? 260 : 360} />
            <Columns isMultiline mt="3">
              <Column sizeTablet="one-third">
                <Insight
                  icon="trophy"
                  color="success"
                  label="Furthest ahead"
                  value={ahead.name}
                  note={`${ahead.attainment}% of target, ${money(Math.abs(ahead.booked - ahead.target), 0)} ${ahead.booked >= ahead.target ? 'over' : 'to go'}`}
                />
              </Column>
              <Column sizeTablet="one-third">
                <Insight
                  icon="arrow-trend-up"
                  color="link"
                  label="Fastest growing"
                  value={growing.name}
                  note={`Up ${(growing.growth * 100).toFixed(1)}% on last year`}
                />
              </Column>
              <Column sizeTablet="one-third">
                <Insight
                  icon="life-ring"
                  color="danger"
                  label="Needs a hand"
                  value={behind.name}
                  note={`${behind.attainment}% of target, ${money(Math.max(behind.target - behind.booked, 0), 0)} to go`}
                />
              </Column>
            </Columns>
          </ChartPanel>
        </Column>
        <Column sizeDesktop="one-third" display="flex" flexDirection="column">
          <SectionBox
            icon="list-ol"
            title="Ranking"
            note="By attainment"
            flush
            pb="2"
            flexGrow="1"
          >
            <Leaderboard
              label="Territories by attainment"
              goalLabel="of target"
              stacked
              entries={ranked.map(t => ({
                id: t.id,
                name: t.name,
                detail: `${money(t.booked)} of ${money(t.target)}`,
                progress: t.attainment,
                avatar: (
                  <Icon name="location-dot" textColor="grey" size="medium" />
                ),
              }))}
            />
          </SectionBox>
        </Column>
      </Columns>
      <ChartPanel
        icon="table-cells-large"
        title="Booked by industry"
        note="Each block is what an industry booked. Choose one to see its territories."
        mb="5"
      >
        <Treemap
          label="Booked by industry, then by territory"
          type="nest"
          data={data.industries.map((industry, k) => ({
            name: industry.name,
            color: INDUSTRY_COLORS[k % INDUSTRY_COLORS.length],
            children: industry.children,
          }))}
          valueFormatter={value => money(value)}
          height={narrow ? 280 : 300}
        />
      </ChartPanel>
      <SectionBox
        icon="table"
        title="Every territory"
        note="Accounts, reps and growth on last year"
        flush
      >
        <Table
          isFullwidth
          isHoverable
          isResponsive
          aria-label="Every territory"
          mb="0"
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th pl="5">Territory</Table.Th>
              <Table.Th displayMobile="none">Reps</Table.Th>
              <Table.Th textAlign="right" displayMobile="none">
                Accounts
              </Table.Th>
              <Table.Th textAlign="right">Booked</Table.Th>
              <Table.Th textAlign="right" displayMobile="none">
                Target
              </Table.Th>
              {/* The heading keeps to its line, so the table scrolls rather
                  than stack its words. No helper keeps text to its line. */}
              <Table.Th
                textAlign="right"
                pr="5"
                style={{ whiteSpace: 'nowrap' }}
              >
                On last year
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {data.territories.map(t => (
              <Table.Tr key={t.id}>
                <Table.Td pl="5" isVcentered>
                  <Strong>{t.name}</Strong>
                  <Paragraph textSize="7" textColor="grey">
                    {t.attainment}% of target
                  </Paragraph>
                </Table.Td>
                <Table.Td isVcentered displayMobile="none">
                  {/* Each avatar is the link, so the group stacks them: a
                      link round an avatar hides it from the group's
                      overlap. Its name starts with the initials it shows,
                      and a 2px overlap leaves them clear of the next face. */}
                  <Avatars spacing={2}>
                    {t.reps.map(rep => {
                      const initials = personInitials(rep.name);
                      return (
                        <Avatar
                          key={rep.id}
                          as={Link}
                          to={repHref(rep.id)}
                          name={rep.name}
                          initials={initials}
                          alt={`${initials}, ${rep.name}`}
                          size="24x24"
                        />
                      );
                    })}
                  </Avatars>
                </Table.Td>
                <Table.Td isVcentered textAlign="right" displayMobile="none">
                  {t.accounts}
                </Table.Td>
                <Table.Td isVcentered textAlign="right" textWeight="semibold">
                  {money(t.booked)}
                </Table.Td>
                <Table.Td isVcentered textAlign="right" displayMobile="none">
                  <Span textColor="grey">{money(t.target)}</Span>
                </Table.Td>
                <Table.Td isVcentered textAlign="right" pr="5">
                  <Span
                    textColor={t.growth >= 0 ? 'success' : 'danger'}
                    colorShade="bold"
                    textWeight="semibold"
                  >
                    {/* The arrow says which way, for a screen reader too. */}
                    <Icon
                      name={t.growth >= 0 ? 'arrow-up' : 'arrow-down'}
                      size="small"
                      aria-label={t.growth >= 0 ? 'Up' : 'Down'}
                      role="img"
                    />
                    {Math.abs(t.growth * 100).toFixed(1)}%
                  </Span>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </SectionBox>
    </>
  );
}
