import type { ReactNode } from 'react';
import {
  Box,
  Divider,
  Flex,
  Icon,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';

export interface LinkRow {
  icon: string;
  title: string;
  text: string;
  /** What ends the row: a chevron's link, or a button. */
  end: ReactNode;
}

/** Rows in a box, each an icon tile, a title over a line, and its way in. */
export function LinkRows({ rows, label }: { rows: LinkRow[]; label: string }) {
  return (
    <Box py="2">
      <ul aria-label={label}>
        {rows.map((row, index) => (
          <li key={row.title}>
            {index > 0 && <Divider my="2" />}
            <Flex alignItems="center" gap="3" py="1">
              <Icon
                name={row.icon}
                size="medium"
                radius="normal"
                bgColor="primary"
                backgroundColorShade="soft"
                textColor="primary"
                colorShade="on-scheme"
              />
              <Span flexGrow="1">
                <Strong display="block">{row.title}</Strong>
                <Span display="block" textSize="7">
                  {row.text}
                </Span>
              </Span>
              {row.end}
            </Flex>
          </li>
        ))}
      </ul>
    </Box>
  );
}
