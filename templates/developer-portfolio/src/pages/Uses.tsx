import {
  Column,
  Columns,
  Container,
  DescriptionList,
  Flex,
  Kbd,
  Section,
} from '@allxsmith/bestax-bulma';
import { SectionBox } from '../blocks/section-box';
import { PageBand } from '../composites/PageBand';
import { useTitle } from '../composites/useTitle';
import { SHORTCUTS, USES } from '../content';

export function Uses() {
  useTitle('Uses');
  return (
    <>
      <PageBand
        icon="toolbox"
        path="~/uses"
        title="Uses"
        text="What’s on my desk and in my editor, for everyone who asks. Updated December 2026."
      />
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column sizeDesktop="8">
              {USES.map(({ icon, title, items }) => (
                <SectionBox mb="5" key={title} icon={icon} title={title}>
                  <DescriptionList hasDividers>
                    {items.map(([label, value]) => (
                      <DescriptionList.Item
                        key={label}
                        label={label}
                        value={value}
                      />
                    ))}
                  </DescriptionList>
                </SectionBox>
              ))}
            </Column>
            <Column>
              <SectionBox
                mb="5"
                icon="keyboard"
                title="Shortcuts I’d miss most"
              >
                {SHORTCUTS.map(({ label, keys }) => (
                  <Flex
                    key={label}
                    justifyContent="space-between"
                    alignItems="center"
                    flexWrap="wrap"
                    gap="2"
                    mb="3"
                  >
                    <span>{label}</span>
                    <Kbd.Group>
                      {keys.map(key => (
                        <Kbd key={key}>{key}</Kbd>
                      ))}
                    </Kbd.Group>
                  </Flex>
                ))}
              </SectionBox>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
