import { useState } from 'react';
import {
  Box,
  Button,
  Buttons,
  CopyButton,
  Paragraph,
  QRCode,
  Strong,
} from '@allxsmith/bestax-bulma';
import { usePurse } from '../purse.tsx';

/** Your address on one network, as a code to scan and as text to copy. */
export function Address({ isTight = false }: { isTight?: boolean }) {
  const { account, networks } = usePurse();
  const all = networks.filter(({ id, on }) => on && account.addresses[id]);
  const [picked, setPicked] = useState<string>();
  const network = all.find(({ id }) => id === picked) ?? all[0];
  if (!network)
    return (
      <Paragraph>
        {account.name} has no address on a network that is switched on.
      </Paragraph>
    );
  const address = account.addresses[network.id];
  return (
    <div className={isTight ? 'address is-tight' : 'address'}>
      <Box className="code">
        <QRCode
          value={address}
          size={isTight ? 208 : 284}
          label={`Your ${network.name} address, as a code to scan`}
        />
      </Box>
      <div>
        <Strong>Your {network.name} address</Strong>
        {/* In groups to read aloud, and whole for a screen reader. */}
        <span className="is-sr-only">{address}</span>
        <div className="groups" aria-hidden>
          {address.split('-').map((group, index) => (
            <span key={index} className="is-mono">
              {group}
            </span>
          ))}
        </div>
        <Buttons>
          <CopyButton
            value={address}
            color="primary"
            showLabel
            labels={{ copy: 'Copy it' }}
          />
          {all
            .filter(each => each !== network)
            .map(({ id, name }) => (
              <Button key={id} onClick={() => setPicked(id)}>
                Use {name} instead
              </Button>
            ))}
        </Buttons>
        <Paragraph>
          It works for coins on {network.name} only. It’s safe to share:
          somebody who has it can pay you and see what this address holds, and
          can’t take anything.
        </Paragraph>
      </div>
    </div>
  );
}
