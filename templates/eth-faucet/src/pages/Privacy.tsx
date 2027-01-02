import {
  Box,
  Column,
  Columns,
  Container,
  Icon,
  ListItem,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead.tsx';
import { PRIVACY } from '../site.ts';

export const Privacy = () => (
  <Container className="well">
    <PageHead title="Privacy">
      Sample words for a faucet that keeps very little. Change them to say what
      yours really does.
    </PageHead>
    <Columns isDesktop className="pair">
      {PRIVACY.map(([title, lines]) => (
        <Column key={title}>
          <Box className="board">
            <Title as="h2" mb="4">
              {title}
            </Title>
            <UnorderedList className="drops">
              {lines.map(line => (
                <ListItem key={line}>
                  <Icon name="droplet" size="small" />
                  <span>{line}</span>
                </ListItem>
              ))}
            </UnorderedList>
          </Box>
        </Column>
      ))}
    </Columns>
  </Container>
);
