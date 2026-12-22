import { IconText, Span, Stack } from '@allxsmith/bestax-bulma';

/** A short list of points, each behind a check mark. */
export function CheckList({ points }: { points: string[] }) {
  return (
    <Stack as="ul" gap="2">
      {points.map(point => (
        <li key={point}>
          <IconText
            iconProps={{
              name: 'check',
              textColor: 'primary',
              colorShade: 'on-scheme',
            }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            <Span>{point}</Span>
          </IconText>
        </li>
      ))}
    </Stack>
  );
}
