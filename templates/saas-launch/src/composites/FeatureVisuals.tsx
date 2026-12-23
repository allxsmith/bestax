import {
  Card,
  Column,
  Columns,
  Flex,
  Icon,
  Progress,
  Span,
  Strong,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';

/**
 * Who is on the site now: a big count and the pages they're on, each with
 * the source that brought them. The sources are a column of their own from
 * a tablet up, and sit under each page on a phone, where the page needs the
 * row's width.
 */
export function LiveVisitors() {
  const rows: [page: string, count: number, source: string, icon: string][] = [
    ['/books/the-quiet-tide', 9, 'Newsletter', 'envelope'],
    ['/', 7, 'Search', 'magnifying-glass'],
    ['/events', 4, 'Direct', 'arrow-right-to-bracket'],
    ['/gift-cards', 3, 'Social', 'share-nodes'],
  ];
  return (
    <Card>
      <Card.Content>
        <Flex justifyContent="space-between" alignItems="center">
          <Strong>On the site now</Strong>
          <Tag isRounded backgroundColor="success" backgroundColorShade="soft">
            <Icon name="circle" size="small" textColor="success" />
            <Span textColor="success" colorShade="on-scheme">
              Live
            </Span>
          </Tag>
        </Flex>
        <Title as="p" textSize="1" textWeight="bold" mt="2">
          23
        </Title>
        <Table isFullwidth>
          <Table.Tbody>
            {rows.map(([page, count, source, icon]) => (
              <Table.Tr key={page}>
                <Table.Td>
                  <Span display="block">{page}</Span>
                  <Tag displayTablet="none" mt="1">
                    <Icon name={icon} size="small" />
                    <span>{source}</span>
                  </Tag>
                </Table.Td>
                <Table.Td displayMobile="none">
                  <Tag>
                    <Icon name={icon} size="small" />
                    <span>{source}</span>
                  </Tag>
                </Table.Td>
                <Table.Td textAlign="right" textWeight="semibold">
                  {count}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card.Content>
    </Card>
  );
}

/**
 * A trial funnel: each step's count and share of the first, as Progress
 * bars. The count and the share each take a column of their own, so the
 * counts line up from step to step, and a long label wraps beside them.
 */
export function TrialFunnel() {
  const steps: [icon: string, label: string, count: number, share: number][] = [
    ['eye', 'Visited pricing', 4210, 100],
    ['play', 'Started a trial', 1620, 38],
    ['code', 'Added the script', 1105, 26],
    ['credit-card', 'Became a customer', 402, 10],
  ];
  return (
    <Card>
      <Card.Content>
        <Flex justifyContent="space-between" alignItems="center" mb="4">
          <Strong>Trial funnel</Strong>
          <Tag>
            <Icon name="calendar" size="small" />
            <span>Last 30 days</span>
          </Tag>
        </Flex>
        {steps.map(([icon, label, count, share]) => (
          <Flex key={label} flexDirection="column" mb="4">
            <Columns isMobile isGapless mb="1">
              <Column>
                {/* The icon beside the label, a wrapped label's lines
                    starting after it rather than under it. */}
                <Flex alignItems="flex-start" gap="0.5">
                  <Icon name={icon} textColor="grey" />
                  <span>{label}</span>
                </Flex>
              </Column>
              <Column sizeMobile="3" sizeTablet="2" textAlign="right">
                <Strong>{count.toLocaleString('en-US')}</Strong>
              </Column>
              <Column sizeMobile="3" sizeTablet="2" textAlign="right">
                <Span textColor="grey">{share}%</Span>
              </Column>
            </Columns>
            <Progress
              value={share}
              max={100}
              color="primary"
              mb="0"
              aria-label={`${label}: ${share}% of visitors`}
            />
          </Flex>
        ))}
      </Card.Content>
    </Card>
  );
}

/** What a visit records and what it never does, as a Table of Tags. */
export function PrivacyTable() {
  const rows: [label: string, kept: boolean][] = [
    ['Page and referrer', true],
    ['Country and device type', true],
    ['Browser and screen size', true],
    ['IP address', false],
    ['Cookies or a device ID', false],
    ['Name, email or account', false],
  ];
  return (
    <Card>
      <Card.Content>
        <Strong display="block" mb="3">
          What a visit records
        </Strong>
        <Table isFullwidth>
          <Table.Tbody>
            {rows.map(([label, kept]) => (
              <Table.Tr key={label}>
                <Table.Td>{label}</Table.Td>
                <Table.Td textAlign="right">
                  {kept ? (
                    <Tag backgroundColor="success" backgroundColorShade="soft">
                      <Icon
                        name="check"
                        size="small"
                        textColor="success"
                        colorShade="on-scheme"
                      />
                      <Span textColor="success" colorShade="on-scheme">
                        Kept
                      </Span>
                    </Tag>
                  ) : (
                    <Tag>
                      <Icon name="ban" size="small" />
                      <span>Never</span>
                    </Tag>
                  )}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card.Content>
    </Card>
  );
}
