// Changing a demo's made-up data from a page: a change with its wait and its
// error, the switch that freezes a card, the button that puts the seed back,
// and a grid for radio cards.
import { useRef, useState, type ReactNode } from 'react';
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
 * moment it's made until the page's own figures have it, so a slower save of
 * an older pick never takes it back, and a pick that doesn't save goes back
 * to what is.
 */
export function useSavedChoice<T>(
  saved: T,
  save: (value: T) => Promise<unknown>
) {
  const { error, run } = useChange();
  const [picked, setPicked] = useState<{ value: T }>();
  const [saving, setSaving] = useState(0);
  const newestRef = useRef(0);
  if (picked && !saving && picked.value === saved) setPicked(undefined);
  const choose = async (value: T) => {
    const pick = ++newestRef.current;
    setPicked({ value });
    setSaving(count => count + 1);
    const done = await run(() => save(value));
    setSaving(count => count - 1);
    if (!done && pick === newestRef.current) setPicked(undefined);
  };
  return { value: picked ? picked.value : saved, choose, error };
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
  const { busy, error, run } = useChange();
  return (
    <Block mb="0">
      <Switch
        checked={frozen}
        color="info"
        aria-label={children ? undefined : 'Freeze this card'}
        onChange={event => {
          const { checked } = event.target;
          // Left enabled while it saves, so the focus stays on it.
          if (!busy) void run(() => onFreeze(checked));
        }}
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
