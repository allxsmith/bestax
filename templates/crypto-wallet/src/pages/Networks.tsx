import {
  Box,
  Icon,
  Notification,
  Paragraph,
  Switch,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { PageHead } from '../composites/PageHead.tsx';
import { Row } from '../composites/Row.tsx';
import { useWork } from '../composites/useWork.ts';
import { coins } from '../format.ts';
import { usePurse } from '../purse.tsx';
import { homeOf } from '../site.ts';
import type { Network } from '../wallet/types.ts';

export function Networks() {
  const { account, holdings, networks, reload, wallet } = usePurse();
  const { problem, run, running } = useWork();
  const home = homeOf(account, networks);

  const words = ({ id, fee, answersIn, isPractice, on }: Network) => {
    const count = holdings.filter(({ network }) => network === id).length;
    return [
      isPractice && 'Coins here are worth nothing, for trying things out',
      !isPractice && on && `${count} ${count === 1 ? 'coin' : 'coins'}`,
      !isPractice && !on && 'Switched off',
      !isPractice && fee && `Fees about ${coins(fee.amount, fee.symbol)}`,
      on && answersIn !== undefined && `Answering in ${answersIn} s`,
    ]
      .filter(Boolean)
      .join('. ');
  };

  return (
    <>
      <PageHead title="Networks">
        A coin lives on one network, and a payment can’t cross to another.
      </PageHead>
      {problem && (
        <Notification color="danger" role="alert">
          {problem}
        </Notification>
      )}
      <Box p="0" className="rows">
        <UnorderedList>
          {networks.map(network => (
            <Row
              key={network.id}
              icon="circle-nodes"
              title={network.name}
              actions={
                <>
                  {network === home && (
                    <PaleTag color="primary" isRounded>
                      <Icon name="check" size="small" /> In use
                    </PaleTag>
                  )}
                  <Switch
                    color="primary"
                    checked={network.on}
                    disabled={Boolean(running)}
                    aria-label={network.name}
                    onChange={() =>
                      void run(network.id, async () => {
                        await wallet.setNetwork(network.id, !network.on);
                        await reload();
                      })
                    }
                  />
                </>
              }
            >
              {words(network)}
            </Row>
          ))}
        </UnorderedList>
      </Box>
      <Paragraph className="is-quiet">
        Switch one off and its coins don’t show. They stay where they are, and
        so do the limits you gave sites there.
      </Paragraph>
    </>
  );
}
