import {
  Avatar,
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  IconText,
  Paragraph,
  Span,
  Strong,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { Link } from 'react-router';
import { firstName, type Agent } from '../data/agents';
import { SITE } from '../data/homes';
import { PlainLink } from './PlainLink';
import { SoftTag } from './SoftTag';

/** A star, an agent's average and how many reviews it comes from. */
export function AgentRating({ agent }: { agent: Agent }) {
  return (
    <Flex alignItems="center" gap="0.5">
      <Icon name="star" size="small" textColor="warning" />
      <Strong>{agent.rating.toFixed(1)}</Strong>
      <Span textColor="grey">
        <Span visibility="sr-only">out of 5, from </Span>({agent.reviews}
        <Span visibility="sr-only"> reviews</Span>)
      </Span>
    </Flex>
  );
}

/** An agent as their initials, never a face, with their areas and how to reach them. */
export function AgentCard({
  agent,
  compact,
  headingLevel = 'h3',
}: {
  agent: Agent;
  /** Leaves out the areas and the languages. */
  compact?: boolean;
  headingLevel?: 'h2' | 'h3';
}) {
  return (
    <Box mb="0" fullHeight>
      <Flex
        flexDirection="column"
        alignItems="center"
        gap="1"
        fullHeight
        textAlign="centered"
      >
        <Avatar name={agent.name} size="64x64" color={agent.tone} />
        <Title as={headingLevel} textSize="5" mb="0" mt="1">
          <PlainLink to={`/agents/${agent.id}`}>{agent.name}</PlainLink>
        </Title>
        <Paragraph textColor="grey">{agent.role}</Paragraph>
        <AgentRating agent={agent} />
        {!compact && (
          <>
            <Tags display="flex" justifyContent="center" mb="0">
              {agent.areas.map(area => (
                <SoftTag key={area}>{area}</SoftTag>
              ))}
            </Tags>
            <IconText
              iconProps={{ name: 'language', size: 'small' }}
              textSize="7"
              textColor="grey"
            >
              {agent.languages.join(', ')}
            </IconText>
          </>
        )}
        <Flex mt="auto" pt="2" gap="1" justifyContent="center">
          <Button as={Link} to={`/agents/${agent.id}#write`}>
            <Icon name="envelope" />
            <span>Contact</span>
          </Button>
          <IconButton
            as="a"
            href={SITE.phoneHref}
            icon={<Icon name="phone" />}
            aria-label={`Call ${firstName(agent.name)}`}
          />
        </Flex>
      </Flex>
    </Box>
  );
}
