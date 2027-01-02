import { Table, Tbody, Td, Th, Thead, Tr } from '@allxsmith/bestax-bulma';
import type { Invoice } from '../office';
import { dueOf, personOf, thingOf, totalOf } from '../reading';
import { useWork } from '../work';
import { daysOn, firstName, fullDate, fullMonthDay, money } from '../write';

/** An invoice as the customer gets it, and the only thing that prints. */
export function Paper({
  invoice,
  title,
}: {
  invoice: Pick<Invoice, 'customer' | 'lines' | 'sent' | 'terms'> & {
    n?: number;
  };
  title?: string;
}) {
  const { office } = useWork();
  const { company, now } = office;
  const customer = office.customers.find(({ id }) => id === invoice.customer);
  const day = invoice.sent ?? now.date;
  const you = personOf(office, office.you);
  return (
    <article className="sheet" aria-label={title ?? `Invoice ${invoice.n}`}>
      <div className="sheet-pair">
        <div>
          <p className="sheet-name">{company.name}</p>
          <p className="sheet-quiet">{company.address}</p>
        </div>
        <div>
          <p className="sheet-name">
            {invoice.n ? `Invoice ${invoice.n}` : 'New invoice'}
          </p>
          <p className="sheet-quiet">{fullDate(day)}</p>
        </div>
      </div>
      <div className="sheet-pair">
        <div>
          <p className="sheet-quiet">To</p>
          <p>
            <strong>{customer?.name ?? 'Nobody yet'}</strong>
            <br />
            <strong>{customer?.address}</strong>
          </p>
        </div>
        <div>
          <p className="sheet-quiet">Please pay by</p>
          <p>
            <strong>
              {fullMonthDay(
                dueOf(invoice as Invoice) ?? daysOn(day, invoice.terms)
              )}
            </strong>
          </p>
        </div>
      </div>
      <Table isFullwidth className="sheet-lines">
        <Thead>
          <Tr>
            <Th scope="col">What</Th>
            <Th scope="col">How many</Th>
            <Th scope="col" className="sheet-each">
              Each
            </Th>
            <Th scope="col">Total</Th>
          </Tr>
        </Thead>
        <Tbody>
          {invoice.lines.map(({ thing, count, each }, at) => (
            <Tr key={at}>
              <Td>{thingOf(office, thing)?.name ?? 'Nothing picked'}</Td>
              <Td>{count.toLocaleString()}</Td>
              <Td className="sheet-each">{money(each, 2)}</Td>
              <Td>{money(count * each, 2)}</Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
      <p className="sheet-total">
        To pay{' '}
        <strong className="figure">{money(totalOf(invoice.lines), 2)}</strong>
      </p>
      <p className="sheet-foot">
        Pay by bank transfer
        {invoice.n ? `, and put ${invoice.n} on it` : ''}. Questions? Ask for{' '}
        {firstName(you.name)}.
      </p>
    </article>
  );
}
