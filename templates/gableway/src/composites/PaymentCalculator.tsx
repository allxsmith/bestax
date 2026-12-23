import { useState } from 'react';
import {
  Box,
  Column,
  Columns,
  Flex,
  Icon,
  Numberinput,
  Paragraph,
  RingProgress,
  Select,
  Slider,
  Span,
  Stack,
  Strong,
} from '@allxsmith/bestax-bulma';
import { USUAL_LOAN, dollars, monthly } from '../data/homes';

/** What a home might cost a month, worked out as the visitor changes the loan. */
export function PaymentCalculator({
  price: asking,
  fee = 0,
}: {
  price: number;
  /** What the home's association charges a month. */
  fee?: number;
}) {
  const [price, setPrice] = useState(asking);
  const [down, setDown] = useState(USUAL_LOAN.down);
  const [rate, setRate] = useState(USUAL_LOAN.rate);
  const [years, setYears] = useState(USUAL_LOAN.years);
  const cost = monthly({ price, down, rate, years });
  const total = cost.total + fee;
  const parts = [
    { label: 'Loan and interest', value: cost.loan, color: 'primary' },
    { label: 'Property tax', value: cost.tax, color: 'success' },
    { label: 'Home insurance', value: cost.insurance, color: 'warning' },
    ...(fee
      ? [{ label: 'Association fee', value: fee, color: 'info' } as const]
      : []),
  ] as const;
  return (
    <Box mb="0">
      <Columns gap="5">
        <Column>
          <Numberinput
            label="Home price, in dollars"
            value={price}
            min={50000}
            step={5000}
            variant="stepper"
            onChange={setPrice}
          />
          <Slider
            label={`Down payment: ${String(down)}%, ${dollars((price * down) / 100)}`}
            value={down}
            min={0}
            max={50}
            step={5}
            color="primary"
            showOutput
            formatOutput={value => `${String(value)}%`}
            onChange={value => setDown(value as number)}
          />
          <Numberinput
            label="Interest rate, in percent"
            value={rate}
            min={0}
            max={15}
            step={0.1}
            variant="stepper"
            onChange={setRate}
          />
          <Select
            label="Paid back over"
            isFullwidth
            value={String(years)}
            onChange={event => setYears(Number(event.target.value))}
          >
            <option value="15">15 years</option>
            <option value="20">20 years</option>
            <option value="30">30 years</option>
          </Select>
        </Column>
        <Column>
          <Box bgColor="scheme-main-bis" shadow="shadowless" mb="0" fullHeight>
            <Flex justifyContent="center" mb="4">
              <RingProgress
                size="large"
                max={total}
                sections={parts.map(part => ({
                  ...part,
                  value: Math.round(part.value),
                }))}
                label={`${dollars(total)} a month`}
              >
                <Paragraph textAlign="centered">
                  <Strong display="block" textSize="4">
                    {dollars(total)}
                  </Strong>
                  <Span textSize="7">a month</Span>
                </Paragraph>
              </RingProgress>
            </Flex>
            <Stack gap="0.5" as="ul">
              {parts.map(part => (
                <li key={part.label}>
                  <Flex alignItems="center" gap="1">
                    <Icon name="circle" size="small" textColor={part.color} />
                    <Span flexGrow="1">{part.label}</Span>
                    <Strong>{dollars(part.value)}</Strong>
                  </Flex>
                </li>
              ))}
            </Stack>
            <Paragraph textSize="7" textColor="grey" mt="3" role="status">
              About {dollars(total)} a month with {down}% down at {rate}% over{' '}
              {years} years. An estimate, not an offer of credit.
            </Paragraph>
          </Box>
        </Column>
      </Columns>
    </Box>
  );
}
