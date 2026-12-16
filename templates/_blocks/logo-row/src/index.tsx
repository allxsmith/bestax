/**
 * A row of customers' names as wordmarks, each beside an icon, under a line
 * that says who they are: two across on a phone, three on a tablet and six
 * from the desktop.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  Cell,
  Container,
  Grid,
  Icon,
  IconText,
  Paragraph,
  Section,
} from '@allxsmith/bestax-bulma';

export interface Wordmark {
  /** A Font Awesome icon's name, standing in for a logo. */
  icon: string;
  name: string;
}

export function LogoRow({
  caption,
  logos,
}: {
  caption: string;
  logos: Wordmark[];
}) {
  return (
    <Section aria-label={caption} py="6">
      <Container>
        <Paragraph textAlign="centered" textColor="grey" mb="5">
          {caption}
        </Paragraph>
        <Grid
          isFixed
          fixedCols={2}
          fixedColsTablet={3}
          fixedColsDesktop={6}
          gap={5}
        >
          {logos.map(logo => (
            <Cell key={logo.name} textAlign="centered">
              <IconText textSize="5" textWeight="semibold" textColor="grey">
                <Icon name={logo.icon} />
                <span>{logo.name}</span>
              </IconText>
            </Cell>
          ))}
        </Grid>
      </Container>
    </Section>
  );
}
