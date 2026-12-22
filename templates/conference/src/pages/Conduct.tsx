import { Fragment } from 'react';
import {
  Box,
  Column,
  Columns,
  Content,
  IconText,
  Link,
  Message,
  Paragraph,
  TableOfContents,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { PageHead } from '../composites/PageHead';
import { CONDUCT } from '../content';

export function Conduct() {
  return (
    <>
      <PageHead
        crumbs={[['Code of conduct']]}
        title="Code of conduct"
        text="Glasspier is for everyone. This is how we keep it that way, and what to do if something goes wrong."
      />
      <Band>
        <Columns isDesktop gap="6">
          <Column size="3" visibilityTouch="hidden">
            <TableOfContents
              isSticky
              offset={96}
              items={CONDUCT.map(({ id, title }) => ({ id, label: title }))}
            />
          </Column>
          <Column>
            <Content size="medium">
              {CONDUCT.map(section => (
                <Fragment key={section.id}>
                  <h2 id={section.id}>{section.title}</h2>
                  {section.text && <p>{section.text}</p>}
                  {section.points && (
                    <ul>
                      {section.points.map(point => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  )}
                </Fragment>
              ))}
            </Content>
          </Column>
          <Column size="3">
            <Message color="warning" title="Need help now?">
              Find anyone in an orange lanyard, or call or text the conduct
              team, day or night during the event.
            </Message>
            <Box>
              <Paragraph
                textSize="7"
                textWeight="semibold"
                textColor="grey"
                textTransform="uppercase"
                mb="3"
              >
                Conduct team
              </Paragraph>
              <IconText
                iconProps={{ name: 'phone', textColor: 'grey' }}
                display="flex"
                flexWrap="nowrap"
                mb="3"
              >
                <Link href="tel:+15550142">+1 555 0142</Link>
              </IconText>
              <IconText
                iconProps={{ name: 'envelope', textColor: 'grey' }}
                display="flex"
                flexWrap="nowrap"
                mb="3"
              >
                <Link href="mailto:conduct@glasspier.example">
                  conduct@glasspier.example
                </Link>
              </IconText>
              <IconText
                flexWrap="nowrap"
                display="flex"
                gap="1"
                iconProps={{ name: 'location-dot', textColor: 'grey' }}
              >
                Help desk, by the main doors
              </IconText>
            </Box>
          </Column>
        </Columns>
      </Band>
    </>
  );
}
