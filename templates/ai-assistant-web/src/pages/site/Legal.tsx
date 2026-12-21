import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  Affix,
  Breadcrumb,
  Button,
  Column,
  Columns,
  Content,
  Icon,
  ListItem,
  Message,
  OrderedList,
  Paragraph,
  TableOfContents,
  Tabs,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../../blocks/marketing-kit';
import { LEGAL } from '../../site/content.ts';

export function Legal() {
  // A link to a section opens the document that holds it.
  const { hash } = useLocation();
  const [shown, setShown] = useState(() =>
    Math.max(
      0,
      LEGAL.findIndex(each => hash.slice(1).startsWith(`${each.id}-`))
    )
  );
  const doc = LEGAL[shown];
  return (
    <Band>
      <Breadcrumb aria-label="Where this page sits" size="small">
        <li>
          <Link to="/">Skimstone</Link>
        </li>
        <li>
          <Link to="/legal">Terms and privacy</Link>
        </li>
        <li className="is-active">
          <a href="#document" aria-current="page">
            {doc.title}
          </a>
        </li>
      </Breadcrumb>
      <Tabs value={shown} onChange={setShown} aria-label="Documents">
        <Tabs.List>
          {LEGAL.map((each, k) => (
            <Tabs.Tab key={each.id} index={k}>
              {each.title}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Content>
          {LEGAL.map((each, k) => (
            <Tabs.Content.Item key={each.id} index={k}>
              {/* Only the document on show is drawn, so each heading's id is on the page once. */}
              {k === shown && (
                <Columns gap="6">
                  <Column size="one-quarter" displayMobile="none">
                    <TableOfContents
                      isSticky
                      offset={80}
                      items={each.sections.map(section => ({
                        id: `${each.id}-${section.id}`,
                        label: section.title,
                      }))}
                    />
                  </Column>
                  <Column>
                    <Content>
                      <Title as="h1" id="document" textSize="2">
                        {each.title}
                      </Title>
                      <Paragraph textColor="grey">
                        Last updated {each.updated}
                      </Paragraph>
                      <Message
                        color="warning"
                        title="Not a real legal document"
                      >
                        Sample words so the page has shape. Have a lawyer write
                        yours.
                      </Message>
                      {each.sections.map((section, n) => (
                        <section key={section.id}>
                          <Title
                            as="h2"
                            id={`${each.id}-${section.id}`}
                            textSize="4"
                            mt="5"
                            style={{ scrollMarginTop: '5rem' }}
                          >
                            {n + 1}. {section.title}
                          </Title>
                          <Paragraph>{section.text}</Paragraph>
                          {section.list && (
                            <OrderedList>
                              {section.list.map(item => (
                                <ListItem key={item}>{item}</ListItem>
                              ))}
                            </OrderedList>
                          )}
                        </section>
                      ))}
                    </Content>
                  </Column>
                </Columns>
              )}
            </Tabs.Content.Item>
          ))}
        </Tabs.Content>
      </Tabs>
      <Affix position="bottom-left">
        <Button
          size="small"
          isRounded
          onClick={() => document.getElementById('main')?.scrollIntoView()}
        >
          <Icon name="arrow-up" />
          <span>Top of the page</span>
        </Button>
      </Affix>
    </Band>
  );
}
