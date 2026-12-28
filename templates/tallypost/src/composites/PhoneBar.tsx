// A phone's bar over a page: the menu, the page's name, search and who's
// signed in. A wide window has all of it in the column.
import { Link } from 'react-router';
import {
  AppFrame,
  FloatButton,
  Flex,
  IconButton,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { useApp } from './useApp';

export function PhoneBar({ title, note }: { title: string; note?: string }) {
  return (
    <Flex alignItems="center" gap="1" pr="2" className="phone-bar">
      <AppFrame.Burger ml="0" aria-label="Navigation" />
      <Title as="h1" textSize="5" mb="0" className="one-line">
        {title}
      </Title>
      <Span textSize="7" flexGrow="1" className="one-line">
        {note}
      </Span>
      <IconButton
        as={Link}
        to="/app/search"
        icon="magnifying-glass"
        color="text"
        aria-label="Search"
      />
    </Flex>
  );
}

/** A phone's New message, over the corner of a list. */
export function WriteButton() {
  const { write } = useApp();
  return (
    <FloatButton
      id="new-message-phone"
      color="primary"
      aria-label="New message"
      icon="pen-to-square"
      onClick={event => write(undefined, event.currentTarget)}
    />
  );
}
