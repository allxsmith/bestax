import {
  Box,
  Column,
  Columns,
  CopyButton,
  Flex,
  Span,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { ContactForm } from '../blocks/contact-form';
import { IconTile } from '../blocks/marketing-kit';
import { useTitle } from '../composites/useTitle';
import { BAND } from '../content';

const ADDRESSES = [
  { icon: 'calendar-check', label: 'Booking', address: BAND.booking },
  { icon: 'newspaper', label: 'Press', address: BAND.press },
];

export function Booking() {
  useTitle('Booking and press');
  return (
    <>
      <Title as="h1" textSize="2" textWeight="bold" textAlign="centered" mb="2">
        Booking and press
      </Title>
      <SubTitle as="p" textSize="5" textAlign="centered" mb="5">
        Festivals, venues, sessions and interviews. We answer within a week.
      </SubTitle>
      <Columns>
        {ADDRESSES.map(({ icon, label, address }) => (
          <Column key={label}>
            <Box p="4">
              <Flex alignItems="center" gap="3">
                <Span visibilityMobile="hidden">
                  <IconTile name={icon} />
                </Span>
                <Span flexGrow="1" className="address">
                  <Span display="block" textSize="7">
                    {label}
                  </Span>
                  <Span display="block" textSize="7" textWeight="semibold">
                    {/* A line can break after the @, not inside a word. */}
                    {address.split('@')[0]}@<wbr />
                    {address.split('@')[1]}
                  </Span>
                </Span>
                <CopyButton
                  value={address}
                  size="small"
                  showLabel={false}
                  labels={{ copy: `Copy the ${label.toLowerCase()} address` }}
                />
              </Flex>
            </Box>
          </Column>
        ))}
      </Columns>
      {/* Nothing is sent: hand the values to your own server in `onSend`. */}
      <ContactForm
        topic={{
          label: 'It’s about',
          style: 'segmented',
          options: [
            { value: 'show', icon: 'music', title: 'A show' },
            { value: 'press', icon: 'newspaper', title: 'Press' },
            { value: 'other', icon: 'comment', title: 'Other' },
          ],
        }}
        initial={{ topic: 'show' }}
        fields={[
          {
            name: 'date',
            label: 'Date',
            kind: 'date',
            icon: 'calendar',
            required: ['show'],
            notPast: true,
          },
          {
            name: 'town',
            label: 'Town or city',
            kind: 'text',
            icon: 'location-dot',
            required: ['show'],
          },
        ]}
        labels={{ name: 'Name', message: 'Tell us about it' }}
        wording={{
          name: 'Tell us your name.',
          email: 'We need an address to answer you.',
          date: 'Pick a day from today on.',
          town: 'Tell us where it is.',
          message: 'A sentence or two is plenty.',
        }}
        submit={{ label: 'Send', icon: 'paper-plane' }}
        onSend={() => new Promise(done => setTimeout(done, 700))}
        sent={{
          title: ({ name }) =>
            `Thanks, ${name.trim().split(/\s+/)[0]}. Got it.`,
          text: ({ topic }) =>
            topic === 'show'
              ? 'We’ll check the date against the tour and write back within a week.'
              : 'We’ll write back within a week.',
          action: { label: 'Back to the links', icon: 'arrow-left', to: '/' },
        }}
      />
    </>
  );
}
