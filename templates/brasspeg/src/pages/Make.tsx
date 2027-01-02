import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Button,
  Checkbox,
  Icon,
  IconButton,
  Progress,
  SegmentedControl,
  Slider,
  Span,
} from '@allxsmith/bestax-bulma';
import { Board, cutWords } from '../composites/Board';
import { Key } from '../composites/Key';
import { Panel } from '../composites/Panel';
import { Secret } from '../composites/Secret';
import { useNewKey } from '../composites/useNewKey';
import { useTitle } from '../composites/useTitle';
import { useVault } from '../composites/useVault';
import {
  flipsOf,
  LENGTHS,
  makePassword,
  RECIPES,
  type Recipe,
  type RecipeKind,
} from '../vault/maker';
import { howHard } from '../vault/strength';
import { WORDS } from '../vault/words';

const KINDS: { value: RecipeKind; label: string; unit: string }[] = [
  { value: 'words', label: 'Words', unit: 'word' },
  { value: 'letters', label: 'Letters and symbols', unit: 'character' },
  { value: 'numbers', label: 'Numbers', unit: 'digit' },
];

/** What each kind can have in it, by the recipe's own names. */
const CHOICES: Record<RecipeKind, [string, string][]> = {
  words: [
    ['hasCapital', 'A capital letter'],
    ['hasNumber', 'A number'],
    ['hasHyphens', 'Hyphens between'],
    ['hasSymbol', 'A symbol'],
  ],
  letters: [
    ['hasCapitals', 'Capital letters'],
    ['hasNumbers', 'Numbers'],
    ['hasSymbols', 'Symbols'],
  ],
  numbers: [],
};

const HOW: Record<RecipeKind, string> = {
  words: `Each word comes from a list of ${WORDS.length.toLocaleString('en-US')}, picked at random, so it’s worth ten coin flips. We leave the capital, the number and the symbol out of the count.`,
  letters:
    'Each character is picked at random from the ones you allow. We leave out l, I, O, 0 and 1, which are easy to mix up.',
  numbers:
    'Each digit is worth a little over three coin flips, so this is for a PIN that locks after a few wrong tries, never for a login.',
};

/** How many made ones the page remembers. */
const KEPT = 5;
/** What a whole bar stands for, unless one of them is worth more. */
const BAR_FLIPS = 80;

/** Two shorter, yours, and one longer, as far as the slider goes. */
function around({ kind, length }: Recipe) {
  const { min, max } = LENGTHS[kind];
  const start = Math.max(min, Math.min(length - 2, max - 3));
  return Array.from({ length: 4 }, (_, at) => start + at);
}

export function Make() {
  useTitle('Make one');
  const { copyText, handOver, made, setMade } = useVault();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState<Recipe>(RECIPES.words);
  const [password, setPassword] = useState(() => makePassword(RECIPES.words));
  const key = useNewKey(password);
  const { kind, length } = recipe;
  const { unit } = KINDS.find(each => each.value === kind)!;
  const { min, max } = LENGTHS[kind];
  const lengths = around(recipe).map(each => ({
    each,
    flips: flipsOf({ ...recipe, length: each }),
  }));
  const most = Math.max(BAR_FLIPS, ...lengths.map(({ flips }) => flips));

  const keep = () => setMade([password, ...made].slice(0, KEPT));
  const change = (next: Recipe) => {
    setRecipe(next);
    setPassword(makePassword(next));
  };

  return (
    <>
      <Board className="maker">
        <div>
          <h1 className="rail-title">A new password</h1>
          <p className="made" aria-live="polite">
            <Secret value={password} />
          </p>
          <div className="maker-actions">
            <Button
              color="primary"
              onClick={() => {
                if (!made.includes(password)) keep();
                void copyText('The password', password);
              }}
            >
              <Icon name="copy" size="small" />
              <Span>Copy</Span>
            </Button>
            <Button
              isOutlined
              onClick={() => {
                if (!made.includes(password)) keep();
                setPassword(makePassword(recipe));
              }}
            >
              <Icon name="arrows-rotate" size="small" />
              <Span>Another</Span>
            </Button>
            <Button
              isOutlined
              onClick={() => {
                handOver(password);
                void navigate('/items/new');
              }}
            >
              <Icon name="plus" size="small" />
              <Span>Save with a login</Span>
            </Button>
          </div>
        </div>
        <div className="maker-key">
          {key && (
            <>
              <Key shape={key} length="23rem" isFlat />
              <p>
                <strong>{cutWords(key.cuts)}.</strong>{' '}
                <span>{howHard(key.cuts)}.</span>
              </p>
            </>
          )}
        </div>
      </Board>
      <div className="two-columns is-even">
        <Panel title="What it’s made of" isPadded>
          <SegmentedControl
            aria-label="What it’s made of"
            value={kind}
            onChange={value => change(RECIPES[value as RecipeKind])}
            color="primary"
            className="kinds"
          >
            {KINDS.map(({ value, label }) => (
              <SegmentedControl.Segment key={value} value={value}>
                {label}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
          <div className="how-many">
            <div className="how-many-head" aria-hidden="true">
              <span>How many {unit}s</span>
              <span>{length}</span>
            </div>
            <Slider
              ariaLabel={`How many ${unit}s`}
              color="primary"
              min={min}
              max={max}
              value={length}
              onChange={next => change({ ...recipe, length: next })}
            />
            <div className="how-many-ends" aria-hidden="true">
              <span>{min}</span>
              <span>{max}</span>
            </div>
          </div>
          <div className="ticks">
            {CHOICES[kind].map(([name, label]) => (
              <Checkbox
                key={name}
                color="primary"
                checked={Boolean(recipe[name as keyof Recipe])}
                onChange={event =>
                  change({ ...recipe, [name]: event.target.checked })
                }
              >
                {' '}
                {label}
              </Checkbox>
            ))}
          </div>
        </Panel>
        <Panel
          title="How hard it is to guess"
          text="For someone who knows it came from this page and these settings."
          isPadded
        >
          <ul className="flips">
            {lengths.map(({ each, flips }) => {
              const isYours = each === length;
              const words = `${each} ${unit}s${isYours ? ', yours' : ''}`;
              return (
                <li key={each} className={isYours ? 'is-yours' : undefined}>
                  <span>{words}</span>
                  <Progress
                    value={flips}
                    max={most}
                    color={isYours ? 'primary' : undefined}
                    size="small"
                    aria-hidden="true"
                  />
                  <span>{flips} coin flips</span>
                </li>
              );
            })}
          </ul>
          <p className="is-quiet">{HOW[kind]}</p>
        </Panel>
      </div>
      <Panel
        title="Made since you unlocked"
        action={
          made.length > 0 && (
            <Button onClick={() => setMade([])}>
              <Icon name="trash" size="small" />
              <Span>Clear</Span>
            </Button>
          )
        }
      >
        <ul>
          {made.map(each => (
            <li key={each} className="made-one">
              <Secret value={each} />
              <IconButton
                icon="copy"
                aria-label="Copy this one"
                onClick={() => void copyText('The password', each)}
              />
            </li>
          ))}
        </ul>
        <p className="panel-foot is-quiet">
          {made.length === 0
            ? 'The ones you copy or pass over show here, until you lock the vault or close the page.'
            : 'Gone when you lock the vault or close the page.'}
        </p>
      </Panel>
    </>
  );
}
