import { useState } from 'react';
import { useLoaderData } from 'react-router';
import { SegmentedControl } from '@allxsmith/bestax-bulma';
import { PageHeader } from '../blocks/fintech-kit';
import { brokerApi } from '../api';
import { StocksTable } from '../composites/StocksTable';
import { LISTED } from '../data/stocks';

export async function stocksLoader() {
  return brokerApi.account();
}

export function Stocks() {
  const { watched, holdings } = useLoaderData<typeof stocksLoader>();
  const [show, setShow] = useState('all');
  const stocks = LISTED.filter(({ symbol }) =>
    show === 'watched'
      ? watched.includes(symbol)
      : show === 'held'
        ? symbol in holdings
        : true
  );
  return (
    <>
      <PageHeader
        title="Stocks"
        description="Every invented company Oakfurrow lists, and the index of them all."
        actions={
          <SegmentedControl
            aria-label="Which stocks"
            size="small"
            value={show}
            onChange={setShow}
          >
            <SegmentedControl.Segment value="all">All</SegmentedControl.Segment>
            <SegmentedControl.Segment value="watched">
              Watched
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="held">
              Held
            </SegmentedControl.Segment>
          </SegmentedControl>
        }
      />
      <StocksTable
        label="Invented stocks"
        stocks={stocks}
        empty={
          show === 'held'
            ? "No shares yet. Buy some on a stock's page."
            : 'Nothing watched yet. Watch a stock from its page.'
        }
      />
    </>
  );
}
