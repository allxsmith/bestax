import { Icon, Span } from '@allxsmith/bestax-bulma';
import { LEVELS, type Level } from '../content';

/** A level's icon and its word, in its color. */
export function LevelText({ level }: { level: Level }) {
  const { label, icon, color } = LEVELS[level];
  return (
    <Span
      display="inline-flex"
      alignItems="center"
      gap="1"
      flexShrink="0"
      textSize="7"
      textWeight="semibold"
      textColor={color}
      colorShade="on-scheme"
    >
      <Icon name={icon} size="small" />
      <span>{label}</span>
    </Span>
  );
}
