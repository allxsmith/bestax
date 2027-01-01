import { useState } from 'react';
import { Link, useSearchParams, useHref } from 'react-router';
import {
  Box,
  Button,
  Container,
  CopyButton,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Section,
  Select,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { useSaved } from '../blocks/saved-items';
import { formatMoney } from '../blocks/store-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { focusOn, useFocusAfterRemoval } from '../composites/focus';
import { PieceGrid } from '../composites/PieceGrid';
import { isOneSize, pieces, type Piece } from '../data/products';
import { useShopping } from '../shopping';
import { savedPieces, useStock } from '../stores';

/** Under a saved piece: a color and size to pick, and a button that adds it. */
function SavedActions({ piece }: { piece: Piece }) {
  const stock = useStock();
  const { add } = useShopping();
  const [picked, setPicked] = useState('');
  const [missing, setMissing] = useState(false);
  const field = `pick-${piece.id}`;
  const choices = piece.colors.flatMap(({ name: color }) =>
    piece.sizes
      .filter(size => stock(piece, color, size) > 0)
      .map(size => ({ color, size, value: `${color}/${size}` }))
  );
  const choice = choices.find(({ value }) => value === picked);
  return (
    <>
      <Flex gap="2" mt="3" flexWrap="wrap">
        <Select
          id={field}
          size="small"
          aria-label={`${isOneSize(piece) ? 'Color' : 'Color and size'} of the ${piece.name}`}
          value={choice ? picked : ''}
          color={missing ? 'danger' : undefined}
          aria-invalid={missing || undefined}
          message={missing ? 'Pick one first.' : undefined}
          messageColor="danger"
          onChange={event => {
            setPicked(event.target.value);
            setMissing(false);
          }}
        >
          <option value="">
            {choices.length === 0
              ? 'Sold out'
              : isOneSize(piece)
                ? 'Pick a color'
                : 'Pick a size'}
          </option>
          {choices.map(({ color, size, value }) => (
            <option key={value} value={value}>
              {isOneSize(piece) ? color : `${color}, ${size}`}
            </option>
          ))}
        </Select>
        <Button
          size="small"
          color="primary"
          disabled={choices.length === 0}
          aria-label={`Add the ${piece.name} to your bag`}
          onClick={() => {
            if (choice) add(piece, choice.color, choice.size);
            else {
              setMissing(true);
              focusOn(field);
            }
          }}
        >
          <Icon name="bag-shopping" />
          <span>Add</span>
        </Button>
      </Flex>
      {piece.was !== undefined && (
        <Paragraph
          textSize="7"
          textColor="success"
          colorShade="on-scheme"
          mt="2"
        >
          <Icon name="tag" size="small" />{' '}
          {formatMoney(piece.was - piece.price)} off right now
        </Paragraph>
      )}
    </>
  );
}

/** The pieces kept for later, or a list someone shared by its link. */
export function Saved() {
  const user = useSession()?.user;
  const saved = useSaved(savedPieces);
  const [params] = useSearchParams();
  const shared = params.get('list');
  const list = pieces(shared === null ? saved.ids : shared.split(','));
  const count = list.length === 1 ? '1 piece' : `${String(list.length)} pieces`;
  useFocusAfterRemoval(list.length, 'saved-title');
  const missing = list.filter(piece => !saved.has(piece.id));
  const listHref = useHref(`/saved?list=${saved.ids.join(',')}`);
  const listAddress = new URL(listHref, window.location.href).href;
  return (
    <Section>
      <Container>
        <Flex
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap="3"
          mb="5"
        >
          <div>
            <DisplayTitle
              id="saved-title"
              tabIndex={-1}
              as="h1"
              textSize="1"
              mb="2"
            >
              {shared === null ? 'Saved' : 'A list for you'}
            </DisplayTitle>
            <Paragraph>
              {shared === null
                ? `${count} you are thinking about.`
                : `${count} someone picked out.`}
            </Paragraph>
          </div>
          {shared === null
            ? list.length > 0 && (
                <CopyButton
                  value={listAddress}
                  labels={{
                    copy: 'Copy a link to this list',
                    copied: 'Link copied',
                  }}
                  showLabel
                />
              )
            : missing.length > 0 && (
                <Button
                  color="primary"
                  onClick={() => {
                    missing.forEach(({ id }) => saved.toggle(id));
                    focusOn('saved-title');
                  }}
                >
                  <Icon name="heart" />
                  <span>Save them all</span>
                </Button>
              )}
        </Flex>
        {shared === null && !user && list.length > 0 && (
          <Box shadow="shadowless" bgColor="info" backgroundColorShade="soft">
            <Flex alignItems="center" flexWrap="wrap" gap="3">
              <Paragraph flexGrow="1">
                <Icon name="circle-info" /> Saved pieces stay in this browser.
                Sign in and your orders are here too.
              </Paragraph>
              <Button as={Link} to="/sign-in?next=/saved" size="small">
                Sign in
              </Button>
            </Flex>
          </Box>
        )}
        {list.length === 0 ? (
          <Box>
            <EmptyState
              icon={<Icon name="heart" size="large" />}
              color="primary"
              title="Nothing saved yet"
              titleAs="h2"
              description="Tap the heart on any piece to keep it here."
            >
              <Button as={Link} to="/shop" color="primary">
                Shop everything
              </Button>
            </EmptyState>
          </Box>
        ) : (
          <PieceGrid
            pieces={list}
            headingAs="h2"
            under={piece => <SavedActions piece={piece} />}
          />
        )}
      </Container>
    </Section>
  );
}
