import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Block, Command, Icon } from '@allxsmith/bestax-bulma';
import { formatMoney } from '../blocks/store-kit';
import { ANSWERS } from '../data/help';
import { CATEGORIES } from '../data/products';
import { searchPieces } from '../search';
import { pieceHref } from './PieceCard';
import { PiecePicture } from './Pictures';

/** The shop's search: pieces as you type, sections to browse, and answers from the help page. */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const words = query.trim().toLowerCase();
  const found = searchPieces(query).slice(0, 5);
  const categories = CATEGORIES.filter(name =>
    name.toLowerCase().includes(words)
  ).slice(0, 3);
  const answers = words
    ? ANSWERS.filter(({ question }) =>
        question.toLowerCase().includes(words)
      ).slice(0, 2)
    : [];
  const nothing = !found.length && !categories.length && !answers.length;
  return (
    <Command.Dialog
      label="Search Hemlark"
      open={open}
      onOpenChange={onOpenChange}
      shortcut="mod+k"
      query={query}
      onQueryChange={setQuery}
      onSelect={to => void navigate(to)}
    >
      <Command.Input
        placeholder="Search Hemlark"
        iconLeftName="magnifying-glass"
      />
      {nothing ? (
        <Command.Empty>
          Nothing matches “{query.trim()}”. Try a color, or a cloth.
        </Command.Empty>
      ) : (
        <Command.List>
          {found.length > 0 && (
            <Command.Group label={words ? 'Pieces' : 'Most loved'}>
              {found.map(piece => (
                <Command.Item
                  key={piece.id}
                  value={pieceHref(piece)}
                  icon={
                    <Block mb="0" className="search-picture">
                      <PiecePicture piece={piece} />
                    </Block>
                  }
                  description={piece.category}
                  hint={formatMoney(piece.price)}
                >
                  {piece.name}
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {(categories.length > 0 || found.length > 0) && (
            <Command.Group label="Browse">
              {words && found.length > 0 && (
                <Command.Item
                  value={`/shop?q=${encodeURIComponent(query.trim())}`}
                  icon={<Icon name="magnifying-glass" />}
                >
                  Every piece for “{query.trim()}”
                </Command.Item>
              )}
              {categories.map(name => (
                <Command.Item
                  key={name}
                  value={`/shop?category=${encodeURIComponent(name)}`}
                  icon={<Icon name="shirt" />}
                >
                  {name}
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {answers.length > 0 && (
            <Command.Group label="Help">
              {answers.map(({ question }) => (
                <Command.Item
                  key={question}
                  value={`/help?q=${encodeURIComponent(question)}`}
                  icon={<Icon name="circle-question" />}
                >
                  {question}
                </Command.Item>
              ))}
            </Command.Group>
          )}
        </Command.List>
      )}
    </Command.Dialog>
  );
}
