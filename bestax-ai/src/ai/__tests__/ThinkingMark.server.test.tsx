// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { ThinkingMark } from '../ThinkingMark';

describe('ThinkingMark on the server', () => {
  it('renders an image as decoration, with its effects and its loop’s length', () => {
    const html = renderToString(<ThinkingMark src="/logo.svg" />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('src="/logo.svg"');
    expect(html).toContain('is-squish');
    expect(html).toContain('is-turn');
    expect(html).toContain('--bulma-thinking-mark-duration:3200ms');
  });

  it('renders a series of shapes as its first shape, ready to morph', () => {
    const html = renderToString(
      <ThinkingMark
        label="Thinking"
        effects={[]}
        frames={[
          { viewBox: '0 0 10 10', paths: [{ d: 'M0 0 L10 0 L10 10 Z' }] },
          { viewBox: '0 0 10 10', paths: [{ d: 'M5 0 L10 10 L0 10 Z' }] },
        ]}
      />
    );
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Thinking"');
    expect(html).toContain('d="M0 0 L10 0 L10 10 Z"');
    expect(html).toContain('data-layer="0"');
    expect(html).not.toContain('M5 0 L10 10 L0 10 Z');
  });
});
