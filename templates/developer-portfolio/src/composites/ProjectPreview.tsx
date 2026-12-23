import type { ReactNode } from 'react';
import {
  Block,
  Column,
  Columns,
  Flex,
  Icon,
  Progress,
  Span,
} from '@allxsmith/bestax-bulma';
import type { Preview } from '../content';

/** A line in the terminal's font, with its spaces kept. */
const Line = ({ children }: { children: ReactNode }) => (
  <Block mb="0" className="preview-line">
    {children}
  </Block>
);

type Tone = 'success' | 'info' | 'warning' | 'danger';
const In = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <Span textColor={tone}>{children}</Span>
);

const COVERED = [
  [true, 'export function total(items) {'],
  [true, '  let sum = 0;'],
  [true, '  for (const item of items) {'],
  [false, '    if (item.free) continue;'],
  [true, '    sum += item.price;'],
  [true, '  }'],
] as const;

const SCENES: Record<Preview, { title: string; body: ReactNode }> = {
  terminal: {
    title: '~/projects',
    body: (
      <>
        <Line>
          <In tone="success">$</In> npx changelark --since v3.1.0
        </Line>
        <Line>
          <In tone="success">✔</In> Read 48 commits from 6 people
        </Line>
        <Line>
          <In tone="success">✔</In> 3 features, 9 fixes, 0 breaking
        </Line>
        <Line>
          <In tone="success">✔</In> Wrote CHANGELOG.md for{' '}
          <In tone="info">v3.2.0</In>
        </Line>
        <Line>Done in 1.8s</Line>
      </>
    ),
  },
  bars: {
    title: 'ci-report',
    body: (
      <>
        <Line>CI minutes, median of 200 runs</Line>
        <Flex justifyContent="space-between" mt="2">
          <span>before</span>
          <span>40m</span>
        </Flex>
        <Progress
          color="danger"
          size="small"
          value={40}
          max={40}
          mb="2"
          aria-label="Before: 40 minutes"
        />
        <Flex justifyContent="space-between">
          <span>kettlecache</span>
          <In tone="success">6m</In>
        </Flex>
        <Progress
          color="success"
          size="small"
          value={6}
          max={40}
          mb="0"
          aria-label="With kettlecache: 6 minutes"
        />
      </>
    ),
  },
  editor: {
    title: 'cart.ts',
    body: COVERED.map(([covered, code], index) => (
      <Line key={code}>
        <In tone={covered ? 'success' : 'danger'}>{covered ? '▎' : '▚'}</In>
        {` ${index + 1}  ${code}`}
      </Line>
    )),
  },
  panes: {
    title: 'quaywatch',
    body: (
      <Columns isMobile gap="3">
        <Column size="7">
          <Line>
            <In tone="info">api</In>
          </Line>
          <Line>200 GET /orders</Line>
          <Line>200 GET /cart</Line>
          <Line>
            <In tone="warning">429 POST /pay</In>
          </Line>
        </Column>
        <Column>
          <Line>
            <In tone="info">deploys</In>
          </Line>
          <Line>
            <In tone="success">●</In> web v812
          </Line>
          <Line>
            <In tone="success">●</In> api v455
          </Line>
          <Line>
            <In tone="warning">◐</In> job v97
          </Line>
        </Column>
      </Columns>
    ),
  },
  lint: {
    title: 'deploy.yml',
    body: (
      <>
        <Line>
          <In tone="info">deploy</In>:
        </Line>
        <Line>
          {'  replicas: '}
          <Span textColor="warning" textTransform="underlined">
            "3"
          </Span>
        </Line>
        <Line>{'  region: us-east'}</Line>
        <Block className="preview-raised" radius="normal" px="2" py="1" mt="3">
          <In tone="danger">✖</In> replicas is a number{' '}
          <In tone="success">Fix</In>
        </Block>
      </>
    ),
  },
  graph: {
    title: 'wickrun build',
    body: (
      <>
        <Line>{'lib ─┬─ ui ──┬─ web ── e2e'}</Line>
        <Line>{'     └─ api ─┘'}</Line>
        <Block mb="2" />
        <Line>
          <In tone="success">✔</In> lib, ui <In tone="info">cached</In>
        </Line>
        <Line>
          <In tone="success">✔</In> api 3.1s
        </Line>
        <Line>
          <In tone="warning">●</In> web running
        </Line>
      </>
    ),
  },
  diff: {
    title: 'driftdiff',
    body: (
      <>
        <Line>3 packages changed</Line>
        <Line>
          <In tone="success">+ date-kit 4.1.0 → 4.2.0</In>
        </Line>
        <Line>
          <In tone="warning">~ http-tiny 2.9.4 → 3.0.0</In>
        </Line>
        <Line>
          <In tone="danger">- left-trim 1.0.2</In>
        </Line>
      </>
    ),
  },
  shots: {
    title: 'snapwren',
    body: (
      <>
        <Columns isMobile gap="2" mb="2">
          {(['primary', 'success', 'primary'] as const).map((color, index) => (
            <Column key={index}>
              <Block
                className="preview-raised"
                radius="normal"
                p="2"
                mb="0"
                textAlign="centered"
              >
                <Icon name="square-check" textColor={color} size="medium" />
              </Block>
            </Column>
          ))}
        </Columns>
        <Line>1 of 3 changed</Line>
        <Line>
          <In tone="danger">0.4% of pixels</In>
        </Line>
      </>
    ),
  },
  log: {
    title: 'server.log',
    body: (
      <>
        <Line>{'{"level":"info","port":8080}'}</Line>
        <Line>
          <In tone="warning">{'{"level":"warn","ms":412}'}</In>
        </Line>
        <Line>{'{"level":"info","msg":"bye"}'}</Line>
      </>
    ),
  },
};

/**
 * A small window that shows what a project does, drawn from bestax
 * components and words. It keeps the dark scheme on a light page too, as a
 * terminal would. It's a picture, so a screen reader skips it: the words
 * beside it say what the project does.
 */
export function ProjectPreview({
  preview,
  isLarge,
}: {
  preview: Preview;
  /** The size for a page's opening. Left out, a card's. */
  isLarge?: boolean;
}) {
  const { title, body } = SCENES[preview];
  return (
    <Block
      data-theme="dark"
      aria-hidden="true"
      className="preview-window"
      radius="large"
      overflow="hidden"
      textAlign="left"
      fullHeight={!isLarge}
      mb="0"
    >
      <Flex
        alignItems="center"
        gap="1"
        px="4"
        py="2"
        className="preview-raised"
        textSize="7"
      >
        {(['danger', 'warning', 'success'] as const).map(color => (
          <Icon
            key={color}
            name="circle"
            size="small"
            textColor={color}
            features="fa-2xs"
          />
        ))}
        <Span ml="2" fontFamily="monospace">
          {title}
        </Span>
      </Flex>
      <Block
        fontFamily="monospace"
        textSize={isLarge ? '6' : '7'}
        textSizeMobile="7"
        p={isLarge ? '5' : '4'}
        mb="0"
      >
        {body}
      </Block>
    </Block>
  );
}
