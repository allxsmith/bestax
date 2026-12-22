import {
  Box,
  Card,
  Cell,
  Column,
  Columns,
  CopyButton,
  DescriptionList,
  Flex,
  Grid,
  IconText,
  Paragraph,
  Span,
  Strong,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { Band, IconTile } from '../blocks/marketing-kit';
import { PageHead } from '../composites/PageHead';
import { ScenePanel } from '../composites/ScenePanel';
import { ACCESS, HOTELS, TRAVEL, VENUE_ROOMS } from '../content';

const ADDRESS = 'Pier 4, Quayside Road, Port Aldine';

export function Venue() {
  return (
    <>
      <PageHead
        crumbs={[['Venue and travel']]}
        title="Venue and travel"
        text="Glasspier Hall is a glass-walled ferry terminal at the end of Pier 4, ten minutes on foot from Port Aldine Central."
      />
      <Band>
        <Columns isDesktop gap="6">
          <Column size="7">
            <ScenePanel
              height="24rem"
              seed={7}
              label="Port Aldine at night, seen from the end of the pier"
            />
          </Column>
          <Column>
            <Box fullHeight>
              <Paragraph
                textSize="7"
                textWeight="semibold"
                textColor="grey"
                textTransform="uppercase"
              >
                Address
              </Paragraph>
              <Paragraph textSize="5" textWeight="semibold" mt="2">
                Glasspier Hall
                <br />
                Pier 4, Quayside Road
                <br />
                Port Aldine
              </Paragraph>
              <CopyButton
                value={ADDRESS}
                size="small"
                mt="3"
                labels={{ copy: 'Copy address', copied: 'Address copied' }}
              />
              <DescriptionList hasDividers mt="5">
                <DescriptionList.Item label="Doors" value="8:30 AM both days" />
                <DescriptionList.Item
                  label="Workshops"
                  value="Wednesday, from 9:00 AM"
                />
                <DescriptionList.Item
                  label="Coat check"
                  value="Free, by the main doors"
                />
                <DescriptionList.Item
                  label="Access team"
                  value="access@glasspier.example"
                />
              </DescriptionList>
            </Box>
          </Column>
        </Columns>

        <Title as="h2" textSize="4" textWeight="bold" mt="6">
          Getting there
        </Title>
        <Grid
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={4}
          gap={5}
        >
          {TRAVEL.map(([icon, title, text]) => (
            <Cell key={title}>
              <Card fullHeight>
                <Card.Content>
                  <IconTile name={icon} />
                  <Title
                    as="h3"
                    textSize="6"
                    textWeight="semibold"
                    mt="3"
                    mb="1"
                  >
                    {title}
                  </Title>
                  <Paragraph>{text}</Paragraph>
                </Card.Content>
              </Card>
            </Cell>
          ))}
        </Grid>

        <Columns isDesktop gap="6" mt="6">
          <Column>
            <Title as="h2" textSize="4" textWeight="bold">
              Rooms
            </Title>
            <Box p="0" overflow="hidden">
              <Table isFullwidth mb="0">
                <Thead>
                  <Tr>
                    <Th>Room</Th>
                    <Th>Floor</Th>
                    <Th textAlign="right">Seats</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {VENUE_ROOMS.map(([room, floor, seats]) => (
                    <Tr key={room}>
                      <Th scope="row" textWeight="medium">
                        {room}
                      </Th>
                      <Td>{floor}</Td>
                      <Td textAlign="right">{seats}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
          </Column>
          <Column id="access">
            <Title as="h2" textSize="4" textWeight="bold">
              Access
            </Title>
            <Grid isFixed fixedCols={1} fixedColsTablet={2} gap={3}>
              {ACCESS.map(([icon, text]) => (
                <Cell key={text}>
                  <Box
                    bgColor="scheme-main-bis"
                    shadow="shadowless"
                    p="4"
                    fullHeight
                  >
                    <IconText
                      display="inline-flex"
                      flexWrap="nowrap"
                      gap="1"
                      iconProps={{
                        name: icon,
                        textColor: 'success',
                        colorShade: 'on-scheme',
                      }}
                    >
                      {text}
                    </IconText>
                  </Box>
                </Cell>
              ))}
            </Grid>
          </Column>
        </Columns>

        <Title as="h2" textSize="4" textWeight="bold" mt="6" mb="2">
          Where to stay
        </Title>
        <Paragraph mb="5">
          Our rates hold until May 15. Quote the code when you book.
        </Paragraph>
        <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
          {HOTELS.map(([name, distance, price, code]) => (
            <Cell key={name}>
              <Card fullHeight>
                <Card.Content>
                  <Flex
                    justifyContent="space-between"
                    alignItems="flex-start"
                    gap="3"
                  >
                    <span>
                      <Title as="h3" textSize="5" textWeight="semibold" mb="1">
                        {name}
                      </Title>
                      <IconText
                        display="inline-flex"
                        flexWrap="nowrap"
                        textSize="7"
                        gap="1"
                        iconProps={{
                          name: 'person-walking',
                          textColor: 'grey',
                        }}
                      >
                        {distance}
                      </IconText>
                    </span>
                    <Span textAlign="right">
                      <Strong display="block">{price}</Strong>
                      <Span textSize="7" textColor="grey">
                        a night
                      </Span>
                    </Span>
                  </Flex>
                  <Flex
                    alignItems="center"
                    justifyContent="space-between"
                    gap="3"
                    mt="4"
                  >
                    <Span fontFamily="code" textWeight="semibold">
                      {code}
                    </Span>
                    <CopyButton
                      value={code}
                      size="small"
                      labels={{ copy: 'Copy code', copied: 'Copied' }}
                      aria-label={`Copy code for ${name}`}
                    />
                  </Flex>
                </Card.Content>
              </Card>
            </Cell>
          ))}
        </Grid>
      </Band>
    </>
  );
}
