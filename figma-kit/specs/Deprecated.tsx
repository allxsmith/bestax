import { kit } from 'kit';
import { List, Page, Section } from '../specs/pages/page';
export default kit({
  name: 'Deprecated',
  group: 'Kit',
  page: '--- DEPRECATED ---',
  sets: [],
  screens: [
    {
      name: 'Deprecated',
      width: 1440,
      dark: false,
      render: () => (
        <Page
          group="bestax design kit"
          title="Deprecated"
          summary="Retired components move to this page. They are not deleted, so designs that already use them keep working."
        >
          <Section title="When a component moves here">
            <List
              items={[
                'The Changelog says which one moved, why, and what to use instead.',
                'Instances in your files stay as they are. Nothing breaks.',
                'Swap them for the replacement when you next work on that screen.',
                "Don't use a component from this page in a new design.",
              ]}
            />
          </Section>
          <Section
            title="Here now"
            note="Nothing. No component has been retired yet."
          />
        </Page>
      ),
    },
  ],
});
