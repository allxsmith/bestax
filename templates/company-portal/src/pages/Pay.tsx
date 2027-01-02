import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Button,
  Icon,
  IconButton,
  Select,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Sign } from '../composites/Sign';
import { glazeClass } from '../composites/Art';
import { Mark } from '../composites/Mark';
import { Card, PageTitle } from '../composites/Parts';
import { COMPANY } from '../composites/hooks';
import { BENEFITS, SLIPS, money, takeHome } from '../data/pay';
import { me } from '../data/people';
import { finish } from '../data/store';

export function Pay() {
  const [params, setParams] = useSearchParams();
  const slip = SLIPS.find(({ id }) => id === params.get('month')) ?? SLIPS[0]!;
  const [isAll, setIsAll] = useState(false);
  // The newest slip has been opened, so it leaves the to-do list.
  useEffect(() => {
    if (slip === SLIPS[0]) finish('slip');
  }, [slip]);
  const show = (id: string) =>
    setParams(id === SLIPS[0]!.id ? {} : { month: id }, {
      replace: true,
      preventScrollReset: true,
    });
  const month = slip.month.split(' ')[0]!;
  const parts = [
    ['Take-home pay', takeHome(slip), 'is-home'],
    ['Tax', slip.tax, 'is-tax'],
    ['Pension', slip.pension, 'is-pension'],
    ['Health plan', slip.health, 'is-health'],
  ] as const;
  const earlier = SLIPS.filter(({ id }) => id !== SLIPS[0]!.id);
  return (
    <>
      <PageTitle
        title="Pay and benefits"
        aside={
          <Button onClick={() => window.print()} className="is-not-printed">
            <Icon name="print" />
            <Span>Print {month}, or save a PDF</Span>
          </Button>
        }
      />
      <div className="with-side">
        <Card className="slip" aria-label={`${slip.month} pay slip`}>
          <div className="slip-letterhead">
            <Mark />
            <b>{COMPANY}</b>
            <span>
              {me.name}, {me.job}
            </span>
          </div>
          <div className="slip-top">
            <p className="is-quiet">
              {slip.month}, paid {slip.paid}
            </p>
            <Select
              aria-label="Month"
              value={slip.id}
              onChange={event => show(event.target.value)}
              controlClassName="is-not-printed"
            >
              {SLIPS.map(({ id, month: name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
          <div aria-live="polite">
            <p className="slip-amount">{money(takeHome(slip))}</p>
            <p className="is-quiet">of {money(slip.earned)} earned</p>
          </div>
          <div className="share-bar" aria-hidden="true">
            {parts.map(([name, cents, tone]) => (
              <span key={name} className={tone} style={{ flexGrow: cents }} />
            ))}
          </div>
          <dl className="slip-parts">
            {parts.map(([name, cents, tone]) => (
              <div key={name} className={tone}>
                <dt>{name}</dt>
                <dd>{money(cents)}</dd>
              </div>
            ))}
          </dl>
          <p className="note is-plain">{slip.word}</p>
        </Card>
        <Card className="is-not-printed">
          <div className="heading">
            <Title as="h2" className="hd is-card" mb="0">
              Earlier slips
            </Title>
            <Button
              className="link-button"
              aria-expanded={isAll}
              onClick={() => setIsAll(!isAll)}
            >
              {isAll ? 'The last four' : `All ${SLIPS.length}`}
            </Button>
          </div>
          <ul className="rows is-plain is-inset slips">
            {(isAll ? earlier : earlier.slice(0, 4)).map(each => (
              <li
                key={each.id}
                className={each === slip ? 'is-picked' : undefined}
              >
                <span>
                  {each.month.endsWith('2027')
                    ? each.month.split(' ')[0]
                    : each.month}
                </span>
                <span className="slip-sum">{money(takeHome(each))}</span>
                <IconButton
                  size="small"
                  icon={<Icon name="eye" variant="regular" />}
                  aria-label={`Show ${each.month}`}
                  aria-pressed={each === slip}
                  onClick={() => show(each.id)}
                />
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <section
        id="benefits"
        tabIndex={-1}
        className="benefits is-not-printed"
        aria-label="What else you get"
      >
        <Title as="h2" className="hd is-part" mb="0">
          What else you get
        </Title>
        <ul className="four">
          {BENEFITS.map(({ title, text, mine, isIn, icon, color }) => (
            <li key={title} className="tile-card">
              <div className={`tile-top ${glazeClass(color)}`}>
                <Sign name={icon} size="large" />
              </div>
              <div>
                <Title as="h3" className="hd is-side" mb="0">
                  {title}
                </Title>
                <p className="is-quiet">{text}</p>
                <p className="tile-mine">
                  {isIn && <Icon name="check" size="small" />}
                  {mine}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
