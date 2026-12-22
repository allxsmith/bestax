import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Icon,
  Paragraph,
  Span,
  Steps,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { DocList } from '../blocks/doc-list';
import { saveFile } from '../blocks/file-save';
import { SectionBox } from '../blocks/section-box';
import { crmApi, money } from '../api';
import { STAGE, STAGES, TEAM, TODAY, type Deal } from '../data/seed';
import { daysBetween, shortDay } from '../dates';
import { AddTask } from '../composites/AddForms';
import { Crumbs, Gone } from '../composites/Record';
import { StageTag } from '../composites/Tags';
import { TaskList } from '../composites/TaskList';
import { Trail } from '../composites/Trail';
import { useCrm } from '../composites/useCrm';
import { useSend } from '../composites/useSend';

const inDays = (days: number) => `${days} ${days === 1 ? 'day' : 'days'}`;

/** The papers a deal has by its stage, each written when it's downloaded. */
function useFiles(deal: Deal | undefined) {
  const { companyName } = useCrm();
  if (!deal) return [];
  const at = STAGES.indexOf(deal.stage);
  const papers = [
    { from: 1, name: 'Discovery notes' },
    { from: 2, name: 'Proposal' },
    { from: 3, name: 'Statement of work' },
  ].filter(paper => at >= paper.from);
  return papers.map(({ name }) => ({
    name,
    meta: 'Text file',
    kind: 'doc' as const,
    onOpen: () =>
      saveFile(
        `${deal.id}-${name.toLowerCase().replaceAll(' ', '-')}.txt`,
        `${name}\n${deal.name}, for ${companyName(deal.company)}\n${deal.service}, ${money(deal.value)}\n`,
        'text/plain'
      ),
  }));
}

export function DealPage() {
  const { id } = useParams();
  const crm = useCrm();
  const [send, problem] = useSend();
  const [adding, setAdding] = useState(false);
  const deal = crm.deals.find(d => d.id === id);
  const files = useFiles(deal);
  if (!deal)
    return <Gone what="deal" to="/app/pipeline" back="See the pipeline" />;
  const odds = deal.lost ? 0 : STAGE[deal.stage].odds;
  const signed = deal.stage === 'Signed' && !deal.lost;
  const people = crm.contacts.filter(c => c.company === deal.company);
  const tasks = crm.tasks.filter(t => t.deal === deal.id);
  const company = crm.companyName(deal.company);
  const figures: [string, string][] = [
    ['Value', money(deal.value)],
    ['Odds', `${Math.round(odds * 100)}%`],
    ['Weighted', money(deal.value * odds)],
    [signed ? 'Signed' : 'Expected close', shortDay(deal.close)],
    ['In this stage', inDays(daysBetween(deal.since, TODAY))],
  ];
  return (
    <>
      <Crumbs to="/app/pipeline" parent="Pipeline">
        {deal.name}
      </Crumbs>
      <Box mb="5">
        <Flex
          justifyContent="space-between"
          alignItems="flex-start"
          flexWrap="wrap"
          gap="4"
          mb="5"
        >
          <Flex alignItems="center" gap="4" className="shrinks">
            <Avatar name={company} size={52} shape="rounded" aria-hidden />
            <Block mb="0" className="shrinks">
              <Flex alignItems="center" flexWrap="wrap" gap="2" mb="1">
                <Title as="h1" textSize="4" mb="0">
                  {deal.name}
                </Title>
                <StageTag stage={deal.stage} lost={deal.lost} />
              </Flex>
              <Paragraph>
                <Link to={`/app/contacts?company=${deal.company}`}>
                  {company}
                </Link>
                {` · ${deal.service} · ${crm.person(deal.owner)}`}
              </Paragraph>
            </Block>
          </Flex>
          {!signed && (
            <Flex flexWrap="wrap" gap="2">
              {deal.lost ? (
                <Button
                  onClick={() =>
                    void send(() => crmApi.moveDeal(deal.id, deal.stage))
                  }
                >
                  <Icon name="rotate-left" />
                  <Span>Open it again</Span>
                </Button>
              ) : (
                <>
                  <Button
                    onClick={() => void send(() => crmApi.loseDeal(deal.id))}
                  >
                    <Icon name="circle-xmark" />
                    <Span>Mark as lost</Span>
                  </Button>
                  <Button
                    color="primary"
                    onClick={() =>
                      void send(() => crmApi.moveDeal(deal.id, 'Signed'))
                    }
                  >
                    <Icon name="file-signature" />
                    <Span>Mark as signed</Span>
                  </Button>
                </>
              )}
            </Flex>
          )}
        </Flex>
        <Steps
          aria-label="The deal’s stages"
          value={STAGES.indexOf(deal.stage)}
          size="small"
          mobileMode="compact"
          items={STAGES.map((label, k) => ({
            label,
            isCompleted: k < STAGES.indexOf(deal.stage) || signed,
          }))}
          mb="5"
        />
        <DescriptionList aria-label="Figures">
          <Columns isMultiline isMobile mb="0">
            {figures.map(([label, value]) => (
              <Column key={label} sizeMobile="half" sizeTablet="one-fifth">
                <DescriptionList.Item label={label} value={value} />
              </Column>
            ))}
          </Columns>
        </DescriptionList>
      </Box>
      <Columns isDesktop>
        <Column sizeDesktop="two-thirds">
          <SectionBox
            icon="list-check"
            title="Next steps"
            note={`${tasks.filter(t => !t.done).length} open`}
            flush
            mb="5"
            actions={
              <Button size="small" onClick={() => setAdding(true)}>
                <Icon name="plus" />
                <Span>Add a task</Span>
              </Button>
            }
          >
            {tasks.length ? (
              <TaskList
                tasks={tasks}
                label="Next steps"
                withOwner
                about={false}
              />
            ) : (
              <Paragraph px="5" pb="5">
                No next step yet. Add one, so the deal keeps moving.
              </Paragraph>
            )}
          </SectionBox>
          <Trail
            title="Activity"
            activities={crm.activities.filter(a => a.deal === deal.id)}
          />
        </Column>
        <Column>
          <SectionBox icon="circle-info" title="Details" mb="5">
            <DescriptionList>
              <DescriptionList.Item
                label="Owner"
                value={crm.person(deal.owner)}
              />
              <DescriptionList.Item label="Service" value={deal.service} />
              <DescriptionList.Item
                label="Source"
                value={people[0]?.source ?? 'Not set'}
              />
              <DescriptionList.Item
                label="Created"
                value={shortDay(deal.created)}
              />
            </DescriptionList>
          </SectionBox>
          <SectionBox
            icon="users"
            title="People"
            note={`${people.length} at ${company}`}
            flush
            mb="5"
          >
            <ul role="list" aria-label={`People at ${company}`}>
              {people.map(p => (
                <Flex
                  as="li"
                  key={p.id}
                  alignItems="center"
                  gap="3"
                  px="5"
                  py="3"
                  className="ruled-row"
                >
                  <Avatar
                    name={p.name}
                    size={32}
                    color={TEAM[p.owner].color}
                    aria-hidden
                  />
                  <Block mb="0" flexGrow="1" className="shrinks">
                    <Link to={`/app/contacts/${p.id}`}>{p.name}</Link>
                    <Paragraph textSize="7">{p.role}</Paragraph>
                  </Block>
                  {p.part && <Tag isRounded>{p.part}</Tag>}
                </Flex>
              ))}
            </ul>
          </SectionBox>
          {files.length > 0 && (
            <SectionBox icon="paperclip" title="Files">
              <DocList documents={files} label="Files" surface="bare" />
            </SectionBox>
          )}
        </Column>
      </Columns>
      <AddTask
        open={adding}
        onClose={() => setAdding(false)}
        about={{ company: deal.company, deal: deal.id, contact: people[0]?.id }}
      />
      {problem}
    </>
  );
}
