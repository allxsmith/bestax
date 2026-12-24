import { Link } from 'react-router';
import {
  Button,
  Cell,
  Card,
  Flex,
  Grid,
  Paragraph,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';
import { PASSES } from '../content';

/** The ways in without a membership, each with its price and what it covers. */
export function Passes() {
  return (
    <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
      {PASSES.map(pass => (
        <Cell key={pass.name}>
          <Card fullHeight display="flex" flexDirection="column">
            <Card.Content
              flexGrow="1"
              display="flex"
              flexDirection="column"
              alignItems="flex-start"
            >
              <Flex alignItems="center" gap="1.5" mb="4">
                <IconTile name={pass.icon} />
                <Title as="h3" textSize="5" textWeight="semibold" mb="0">
                  {pass.name}
                </Title>
              </Flex>
              <Paragraph>
                <Span textSize="2" textWeight="bold">
                  {pass.price}
                </Span>{' '}
                {pass.unit}
              </Paragraph>
              <Paragraph flexGrow="1" mt="3" mb="5">
                {pass.line}
              </Paragraph>
              <Button as={Link} to={pass.to} color="primary" isOutlined>
                {pass.action}
              </Button>
            </Card.Content>
          </Card>
        </Cell>
      ))}
    </Grid>
  );
}
