import { useNavigate } from 'react-router';
import { Button } from '@allxsmith/bestax-bulma';
import { sendOrder, type Tab } from '../lunch';
import { say } from './Notice';

/** What stands between a bill and its money: something not in the kitchen. */
export function Unsent({ tab }: { tab: Tab }) {
  const navigate = useNavigate();
  if (!tab.draft.length) return null;
  return (
    <div className="unsent">
      <p>
        Some of this isn’t in the kitchen yet. Send it, then take the money.
      </p>
      <Button
        onClick={() => {
          if (sendOrder(tab.place)) {
            say(`${tab.name} is in the kitchen.`);
            return;
          }
          say('Something on it has run out, so nothing is sent.');
          void navigate(`/till/${tab.place}`);
        }}
      >
        Send it now
      </Button>
    </div>
  );
}
