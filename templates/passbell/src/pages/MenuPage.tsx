import { useState } from 'react';
import {
  Button,
  Modal,
  NumberInput,
  RadioCard,
  Radios,
} from '@allxsmith/bestax-bulma';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useTitle } from '../composites/useTitle';
import {
  itemOf,
  kitchen,
  MENU,
  menuText,
  money,
  stationLine,
  useLunch,
  type Item,
} from '../lunch';

const MOST = 99;
type Stock = 'plenty' | 'few' | 'out';
const stockOf = (left: number | undefined): Stock =>
  left === undefined ? 'plenty' : left ? 'few' : 'out';
const stockText = (left: number | undefined) =>
  left === undefined ? 'Plenty' : left ? `${left} left` : 'Run out';

function StockForm({
  item: { id, name },
  left,
  onClose,
}: {
  item: Item;
  left: number | undefined;
  onClose: () => void;
}) {
  const [stock, setStock] = useState(stockOf(left));
  const [few, setFew] = useState(left || 5);
  const save = () => {
    const next = stock === 'plenty' ? undefined : stock === 'out' ? 0 : few;
    kitchen.runOut(id, next);
    say(
      next === undefined
        ? `There’s plenty of ${name.toLowerCase()}.`
        : next
          ? `${name}: ${next} left.`
          : `${name} has run out, and the till has stopped selling it.`
    );
    onClose();
  };
  return (
    <>
      <Radios
        className="choices is-thirds"
        aria-label={`How much ${name.toLowerCase()} is left`}
        name="stock"
        value={stock}
        onChange={value => setStock(value as Stock)}
      >
        <RadioCard value="plenty" title="Plenty" hasIndicator={false} />
        <RadioCard value="few" title="A few left" hasIndicator={false} />
        <RadioCard value="out" title="Run out" hasIndicator={false} />
      </Radios>
      {stock === 'few' && (
        <NumberInput
          label="How many?"
          min={1}
          max={MOST}
          value={few}
          onChange={setFew}
          labels={{ decrease: 'One less', increase: 'One more' }}
        />
      )}
      <Button color="primary" isFullwidth onClick={save}>
        Save
      </Button>
    </>
  );
}

export function MenuPage() {
  useTitle('Menu');
  const { left } = useLunch();
  const [changing, setChanging] = useState<string>();
  const { title, text } = menuText(left);
  const close = () => setChanging(undefined);
  return (
    <div className="page">
      <PageHead title={title} text={text} />
      <Sheet className="stock">
        <ul>
          {MENU.map(({ id, name, cents, station, minutes }) => (
            <li key={id}>
              <span>
                <strong>{name}</strong>
                <span className="is-quiet">
                  {money(cents)}, {stationLine(station)}, {minutes} min
                </span>
              </span>
              <Button
                color={left[id] === 0 ? 'primary' : undefined}
                aria-label={`${name}: ${stockText(left[id])}. Change`}
                onClick={() => setChanging(id)}
              >
                {stockText(left[id])}
              </Button>
            </li>
          ))}
        </ul>
      </Sheet>
      <Modal
        className="room-dialog"
        active={changing !== undefined}
        onClose={close}
        modalCardTitle={changing ? itemOf(changing).name : ''}
        type="card"
        portal
      >
        {changing && (
          <StockForm
            item={itemOf(changing)}
            left={left[changing]}
            onClose={close}
          />
        )}
      </Modal>
    </div>
  );
}
