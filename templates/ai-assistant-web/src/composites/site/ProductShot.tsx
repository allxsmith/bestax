import { Link } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  IconText,
  Link as TextLink,
  Paragraph,
  Span,
  Stack,
  Strong,
  Table,
  Tag,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { Mark } from '../Brand.tsx';
import { ThinkingMark } from '../ThinkingMark.tsx';

const PROJECTS = ['Garden plans', 'Q4 report', 'Spanish practice'];
const CHATS = [
  'Why my sourdough is flat',
  'Spending, Oct vs Nov',
  'Reply to the landlord',
];

/**
 * The app drawn small for the home page: its sidebar, a question and a
 * reply with its thinking folded. It's one link, to the shared chat it
 * draws. The drawing itself is hidden from a screen reader and nothing in it
 * takes focus.
 */
export function ProductShot() {
  return (
    <TextLink
      as={Link}
      to="/s/sourdough"
      display="block"
      textColor="inherit"
      aria-label="Open this chat: why my sourdough comes out flat"
    >
      <Box p="0" overflow="hidden" textAlign="left" aria-hidden="true" inert>
        <Flex
          alignItems="center"
          gap="2"
          px="4"
          py="2"
          style={{ borderBottom: '1px solid var(--bulma-border-weak)' }}
        >
          {(['danger', 'warning', 'success'] as const).map(color => (
            <Icon key={color} name="circle" size="small" textColor={color} />
          ))}
          <Tag isRounded mx="auto">
            <Icon name="lock" size="small" />
            <span>app.skimstone.example</span>
          </Tag>
        </Flex>
        <Columns gap="0" mb="0">
          <Column
            size="one-quarter"
            displayMobile="none"
            p="4"
            style={{ borderRight: '1px solid var(--bulma-border-weak)' }}
          >
            <Button color="primary" size="small" isFullwidth tabIndex={-1}>
              <Icon name="pen-to-square" />
              <span>New chat</span>
            </Button>
            <Paragraph
              textSize="7"
              textColor="grey"
              textWeight="semibold"
              mt="4"
              mb="2"
            >
              Projects
            </Paragraph>
            <Stack gap="2">
              {PROJECTS.map(project => (
                <IconText
                  key={project}
                  iconProps={{
                    name: 'folder',
                    size: 'small',
                    textColor: 'primary',
                    colorShade: 'on-scheme',
                  }}
                  display="inline-flex"
                  flexWrap="nowrap"
                >
                  <Span textSize="7">{project}</Span>
                </IconText>
              ))}
            </Stack>
            <Paragraph
              textSize="7"
              textColor="grey"
              textWeight="semibold"
              mt="4"
              mb="2"
            >
              Today
            </Paragraph>
            <Stack gap="1">
              {CHATS.map((chat, k) => (
                <Box
                  key={chat}
                  hasShadow={false}
                  radius="small"
                  px="2"
                  py="1"
                  textSize="7"
                  {...(k === 0
                    ? ({
                        bgColor: 'primary',
                        backgroundColorShade: 'soft',
                      } as const)
                    : { bgColor: 'inherit' as const })}
                >
                  {chat}
                </Box>
              ))}
            </Stack>
          </Column>
          <Column p="5">
            <Flex justifyContent="flex-end" mb="4">
              <Box
                hasShadow={false}
                bgColor="scheme-main-ter"
                px="4"
                py="2"
                radius="large"
              >
                My sourdough spreads flat in the oven. What am I doing wrong?
              </Box>
            </Flex>
            <Flex gap="3" alignItems="flex-start">
              <Mark size={28} />
              <Stack gap="2" style={{ minWidth: 0, flex: 1 }}>
                <Flex alignItems="center" gap="2">
                  <Strong>Skimstone</Strong>
                  <Tag isRounded>Current</Tag>
                </Flex>
                <Flex alignItems="center" gap="2">
                  <ThinkingMark size={16} />
                  <Span textSize="7" textColor="grey">
                    Thought for 11 seconds
                  </Span>
                  <Icon name="chevron-down" size="small" textColor="grey" />
                </Flex>
                <Paragraph textWeight="semibold">
                  Most likely, it rose too long before baking.
                </Paragraph>
                <Table isFullwidth isNarrow isBordered textSize="7">
                  <Thead>
                    <Tr>
                      <Th>Sign</Th>
                      <Th>Points to</Th>
                      <Th>Try</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    <Tr>
                      <Td>Spreads, big holes on top</Td>
                      <Td>Over-proofed</Td>
                      <Td>Shape 1 hour sooner</Td>
                    </Tr>
                    <Tr>
                      <Td>Dense, gummy crumb</Td>
                      <Td>Under-fermented</Td>
                      <Td>Warmer spot, 24 °C</Td>
                    </Tr>
                  </Tbody>
                </Table>
              </Stack>
            </Flex>
          </Column>
        </Columns>
      </Box>
    </TextLink>
  );
}
