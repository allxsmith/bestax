import {
  Box,
  Cell,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';

const SEAT: [string, string][] = [
  ['Platform', '4'],
  ['Coach', 'C'],
  ['Seat', '32A'],
];

/**
 * The ticket the Fernway app shows on a platform, drawn from components: a
 * picture of the work, so it is one image to a screen reader, which hears
 * its label.
 */
export function Ticket() {
  return (
    <Box
      p="0"
      mb="0"
      overflow="hidden"
      radius="large"
      role="img"
      aria-label="A Fernway ticket: an off-peak return, 08:14 from Ashby Cross to Bellhaven at 09:02, platform 4, coach C, seat 32A, valid all day on Friday, December 18."
    >
      <Box
        bgColor="primary"
        textColor="primary"
        colorShade="invert"
        radius="radiusless"
        shadow="shadowless"
        mb="0"
      >
        <Flex justifyContent="space-between" alignItems="center">
          <Strong textColor="inherit">
            <Icon name="train" /> Fernway
          </Strong>
          <Tag isRounded backgroundColor="primary" backgroundColorShade="15">
            <Span textColor="primary" colorShade="95">
              Off-peak return
            </Span>
          </Tag>
        </Flex>
        <Flex justifyContent="space-between" alignItems="flex-end" mt="4">
          <span>
            <Title as="p" textSize="3" textColor="inherit" mb="0">
              08:14
            </Title>
            <Span textSize="7">Ashby Cross</Span>
          </span>
          <Icon name="arrow-right-long" mb="2" />
          <Span textAlign="right">
            <Title as="p" textSize="3" textColor="inherit" mb="0">
              09:02
            </Title>
            <Span textSize="7">Bellhaven</Span>
          </Span>
        </Flex>
      </Box>
      <Grid isFixed fixedCols={3} gap={0} py="3">
        {SEAT.map(([label, value]) => (
          <Cell key={label} textAlign="centered">
            <Paragraph textSize="7" textColor="grey">
              {label}
            </Paragraph>
            <Title as="p" textSize="4" mb="0">
              {value}
            </Title>
          </Cell>
        ))}
      </Grid>
      <Flex
        justifyContent="space-between"
        alignItems="center"
        gap="3"
        px="5"
        pb="4"
      >
        <Span textSize="7">
          <Strong display="block">Fri, Dec 18</Strong>
          Valid all day, any off-peak train
        </Span>
        <Icon name="qrcode" size="large" textSize="2" />
      </Flex>
    </Box>
  );
}
