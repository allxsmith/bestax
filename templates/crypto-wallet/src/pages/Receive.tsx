import { Address } from '../composites/Address.tsx';
import { PageHead } from '../composites/PageHead.tsx';

export const Receive = () => (
  <>
    <PageHead title="Receive" hasBack>
      Give this to whoever is paying you.
    </PageHead>
    <Address />
  </>
);
