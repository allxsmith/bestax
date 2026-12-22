import { onFrame } from '../clock';

describe('the frame clock', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs one loop for every subscriber, and stops when the last one leaves', () => {
    const request = vi.spyOn(window, 'requestAnimationFrame');
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = onFrame(first);
    const stopSecond = onFrame(second);
    expect(request).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(16);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    // The time it's given is the one `performance.now()` reads.
    expect(first).toHaveBeenCalledWith(performance.now());

    stopFirst();
    vi.advanceTimersByTime(16);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);

    stopSecond();
    expect(cancel).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(64);
    expect(second).toHaveBeenCalledTimes(2);
    // Leaving twice does nothing more.
    stopSecond();
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('lets a tick leave as it runs, and ends the loop with it', () => {
    const request = vi.spyOn(window, 'requestAnimationFrame');
    const calls: number[] = [];
    const stop = onFrame(now => {
      calls.push(now);
      stop();
    });
    vi.advanceTimersByTime(64);
    expect(calls).toHaveLength(1);
    expect(request).toHaveBeenCalledTimes(1);
  });
});
