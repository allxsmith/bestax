import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Code,
  Column,
  Columns,
  CopyButton,
  Icon,
  Paragraph,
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
    // In the document while it's clicked, and the address kept a moment
    // after, since some browsers start the download only once the click
    // has returned.
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <>
      <Paragraph textColor="grey" mb="4">
        Keep these somewhere safe, away from this device. Each one signs you in
        once if you lose your authenticator app and phone. They won't be shown
        again.
      </Paragraph>
      <Box hasShadow={false} bgColor="scheme-main-bis" p="4" mb="4">
        <Columns isMultiline isMobile gap="2" data-testid="recovery-codes">
          {codes.map(code => (
            <Column key={code} sizeMobile="half" sizeTablet="one-fifth">
              <Code textColor="inherit">{code}</Code>
            </Column>
          ))}
        </Columns>
      </Box>
      <Buttons>
        <Button onClick={download}>
          <Icon name="download" />
          <span>Download</span>
        </Button>
        <CopyButton value={codes.join('\n')} showLabel />
        <Button as={Link} to="." color="primary">
          <Icon name="check" />
          <span>I've saved them</span>
        </Button>
      </Buttons>
    </>
  );
}
