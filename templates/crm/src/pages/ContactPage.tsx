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
  IconButton,
  Paragraph,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { SectionBox } from '../blocks/section-box';
import { shortMoney } from '../api';
import { TEAM } from '../data/seed';
import { shortDay } from '../dates';
import { AddTask } from '../composites/AddForms';
import { Composer } from '../composites/Composer';
import { Crumbs, Gone } from '../composites/Record';
import { Email, RelationshipTag, StageTag } from '../composites/Tags';
import { TaskList } from '../composites/TaskList';
import { Trail } from '../composites/Trail';
import { isOpen, total, useCrm } from '../composites/useCrm';

export function ContactPage() {
  const { id } = useParams();
  const crm = useCrm();
  const [adding, setAdding] = useState(false);
  const contact = crm.contact(id);
  if (!contact)
    return <Gone what="contact" to="/app/contacts" back="See every contact" />;
  const company = crm.companies.find(c => c.id === contact.company);
  const deals = crm.deals.filter(d => d.company === contact.company && !d.lost);
  const tasks = crm.tasks.filter(t => t.contact === contact.id);
  const first = contact.name.split(' ')[0];
  return (
    <>
      <Crumbs to="/app/contacts" parent="Contacts">
        {contact.name}
      </Crumbs>
      <Box mb="5">
        <Flex
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          gap="3"
        >
          <Flex alignItems="center" gap="3" className="shrinks">
            <Avatar
              name={contact.name}
              size={60}
              color={TEAM[contact.owner].color}
              aria-hidden
            />
            <Block mb="0" className="shrinks">
              <Flex alignItems="center" flexWrap="wrap" gap="1" mb="1">
                <Title as="h1" textSize="4" mb="0">
                  {contact.name}
                </Title>
                <RelationshipTag is={contact.relationship} />
                {contact.part && <Tag isRounded>{contact.part}</Tag>}
              </Flex>
              <Paragraph>
                {contact.role} at{' '}
                <Link to={`/app/contacts?company=${contact.company}`}>
                  {company?.name}
                </Link>
                {company && `, ${company.city}`}
              </Paragraph>
            </Block>
          </Flex>
          <Flex gap="1">
            <IconButton
              as="a"
              href={`mailto:${contact.email}`}
              icon="envelope"
              aria-label={`Email ${first}`}
            />
            {contact.phone && (
              <IconButton
                as="a"
                href={`tel:${contact.phone.replace(/\D/g, '')}`}
                icon="phone"
                aria-label={`Call ${first}`}
              />
            )}
          </Flex>
        </Flex>
      </Box>
      <Columns isDesktop>
        <Column sizeDesktop="two-thirds">
          <Composer key={contact.id} contact={contact} />
          <Trail
            title="Timeline"
            activities={crm.activities.filter(a => a.contact === contact.id)}
          />
        </Column>
        <Column>
          <SectionBox icon="id-card" title="About" mb="5">
            <DescriptionList>
              <DescriptionList.Item
                label="Email"
                value={
                  <a className="shrinks" href={`mailto:${contact.email}`}>
                    <Email address={contact.email} />
                  </a>
                }
              />
              <DescriptionList.Item
                label="Phone"
                value={contact.phone || 'Not given'}
              />
              <DescriptionList.Item
                label="Owner"
                value={crm.person(contact.owner)}
              />
              <DescriptionList.Item label="Source" value={contact.source} />
            </DescriptionList>
          </SectionBox>
          <SectionBox
            icon="table-columns"
            title="Deals"
            note={`${shortMoney(total(deals.filter(isOpen)))} open`}
            flush
            mb="5"
          >
            <ul role="list" aria-label="Deals">
              {deals.map(d => (
                <li key={d.id} className="ruled-row">
                  <Block px="5" py="3" mb="0">
                    <Flex justifyContent="space-between" gap="1" mb="1">
                      <Link to={`/app/pipeline/${d.id}`}>{d.name}</Link>
                      <Strong>{shortMoney(d.value)}</Strong>
                    </Flex>
                    <Flex
                      justifyContent="space-between"
                      alignItems="center"
                      gap="1"
                    >
                      <StageTag stage={d.stage} />
                      <Span textSize="7">
                        {isOpen(d) ? 'Closes' : 'Signed'} {shortDay(d.close)}
                      </Span>
                    </Flex>
                  </Block>
                </li>
              ))}
            </ul>
            {!deals.length && (
              <Paragraph px="5" pb="5">
                No deals yet.
              </Paragraph>
            )}
          </SectionBox>
          <SectionBox
            icon="list-check"
            title="Tasks"
            flush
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
                label={`Tasks about ${contact.name}`}
                about={false}
              />
            ) : (
              <Paragraph px="5" pb="5">
                Nothing to follow up.
              </Paragraph>
            )}
          </SectionBox>
        </Column>
      </Columns>
      <AddTask
        open={adding}
        onClose={() => setAdding(false)}
        about={{ company: contact.company, contact: contact.id }}
      />
    </>
  );
}
