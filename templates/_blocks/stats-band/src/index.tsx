/**
 * A band of a few big figures, each under its icon: years in business,
 * customers, a rating. On primary, or on primary's soft shade.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  Cell,
  Grid,
  Container,
  Icon,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';

export interface Figure {
  icon: string;
  value: string;
  label: string;
}

export function StatsBand({
  figures,
  tone = 'soft',
  label = 'In numbers',
}: {
  figures: Figure[];
  /** `primary` for white figures on primary, `soft` for primary figures on its soft shade. */
  tone?: 'primary' | 'soft';
  /** What a screen reader calls the band. */
  label?: string;
}) {
  const onPrimary = tone === 'primary';
  return (
    <Section
      aria-label={label}
      bgColor="primary"
      backgroundColorShade={onPrimary ? undefined : 'soft'}
    >
      <Container>
        <Grid
          isFixed
          fixedCols={2}
          fixedColsDesktop={4}
          gap={5}
          textAlign="centered"
        >
          {figures.map(figure => (
            <Cell key={figure.label}>
              <Icon
                name={figure.icon}
                size="large"
                textSize="4"
                textColor={onPrimary ? 'white' : 'primary'}
                colorShade={onPrimary ? undefined : 'on-scheme'}
              />
              <Title
                as="p"
                textSize="3"
                textWeight="bold"
                mt="2"
                mb="1"
                textColor={onPrimary ? 'white' : 'primary'}
                colorShade={onPrimary ? undefined : 'on-scheme'}
              >
                {figure.value}
              </Title>
              <Paragraph
                textColor={onPrimary ? 'primary' : undefined}
                colorShade={onPrimary ? '90' : undefined}
              >
                {figure.label}
              </Paragraph>
            </Cell>
          ))}
        </Grid>
      </Container>
    </Section>
  );
}
