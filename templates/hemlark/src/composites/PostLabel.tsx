import {
  Block,
  Box,
  Button,
  Flex,
  Icon,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { saveFile } from '../blocks/file-save';
import { IconTile } from '../blocks/marketing-kit';

/** A prepaid label to save, or the code a counter prints one from. */
export function PostLabel({
  id,
  asCode = false,
  from,
}: {
  /** The return's or the repair's number. */
  id: string;
  asCode?: boolean;
  /** Who is mailing it. */
  from: string;
}) {
  const save = () =>
    saveFile(
      `hemlark-label-${id}.txt`,
      [
        'HEMLARK, PREPAID LABEL',
        `Number: ${id}`,
        `From: ${from}`,
        'To: Hemlark Studio, 3 Loom Yard, Juniper Flats, OR 97488',
        '',
        'A demo label. It mails nothing.',
      ].join('\n'),
      'text/plain'
    );
  return (
    <Box shadow="shadowless" bgColor="scheme-main-bis">
      <Flex alignItems="center" flexWrap="wrap" gap="4">
        <IconTile name={asCode ? 'qrcode' : 'barcode'} />
        <Block mb="0" flexGrow="1">
          <Strong display="block">
            {asCode ? `Your code is ${id}` : 'Prepaid label'}
          </Strong>
          <Paragraph>
            {asCode
              ? 'Show it at the counter, and they print the label.'
              : 'Any bag or box will do. Tape it over the old one.'}
          </Paragraph>
        </Block>
        {!asCode && (
          <Button color="primary" onClick={save}>
            <Icon name="file-arrow-down" />
            <span>Save label</span>
          </Button>
        )}
      </Flex>
    </Box>
  );
}
