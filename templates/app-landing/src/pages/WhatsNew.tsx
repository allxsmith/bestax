import { Column, Columns, Container, Section } from '@allxsmith/bestax-bulma';
import { Changelog } from '../blocks/changelog';
import { Callout } from '../composites/Callout';
import { PageHead } from '../composites/PageHead';
import { RELEASES } from '../content';

export function WhatsNew() {
  const [latest, ...older] = RELEASES;
  return (
    <>
      <PageHead
        icon="wand-magic-sparkles"
        eyebrow="What’s new"
        title="Every update, in plain words"
        text="New releases land every couple of months. Here is what changed, newest first."
      />
      <Section>
        <Container>
          <Columns isCentered>
            <Column sizeDesktop="10">
              <Changelog
                releases={[
                  {
                    ...latest,
                    children: (
                      <Callout icon="circle-info">
                        Update from the App Store or Google Play.{' '}
                        {latest.version} needs iOS 17 or Android 10.
                      </Callout>
                    ),
                  },
                  ...older,
                ]}
              />
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
