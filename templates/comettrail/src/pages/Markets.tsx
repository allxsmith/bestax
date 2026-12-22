import { useLoaderData } from 'react-router';
import { PageHeader } from '../blocks/fintech-kit';
import { exchangeApi } from '../api';
import { MarketsTable } from '../composites/MarketsTable';

export async function marketsLoader() {
  return exchangeApi.account();
}

export function Markets() {
  const { watched } = useLoaderData<typeof marketsLoader>();
  return (
    <>
      <PageHeader
        title="Markets"
        description="Every invented coin Comettrail lists, priced in Demo Dollars."
      />
      <MarketsTable watched={watched} />
    </>
  );
}
