/**
 * The words the runtime's `Intl` marks a morning and an afternoon hour with
 * in `locale`, or empty where it writes none. They come from the runtime's
 * locale data, which ICU builds spell differently: Persian's afternoon is
 * ب.ظ. in one and بعدازظهر in another (#2403). So a test of a locale with
 * words of its own reads them here rather than pinning one spelling, and
 * checks they aren't AM and PM, so a wheel that falls back to those fails.
 */
export const dayPeriods = (locale: string): [string, string] => {
  const format = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    hour12: true,
  });
  const word = (hour: number) =>
    format
      .formatToParts(new Date(2021, 0, 1, hour))
      .find(part => part.type === 'dayPeriod')?.value ?? '';
  return [word(10), word(15)];
};
