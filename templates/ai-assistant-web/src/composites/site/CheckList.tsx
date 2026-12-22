import { Icon, IconText, Span, Stack } from '@allxsmith/bestax-bulma';

/** A short list of points, each behind a check mark. */
export function CheckList({ points }: { points: string[] }) {
  return (
    <Stack as="ul" gap="2">
      {points.map(point => (
        <li key={point}>
          <IconText>
            <Icon name="check" textColor="primary" colorShade="on-scheme" />
            <Span>{point}</Span>
          </IconText>
        </li>
      ))}
    </Stack>
  );
}
