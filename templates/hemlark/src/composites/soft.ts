/** A button's soft shade of a color, which follows the page into dark mode. */
export const soft = (color: 'primary' | 'danger') =>
  ({
    bgColor: color,
    backgroundColorShade: 'soft',
    textColor: color,
    colorShade: 'on-scheme',
  }) as const;
