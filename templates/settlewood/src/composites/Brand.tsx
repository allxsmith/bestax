import { Icon, Span } from '@allxsmith/bestax-bulma';
import { STORE } from '../data';

export function Brand() {
  return (
    <Span display="inline-flex" alignItems="center" className="brand">
      <Span className="brand-mark" bgColor="primary" textColor="white">
        <Icon name="couch" />
      </Span>
      <Span textSize="4" textWeight="bold">
        {STORE.name}
      </Span>
    </Span>
  );
}
