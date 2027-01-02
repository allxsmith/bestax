import { useRef, useState } from 'react';
import {
  Link as RouterLink,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router';
import { Button } from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead.tsx';
import { SendFields } from '../composites/SendFields.tsx';
import { SendSlip } from '../composites/SendSlip.tsx';
import { Sent } from '../composites/Sent.tsx';
import { useSend, type Start } from '../composites/useSend.ts';
import { usePurse } from '../purse.tsx';
import type { Move } from '../wallet/types.ts';

function Payment({ start, onAgain }: { start: Start; onAgain: () => void }) {
  const navigate = useNavigate();
  const sending = useSend(start);
  const [sent, setSent] = useState<Move>();
  const slipRef = useRef<HTMLDivElement>(null);

  if (sent)
    return (
      <Sent move={sent}>
        <Button as={RouterLink} to="/activity" color="primary">
          See it in Activity
        </Button>
        <Button onClick={onAgain}>Send something else</Button>
      </Sent>
    );
  return (
    <>
      <PageHead title="Send" hasBack>
        Fill it in here, and read on the slip what will happen. Nothing goes
        until you press Send it.
      </PageHead>
      <div className="send">
        <SendFields
          sending={sending}
          // Enter takes you to the slip, and never sends.
          onDone={() => slipRef.current?.focus()}
        />
        <div ref={slipRef} tabIndex={-1} className="send-slip">
          <SendSlip
            sending={sending}
            onSent={setSent}
            onBack={() => void navigate('/')}
          />
        </div>
      </div>
    </>
  );
}

/** One visit to the page, and every payment made on it. */
function Visit() {
  const { people } = usePurse();
  const { to = '', amount, symbol } = useParams();
  const [round, setRound] = useState(0);
  const start =
    round === 0
      ? {
          to: people.find(({ id }) => id === to)?.address ?? to,
          amount,
          symbol,
        }
      : {};
  return (
    <Payment key={round} start={start} onAgain={() => setRound(round + 1)} />
  );
}

/** Each link here starts over, even one to the same address. */
export function Send() {
  const { account } = usePurse();
  const { key } = useLocation();
  return <Visit key={`${account.id}/${key}`} />;
}
