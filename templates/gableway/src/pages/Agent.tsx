import { Link, useParams } from 'react-router';
import {
  Avatar,
  Box,
  Button,
  Cell,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  IconButton,
  Paragraph,
  Section,
  Span,
  Stack,
  Strong,
  Table,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { AgentRating } from '../composites/AgentCard';
import { AskAgent } from '../composites/AskAgent';
import { Crumbs } from '../composites/Crumbs';
import { HomeCard } from '../composites/HomeCard';
import { Missing } from '../composites/Missing';
import { SoftTag } from '../composites/SoftTag';
import { QUOTES, SOLD, agentById, firstName } from '../data/agents';
import { HOMES, SITE, dollars } from '../data/homes';

/** One agent: how they do, what they list, what they sold and a form to write to them. */
export function AgentPage() {
  const agent = agentById(useParams().id);
  if (!agent) {
    return (
      <Missing
        icon="user-large-slash"
        title="We don't know that agent"
        description="They may have moved on. Everyone who works here is on one page."
      >
        <Button as={Link} to="/agents" color="primary">
          <Icon name="people-group" />
          <span>Our agents</span>
        </Button>
      </Missing>
    );
  }
  const first = firstName(agent.name);
  const homes = HOMES.filter(home => home.agent === agent.id);
  const quotes = QUOTES.filter(({ quote }) => quote.includes(first));
  const figures = [
    [
      String(agent.sold),
      `homes ${agent.role === 'Rentals' ? 'let' : 'sold'} this year`,
    ],
    [`${String(agent.days)} days`, 'median time on the market'],
    [`${String(agent.years)} years`, `with ${SITE.name}`],
    [
      agent.rating.toFixed(1),
      `out of 5, from ${String(agent.reviews)} reviews`,
    ],
  ];
  return (
    <>
      <Section bgColor="scheme-main-bis" py="5">
        <Container>
          <Crumbs
            items={[
              ['Agents', '/agents'],
              [agent.name, `/agents/${agent.id}`],
            ]}
          />
          <Flex alignItems="center" flexWrap="wrap" gap="2" mb="5">
            <Avatar name={agent.name} size="96x96" color={agent.tone} />
            <Flex flexDirection="column" flexGrow="1" gap="0.5">
              <Title as="h1" textSize="3" mb="0">
                {agent.name}
              </Title>
              <Paragraph>
                {agent.role} · {agent.areas.join(' and ')}
              </Paragraph>
              <AgentRating agent={agent} />
            </Flex>
            <Flex gap="1">
              <Button as="a" href="#write" color="primary">
                <Icon name="envelope" />
                <span>Contact {first}</span>
              </Button>
              <IconButton
                as="a"
                href={SITE.phoneHref}
                icon={<Icon name="phone" />}
                aria-label={`Call ${first}`}
              />
            </Flex>
          </Flex>
          <Grid minCol={6} gap="2">
            {figures.map(([value, label]) => (
              <Cell key={label}>
                <Box mb="0" p="4" fullHeight>
                  <Strong display="block" textSize="4">
                    {value}
                  </Strong>
                  <Span textColor="grey">{label}</Span>
                </Box>
              </Cell>
            ))}
          </Grid>
        </Container>
      </Section>
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column>
              <Stack gap="4">
                <section aria-labelledby="about">
                  <Title as="h2" id="about" textSize="4">
                    About {first}
                  </Title>
                  <Paragraph mb="3">{agent.about}</Paragraph>
                  <Tags mb="0">
                    {[...agent.knows, ...agent.languages].map(each => (
                      <Tag key={each} isRounded>
                        {each}
                      </Tag>
                    ))}
                  </Tags>
                </section>
                {homes.length > 0 && (
                  <section aria-labelledby="listings">
                    <Title as="h2" id="listings" textSize="4">
                      {first}'s listings
                    </Title>
                    <Grid minCol={11} gap="3">
                      {homes.map(home => (
                        <Cell key={home.id}>
                          <HomeCard home={home} />
                        </Cell>
                      ))}
                    </Grid>
                  </section>
                )}
                {agent.id === 'maren-okafor' && (
                  <section aria-labelledby="sold">
                    <Title as="h2" id="sold" textSize="4">
                      Recently sold
                    </Title>
                    <Table isFullwidth isResponsive>
                      <thead>
                        <tr>
                          <th scope="col">Address</th>
                          <th scope="col">Sold</th>
                          <th scope="col">For</th>
                          <th scope="col">Price</th>
                        </tr>
                      </thead>
                      <tbody>
                        {SOLD.map(({ street, month, side, price }) => (
                          <tr key={street}>
                            <th scope="row">{street}</th>
                            <td>{month}</td>
                            <td>
                              <SoftTag
                                color={
                                  side === 'Seller' ? 'primary' : 'success'
                                }
                              >
                                {side}
                              </SoftTag>
                            </td>
                            <td>
                              <Strong>{dollars(price)}</Strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </section>
                )}
                {quotes.length > 0 && (
                  <section aria-labelledby="reviews">
                    <Title as="h2" id="reviews" textSize="4">
                      What clients say
                    </Title>
                    {quotes.map(({ quote, name, role }) => (
                      <Box key={name} mb="0">
                        <Flex alignItems="center" gap="1.5" mb="3">
                          <Avatar name={name} size="48x48" color="primary" />
                          <Paragraph>
                            <Strong display="block">{name}</Strong>
                            <Span textColor="grey">{role}</Span>
                          </Paragraph>
                        </Flex>
                        <blockquote>{quote}</blockquote>
                      </Box>
                    ))}
                  </section>
                )}
              </Stack>
            </Column>
            <Column size="one-third">
              <Box id="write" className="map-pane">
                <Title as="h2" textSize="5">
                  Write to {first}
                </Title>
                <AskAgent key={agent.id} agent={agent} />
              </Box>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
