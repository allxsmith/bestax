// Changing a demo's made-up data from a page: a change with its wait and its
// error, the switch that freezes a card, the button that puts the seed back,
// and a grid for radio cards.
import { startTransition, useRef, useState, type ReactNode } from 'react';
import { useRevalidator } from 'react-router';
import {
  Block,
  Button,
  Grid,
  Icon,
  Paragraph,
  Span,
  Switch,
} from '@allxsmith/bestax-bulma';

/**
 * A change made from a page: `run` makes it, loads the page's figures again,
 * and says whether it went through. `error` holds what went wrong.
 */
export function useChange() {
  const { revalidate } = useRevalidator();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const run = async (change: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError(undefined);
    try {
      await change();
      await revalidate();
      return true;
    } catch (thrown) {
      setError(thrown instanceof Error ? thrown.message : String(thrown));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

/**
 * A choice that saves as it's picked. `value` shows the newest pick from the
 * moment it's made until the page's own figures have caught up. Saves go one
 * at a time, so the newest pick is the last to land, and one that a newer
 * pick overtook while it waited is never sent. A pick that doesn't save goes
 * back to what is.
 */
export function useSavedChoice<T>(
  saved: T,
  save: (value: T) => Promise<unknown>
) {
  const { error, run } = useChange();
  const [picked, setPicked] = useState<{ value: T }>();
  const newestRef = useRef(0);
  const lastRef = useRef<Promise<unknown>>(Promise.resolve());
  const choose = async (value: T) => {
    const pick = ++newestRef.current;
    setPicked({ value });
    const turn = lastRef.current.then(async () => {
      if (pick === newestRef.current) await run(() => save(value));
    });
    lastRef.current = turn;
    await turn;
    // A router left to draw the new figures in a transition may not have drawn
    // them yet, so the pick is let go in one too, and the old figure doesn't
    // show in between.
    if (pick === newestRef.current) {
      startTransition(() => setPicked(undefined));
    }
  };
  return { value: picked ? picked.value : saved, choose, error };
}

/**
 * A switch that saves as it's flipped. It stays enabled while it saves, so
 * the focus stays on it and a second flip counts.
 */
export function SavedSwitch({
  checked,
  onSave,
  label,
  color,
  disabled,
  children,
}: {
  checked: boolean;
  /** Makes the change, and rejects when it doesn't go through. */
  onSave: (checked: boolean) => Promise<unknown>;
  /** Names the switch when the page says its words beside it. */
  label?: string;
  color?: 'info';
  disabled?: boolean;
  /** The switch's own words. */
  children?: string;
}) {
  const { value, choose, error } = useSavedChoice(checked, onSave);
  return (
    <Block mb="0">
      <Switch
        checked={value}
        color={color}
        disabled={disabled}
        aria-label={children ? undefined : label}
        onChange={event => void choose(event.target.checked)}
      >
        {children}
      </Switch>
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

/**
 * The switch that freezes a card. Freezing is instant and undone the same
 * way, so it asks nothing.
 */
export function FreezeSwitch({
  frozen,
  onFreeze,
  children,
}: {
  frozen: boolean;
  /** Makes the change, and rejects when it doesn't go through. */
  onFreeze: (frozen: boolean) => Promise<unknown>;
  /** The switch's own words, when the page doesn't say them beside it. */
  children?: string;
}) {
  return (
    <SavedSwitch
      checked={frozen}
      onSave={onFreeze}
      label="Freeze this card"
      color="info"
    >
      {children}
    </SavedSwitch>
  );
}

/** Puts the demo's data back as it started. */
export function ResetButton({ onReset }: { onReset: () => Promise<unknown> }) {
  const { busy, run } = useChange();
  return (
    <Button size="small" isLoading={busy} onClick={() => void run(onReset)}>
      <Icon name="rotate-left" />
      <Span>Reset the data</Span>
    </Button>
  );
}

/** Radio or checkbox cards in even columns, one under another on a phone. */
export function ChoiceGrid({
  columns = 2,
  children,
}: {
  columns?: 1 | 2 | 3;
  children: ReactNode;
}) {
  // The group lays its choices out in a flex row, which the grid fills.
  return (
    <Block flexGrow="1" mb="2">
      <Grid isFixed fixedColsMobile={1} fixedCols={columns} gap={3}>
        {children}
      </Grid>
    </Block>
  );
}
