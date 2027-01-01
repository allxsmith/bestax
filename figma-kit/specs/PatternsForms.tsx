import ContactForm from '../../templates/_blocks/contact-form/preview/App';
import InquiryForm from '../../templates/_blocks/inquiry-form/preview/App';
import BookingForm from '../../templates/_blocks/booking-form/preview/App';
import ReservationForm from '../../templates/_blocks/reservation-form/preview/App';
import DonationForm from '../../templates/_blocks/donation-form/preview/App';
import StepForm from '../../templates/_blocks/step-form/preview/App';
import TestCardField from '../../templates/_blocks/test-card-field/preview/App';
import { kit } from 'kit';
import { screen } from './_screens';
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsForms', group: 'Patterns', page: 'Forms and booking', sets: [],
  screens: [
    screen("Contact form", () => <ContactForm />),
    screen("Inquiry form parts", () => <InquiryForm />),
    screen("Booking form", () => <BookingForm />),
    screen("Reservation form", () => <ReservationForm />),
    screen("Donation form", () => <DonationForm />),
    screen("Step form", () => <StepForm />),
    screen("Test card field", () => <TestCardField />),
  ],
});
