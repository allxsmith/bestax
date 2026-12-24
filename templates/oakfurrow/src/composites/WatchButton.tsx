// Watch: a panel of the customer's lists, each ticked where it has the stock.
import {
  Block,
  Button,
  Checkbox,
  Icon,
  Paragraph,
  Popover,
  Span,
} from '@allxsmith/bestax-bulma';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useSavedChoice } from '../blocks/fintech-kit';
import { brokerApi, type Watchlist } from '../api';

function InList({ list, symbol }: { list: Watchlist; symbol: string }) {
  const { value, choose, error } = useSavedChoice(
    list.symbols.includes(symbol),
    on => brokerApi.watch(list.id, symbol, on)
  );
  return (
    <Block mb="2">
      <Checkbox
        checked={value}
        onChange={event => void choose(event.target.checked)}
      >
        {' '}
        {list.name}
      </Checkbox>
      {error && (
        <Paragraph
          role="alert"
          textSize="7"
          textColor="danger"
          colorShade="on-scheme"
        >
          {error}
        </Paragraph>
      )}
    </Block>
  );
}

export function WatchButton({
  symbol,
  lists,
}: {
  symbol: string;
  lists: Watchlist[];
}) {
  const watched = lists.some(({ symbols }) => symbols.includes(symbol));
  // The page's heading wraps where it's narrow, which moves the button from
  // the right to the left. The panel opens toward the side with room.
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isLeft, setIsLeft] = useState(false);
  const place = () => {
    const box = buttonRef.current?.getBoundingClientRect();
    if (box) setIsLeft(box.left < window.innerWidth / 2);
  };
  return (
    <Popover
      position={isLeft ? 'bottom-left' : 'bottom-right'}
      onOpenChange={place}
      trigger={
        <Button ref={buttonRef}>
          <Icon
            name={watched ? 'fas fa-star' : 'far fa-star'}
            textColor={watched ? 'warning' : undefined}
          />
          <Span>{watched ? 'Watching' : 'Watch'}</Span>
        </Button>
      }
    >
      <Popover.Header>Watch {symbol} in</Popover.Header>
      <Popover.Body>
        {lists.map(list => (
          <InList key={list.id} list={list} symbol={symbol} />
        ))}
        <Link to="/app/watchlists">Your watchlists</Link>
      </Popover.Body>
    </Popover>
  );
}
