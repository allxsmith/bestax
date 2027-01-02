import ContactForm from '../../templates/_blocks/contact-form/preview/App';
import InquiryForm from '../../templates/_blocks/inquiry-form/preview/App';
import BookingForm from '../../templates/_blocks/booking-form/preview/App';
import ReservationForm from '../../templates/_blocks/reservation-form/preview/App';
import DonationForm from '../../templates/_blocks/donation-form/preview/App';
import StepForm from '../../templates/_blocks/step-form/preview/App';
import TestCardField from '../../templates/_blocks/test-card-field/preview/App';
import { kit } from 'kit';
import { drop, say, screen } from './_screens';
// Each screen is a block's own demo, as bestax.io/templates/blocks shows it. Where the demo talks about the block, the screen says what a site would say.
export default kit({
  name: 'PatternsForms',
  group: 'Patterns',
  page: 'Forms and booking',
  sets: [],
  screens: [
    screen('Contact form', () => <ContactForm />),
    screen('Inquiry form parts', () => <InquiryForm />),
    screen('Booking form', () => <BookingForm />, {
      act: say({
        'Nervous about visits, a sore spot, access needs...':
          'Your hair today, allergies, access needs...',
      }),
    }),
    screen('Reservation form', () => <ReservationForm />),
    screen('Donation form', () => <DonationForm />, {
      act: say(
        {
          'Demo only. No payment is taken.':
            'Every gift is doubled this month.',
          'The card takes test numbers, and nothing you type here leaves your browser.':
            'The Millbrook Fund matches what you give until December 31.',
          'Nothing is charged.': 'Give by December 31.',
          'A demo: the fields start with test values, and no card is charged.':
            'Your card is charged when you press the button, and not before.',
          'Test values': 'Secure',
          'fa-flask': 'fa-gift,fa-lock,fa-gift',
        },
        async h => {
          for (const i of [...h.querySelectorAll('label')]
            .filter(l =>
              /^(Card number|Expires|Security code)/.test(l.textContent!)
            )
            .map(l => (l as HTMLLabelElement).control as HTMLInputElement)) {
            Object.getOwnPropertyDescriptor(
              HTMLInputElement.prototype,
              'value'
            )!.set!.call(i, '');
            i.dispatchEvent(new Event('input', { bubbles: true }));
          }
          await new Promise(r => setTimeout(r, 300));
          drop(h, 'Test numbers', '.box');
        }
      ),
    }),
    screen('Step form', () => <StepForm />),
    screen('Test card field', () => <TestCardField />),
  ],
});
