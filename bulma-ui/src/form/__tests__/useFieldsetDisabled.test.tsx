import { render, renderHook, screen } from '@testing-library/react';
// Imported from the package root, as an app imports it (#2632).
import { Fieldset, useFieldsetDisabled } from '../../index';

/** Writes what the hook returns for `disabled`, under a test id. */
const Probe = ({ id, disabled }: { id: string; disabled?: boolean }) => (
  <span data-testid={id}>{String(useFieldsetDisabled(disabled))}</span>
);

const read = (id: string) => screen.getByTestId(id).textContent;

describe('useFieldsetDisabled', () => {
  it('is exported from the package root', () => {
    expect(typeof useFieldsetDisabled).toBe('function');
  });

  it('returns the prop outside a Fieldset, and false without one', () => {
    expect(
      renderHook(() => useFieldsetDisabled(undefined)).result.current
    ).toBe(false);
    expect(renderHook(() => useFieldsetDisabled(true)).result.current).toBe(
      true
    );
    expect(renderHook(() => useFieldsetDisabled(false)).result.current).toBe(
      false
    );
  });

  it('follows a disabled Fieldset when the prop is left undefined', () => {
    render(
      <Fieldset disabled legend="Off">
        <Probe id="inherited" />
      </Fieldset>
    );
    expect(read('inherited')).toBe('true');
  });

  it('lets the prop win inside a disabled Fieldset, false included', () => {
    render(
      <Fieldset disabled legend="Off">
        <Probe id="own-false" disabled={false} />
        <Probe id="own-true" disabled />
      </Fieldset>
    );
    expect(read('own-false')).toBe('false');
    expect(read('own-true')).toBe('true');
  });

  it('follows a disabled Fieldset in its message, which the browser disables too', () => {
    render(<Fieldset disabled legend="Off" message={<Probe id="message" />} />);
    expect(read('message')).toBe('true');
  });

  it('is false inside a Fieldset that is not disabled', () => {
    render(
      <Fieldset legend="On">
        <Probe id="enabled" />
      </Fieldset>
    );
    expect(read('enabled')).toBe('false');
  });

  it('is true inside a Fieldset nested in a disabled one', () => {
    render(
      <Fieldset disabled legend="Outer">
        <Fieldset legend="Inner">
          <Probe id="nested" />
        </Fieldset>
      </Fieldset>
    );
    expect(read('nested')).toBe('true');
  });

  it("reads the legend's state from outside its Fieldset", () => {
    render(
      <>
        <Fieldset disabled legend={<Probe id="legend-top" />} />
        <Fieldset disabled legend="Outer">
          <Fieldset disabled legend={<Probe id="legend-nested" />} />
        </Fieldset>
      </>
    );
    // The browser leaves a disabled fieldset's own legend enabled, and
    // disables it inside a disabled fieldset.
    expect(read('legend-top')).toBe('false');
    expect(read('legend-nested')).toBe('true');
  });

  it('reads nothing from a plain fieldset', () => {
    render(
      <fieldset disabled>
        <Probe id="plain" />
      </fieldset>
    );
    expect(read('plain')).toBe('false');
  });
});
