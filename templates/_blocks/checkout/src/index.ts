/**
 * A demo store's checkout: the state of the form (`useCheckout`), the parts
 * that draw it, the parts of the confirmation, and a mock that takes the
 * order. No real card can be typed and nothing is charged.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './checkout.css';

export * from './types';
export * from './useCheckout';
export * from './form';
export * from './order';
export * from './mock';
export { US_REGIONS, type Region } from './regions';
