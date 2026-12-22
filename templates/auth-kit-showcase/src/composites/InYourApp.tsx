import { useId, useState } from 'react';
import {
  Box,
  CodeBlock,
  Column,
  Columns,
  CopyButton,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Span,
  Stack,
  Tabs,
} from '@allxsmith/bestax-bulma';
import { SectionHead } from '../blocks/marketing-kit';
import { CODE_FILES, POINTS } from '../content';

/** A path's folder with its last slash, `src/` of `src/App.tsx`. */
const folderOf = (path: string) => path.slice(0, path.lastIndexOf('/') + 1);

/** A path's file name, `App.tsx` of `src/App.tsx`. */
const fileOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

/**
 * The kit in an app: four points beside the two files that set it up, in
 * a panel with a tab for each and a button that copies the one open. The
 * code is plain text: bestax's CodeBlock colors it only with a highlighter
 * the app brings, and this template brings none.
 */
export function InYourApp() {
  const [open, setOpen] = useState(0);
  const baseId = useId();
  const file = CODE_FILES[open];
  return (
    <Columns isVCentered isDesktop gap="6">
      <Column>
        <SectionHead
          id="code-title"
          icon="code"
          eyebrow="In your app"
          title="Two calls, and the pages are yours"
          text="Name the app, start it, and put the kit's routes beside your own."
          align="left"
        />
        <Stack gap="3">
          {POINTS.map(([icon, text]) => (
            <Flex key={icon} alignItems="flex-start" gap="3">
              <Icon
                name={icon}
                size="medium"
                radius="normal"
                bgColor="primary"
                backgroundColorShade="soft"
                textColor="primary"
                colorShade="on-scheme"
              />
              <Paragraph pt="1">{text}</Paragraph>
            </Flex>
          ))}
        </Stack>
      </Column>
      <Column sizeDesktop="7">
        <Box p="0" overflow="clipped">
          {/* One panel under the tabs, which shows the open file and runs
              to the panel's edges. Tabs' own panels are padded, so the
              tabs name this one themselves. */}
          <Tabs value={open} onChange={setOpen} mb="0">
            <Tabs.List>
              {CODE_FILES.map((each, index) => (
                <Tabs.Tab
                  key={each.name}
                  index={index}
                  id={`${baseId}-tab-${index}`}
                  aria-controls={`${baseId}-panel`}
                >
                  {/* A phone shows the file's own name, without its folder or
                      the icon, so both tabs fit beside the copy button. */}
                  <Icon name="file-code" displayMobile="none" />
                  <span>
                    <Span displayMobile="none">{folderOf(each.name)}</Span>
                    {fileOf(each.name)}
                  </span>
                </Tabs.Tab>
              ))}
            </Tabs.List>
            <Flex alignItems="center" px="3">
              <CopyButton
                value={file.code}
                showLabel={false}
                size="small"
                labels={{ copy: `Copy ${file.name}` }}
              />
            </Flex>
          </Tabs>
          <CodeBlock
            id={`${baseId}-panel`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${open}`}
            code={file.code}
            showCopyButton={false}
            radius="radiusless"
            mb="0"
          />
          <Paragraph textSize="7" textColor="grey" px="5" py="3">
            <IconText
              iconProps={{ name: 'book-open' }}
              display="inline-flex"
              flexWrap="nowrap"
            >
              Every option is in the kit's README, with how to move to a real
              backend.
            </IconText>
          </Paragraph>
        </Box>
      </Column>
    </Columns>
  );
}
