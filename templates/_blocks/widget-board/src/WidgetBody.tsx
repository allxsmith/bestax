/**
 * What's on a tile: the widget's heading and the widget. A widget that throws
 * stops here, in its own tile, and one still loading shows its place.
 */
import {
  Component,
  Suspense,
  createContext,
  memo,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Button,
  Flex,
  Icon,
  Paragraph,
  Skeleton,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../lost-focus';
import { sizeOf, type Tile } from './saved';
import {
  labelsOf,
  useOptions,
  valuesOf,
  type Widget,
  type WidgetSize,
} from './widget';

export type HeadingLevel = 2 | 3 | 4;

const CornerContext = createContext<HTMLElement | null>(null);

/** Puts something small at the end of the tile's heading, such as "On, 80%". */
export function WidgetCorner({ children }: { children: ReactNode }) {
  const corner = useContext(CornerContext);
  return corner && createPortal(children, corner);
}

function Heading({
  icon,
  level,
  corner,
  children,
}: {
  icon: string;
  level: HeadingLevel;
  corner?: (element: HTMLElement | null) => void;
  children: ReactNode;
}) {
  return (
    <Flex className="widget-heading" alignItems="center" gap="1">
      <Icon name={icon} size="small" />
      <Title
        as={`h${level}` as 'h2' | 'h3' | 'h4'}
        className="widget-title"
        mb="0"
      >
        {children}
      </Title>
      {corner && <div ref={corner} className="widget-corner" />}
    </Flex>
  );
}

interface BoundaryProps {
  /** What's drawn in the widget's place once it has thrown. */
  fallback: (again: () => void, hasRetried: boolean) => ReactNode;
  /** A new one tries the widget again, such as its settings once changed. */
  resetKey: unknown;
  children: ReactNode;
}

interface BoundaryState {
  isBroken: boolean;
  hasRetried: boolean;
  resetKey: unknown;
}

/** React catches what a child throws while drawing only in a class. */
export class WidgetBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = {
    isBroken: false,
    hasRetried: false,
    resetKey: this.props.resetKey,
  };

  static getDerivedStateFromError() {
    return { isBroken: true };
  }

  static getDerivedStateFromProps(props: BoundaryProps, state: BoundaryState) {
    return props.resetKey === state.resetKey
      ? null
      : { isBroken: false, hasRetried: false, resetKey: props.resetKey };
  }

  render() {
    return this.state.isBroken
      ? this.props.fallback(
          () => this.setState({ isBroken: false, hasRetried: true }),
          this.state.hasRetried
        )
      : this.props.children;
  }
}

function Working({
  widget,
  saved,
  size,
  level,
  onName,
}: {
  widget: Widget;
  saved: Tile['settings'];
  size: WidgetSize;
  level: HeadingLevel;
  onName: (name: string) => void;
}) {
  const options = useOptions(widget);
  const settings = valuesOf(widget, options, saved);
  const name =
    widget.title?.(settings, labelsOf(options, settings)) || widget.name;
  const [corner, setCorner] = useState<HTMLElement | null>(null);
  useEffect(() => onName(name), [name, onName]);
  const Shown = widget.component;
  return (
    <>
      {!widget.isFull && (
        <Heading icon={widget.icon} level={level} corner={setCorner}>
          {name}
        </Heading>
      )}
      <div className={widget.isFull ? 'widget-full' : 'widget-content'}>
        <CornerContext.Provider value={corner}>
          <Suspense
            fallback={
              <div className="widget-loading" aria-busy="true">
                <Skeleton variant="lines" lines={2} aria-hidden />
                <span className="is-sr-only">{name} is loading</span>
              </div>
            }
          >
            <Shown settings={settings} size={size} />
          </Suspense>
        </CornerContext.Provider>
      </div>
    </>
  );
}

/** Memoed, so dragging one tile doesn't draw the rest of the board again. */
export const WidgetBody = memo(function WidgetBody({
  widget,
  tile,
  size,
  level,
  onName,
  onRemove,
}: {
  widget: Widget | undefined;
  tile: Tile;
  size: WidgetSize;
  level: HeadingLevel;
  onName: (key: string, name: string) => void;
  onRemove: (key: string) => void;
}) {
  const [named] = useState(() => (name: string) => onName(tile.key, name));
  const remove = (
    <Button size="small" onClick={() => onRemove(tile.key)}>
      Remove
    </Button>
  );

  if (!widget)
    return (
      <>
        <Heading icon="box-open" level={level}>
          {tile.widget}
        </Heading>
        <div className="widget-content">
          <div className="widget-trouble">
            <Paragraph textWeight="semibold">Not in this app anymore</Paragraph>
            <Paragraph textSize="7">
              Its place is kept in case it’s back.
            </Paragraph>
            <Flex gap="1">{remove}</Flex>
          </div>
        </div>
      </>
    );

  return (
    <WidgetBoundary
      key={widget.id}
      resetKey={tile.settings}
      fallback={(again, hasRetried) => (
        <>
          <Heading icon={widget.icon} level={level}>
            {widget.name}
          </Heading>
          <div className="widget-content">
            <div className="widget-trouble">
              <Paragraph textWeight="semibold">This widget stopped</Paragraph>
              <Paragraph textSize="7">The rest of the board is fine.</Paragraph>
              <Flex gap="1" flexWrap="wrap">
                {/* A widget whose code never arrived needs the page again,
                    since the browser keeps the failure. */}
                <Button
                  size="small"
                  onClick={event => {
                    if (hasRetried) {
                      window.location.reload();
                      return;
                    }
                    const tile = event.currentTarget.closest('li');
                    again();
                    requestAnimationFrame(() => focusIfLost(tile));
                  }}
                >
                  {hasRetried ? 'Reload the page' : 'Try again'}
                </Button>
                {remove}
              </Flex>
            </div>
          </div>
        </>
      )}
    >
      <Working
        widget={widget}
        saved={tile.settings}
        size={sizeOf({ ...tile, size }, widget)}
        level={level}
        onName={named}
      />
    </WidgetBoundary>
  );
});
