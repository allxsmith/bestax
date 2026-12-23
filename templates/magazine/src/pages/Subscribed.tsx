import { Link as RouterLink, useSearchParams } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  DescriptionList,
  Icon,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PLANS, SITE } from '../content';

/**
 * The page a plan's button lands on, naming the plan from the address
 * (`?plan=`). No payment is taken: your checkout sends people here.
 */
export function Subscribed() {
  const [params] = useSearchParams();
  const plan =
    PLANS.find(other => other.id === params.get('plan')) ??
    PLANS.find(other => other.popular)!;
  return (
    <Section size="medium">
      <Container>
        <Columns isCentered>
          <Column sizeTablet="8" sizeDesktop="6">
            <Box textAlign="centered" p="6">
              <Icon
                name="check"
                size="large"
                textSize="4"
                radius="rounded"
                bgColor="success"
                backgroundColorShade="soft"
                textColor="success"
                colorShade="on-scheme"
              />
              <Title
                as="h1"
                textSize="2"
                textWeight="semibold"
                fontFamily="secondary"
                mt="4"
                isSpaced
              >
                Welcome, reader
              </Title>
              <Paragraph textSize="5" fontFamily="secondary">
                You’re subscribed to {SITE.name}. Your first Sunday letter goes
                out this weekend.
              </Paragraph>
              <DescriptionList
                hasDividers
                orientationMobile="vertical"
                textAlign="left"
                mt="5"
              >
                <DescriptionList.Item label="Plan" value={plan.name} />
                <DescriptionList.Item
                  label="Price"
                  value={
                    plan.price
                      ? `From $${plan.price} a month`
                      : 'Free, for good'
                  }
                />
                <DescriptionList.Item
                  label="To cancel"
                  value="Use the link in any letter"
                />
              </DescriptionList>
              <Buttons isCentered mt="5" mb="0">
                <Button as={RouterLink} to="/" color="primary">
                  <Icon name="book-open" />
                  <span>Start reading</span>
                </Button>
                <Button as={RouterLink} to="/sections/essays">
                  <Icon name="box-archive" />
                  <span>Browse the archive</span>
                </Button>
              </Buttons>
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
