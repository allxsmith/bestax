import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import {
  Block,
  Column,
  Columns,
  Container,
  Icon,
  Menu,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { Callout, DocHeading, OnThisPage } from '../blocks/doc-parts';
import { Fees } from '../composites/Fees';
import { DOCUMENTS } from '../data/legal';

export function legalLoader({ params }: LoaderFunctionArgs) {
  const found = DOCUMENTS.find(({ slug }) => slug === params.document);
  if (!found) throw new Response('Not found', { status: 404 });
  return found;
}

/** One of the bank's own legal pages, beside the others. */
export function Legal() {
  const { slug, title, updated, intro, sections } =
    useLoaderData<typeof legalLoader>();
  return (
    <Section>
      <Container>
        <Columns gap="6">
          <Column sizeDesktop="3" displayTouch="none">
            <Menu aria-label="Legal pages">
              <Menu.Label>Legal</Menu.Label>
              <Menu.List>
                {DOCUMENTS.map(document => (
                  <Menu.Item
                    key={document.slug}
                    as={Link}
                    to={`/legal/${document.slug}`}
                    active={document.slug === slug}
                    aria-current={document.slug === slug ? 'page' : undefined}
                  >
                    {document.title}
                  </Menu.Item>
                ))}
              </Menu.List>
            </Menu>
          </Column>
          <Column sizeDesktop="6">
            <Title as="h1" textSize="2">
              {title}
            </Title>
            <Paragraph textSize="5" mb="2">
              {intro}
            </Paragraph>
            <Paragraph textSize="7" textColor="grey" mb="5">
              In force from {updated}
            </Paragraph>
            <Callout kind="warning" title="A sample, not a contract">
              Written for the demo. It binds no one and isn&apos;t legal advice,
              so put your own in its place.
            </Callout>
            {sections.map(section => (
              <Block key={section.id}>
                <DocHeading id={section.id}>{section.title}</DocHeading>
                {section.text?.map(paragraph => (
                  <Paragraph key={paragraph} mb="3">
                    {paragraph}
                  </Paragraph>
                ))}
                {section.points?.map(point => (
                  <Block key={point} display="flex" mb="2">
                    <Icon name="check" textColor="primary" mr="2" />
                    {point}
                  </Block>
                ))}
                {section.list && <Fees fees={section.list} />}
              </Block>
            ))}
          </Column>
          <Column sizeDesktop="3" displayTouch="none">
            <OnThisPage
              key={slug}
              items={sections.map(({ id, title: label }) => ({ id, label }))}
            />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
