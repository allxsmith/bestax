import { Link } from 'react-router';
import {
  Button,
  Card,
  Cell,
  Flex,
  Grid,
  Icon,
  IconText,
  Paragraph,
  Tabs,
  Title,
} from '@allxsmith/bestax-bulma';
import { SoftTag } from '../blocks/marketing-kit';
import { CATALOG } from '../content';

/**
 * Every service, a tab per kind of care, each with its time, its price and
 * a way to book it. The tabs wrap onto a second row on a phone
 * (`.service-tabs` in index.css), so every kind of care shows.
 */
export function ServiceCatalog() {
  return (
    <Tabs defaultValue={0} className="service-tabs">
      <Tabs.List>
        {CATALOG.map((tab, index) => (
          <Tabs.Tab key={tab.label} index={index} icon={tab.icon}>
            {tab.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      <Tabs.Content>
        {CATALOG.map((tab, index) => (
          <Tabs.Content.Item key={tab.label} index={index}>
            <Grid isFixed fixedCols={1} fixedColsTablet={2} gap={5} mt="5">
              {tab.services.map(([title, text, time, price]) => (
                <Cell key={title}>
                  <Card fullHeight display="flex" flexDirection="column">
                    <Card.Content flexGrow="1">
                      {/* The price drops under the title where the two don't
                          fit side by side, so the title keeps its words. */}
                      <Flex
                        justifyContent="space-between"
                        alignItems="flex-start"
                        flexWrap="wrap"
                        columnGap="4"
                        rowGap="2"
                        mb="2"
                      >
                        <Title
                          as="h3"
                          textSize="5"
                          textWeight="semibold"
                          mb="0"
                        >
                          {title}
                        </Title>
                        <SoftTag size="medium">{price}</SoftTag>
                      </Flex>
                      <Paragraph>{text}</Paragraph>
                    </Card.Content>
                    <Card.Content pt="0">
                      <Flex justifyContent="space-between" alignItems="center">
                        <IconText
                          iconProps={{ name: 'clock' }}
                          display="inline-flex"
                          flexWrap="nowrap"
                          textColor="grey"
                        >
                          {time}
                        </IconText>
                        <Button
                          as={Link}
                          to="/book"
                          state={{ start: { reason: tab.reason } }}
                          size="small"
                          color="primary"
                          isOutlined
                        >
                          <Icon name="calendar-plus" />
                          <span>Book this</span>
                        </Button>
                      </Flex>
                    </Card.Content>
                  </Card>
                </Cell>
              ))}
            </Grid>
          </Tabs.Content.Item>
        ))}
      </Tabs.Content>
    </Tabs>
  );
}
