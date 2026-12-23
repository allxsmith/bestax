import { Toast } from '@allxsmith/bestax-bulma';

/** Why the demo couldn't be reset, over the page, since its menu has closed. */
export const ResetFailed = ({ why }: { why?: string }) =>
  why ? (
    <Toast
      type="danger"
      position="bottom-center"
      duration={6000}
      message={`The demo wasn't reset. ${why}`}
    />
  ) : null;
