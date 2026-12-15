import {
  Button,
  Buttons,
  Code,
  CopyButton,
  Grid,
  Cell,
  Notification,
} from '@allxsmith/bestax-bulma';
import { authConfig } from '../config.ts';

// A fresh set of recovery codes, shown once, with ways to keep them.
export function RecoveryCodes({ codes }: { codes: string[] }) {
  const text = `${authConfig.appName} recovery codes\n\n${codes.join('\n')}\n\nEach code works once.\n`;
  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${authConfig.appId}-recovery-codes.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <Notification color="warning" isLight>
        Keep these somewhere safe, away from this device. Each one signs you in
        once if you lose your authenticator app and phone. They won't be shown
        again.
      </Notification>
      <Grid minCol={8} mb="4" data-testid="recovery-codes">
        {codes.map(code => (
          <Cell key={code}>
            <Code>{code}</Code>
          </Cell>
        ))}
      </Grid>
      <Buttons>
        <Button onClick={download}>Download</Button>
        <CopyButton value={codes.join('\n')} showLabel />
      </Buttons>
    </>
  );
}
