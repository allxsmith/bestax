/**
 * A row of customers' names as wordmarks, each beside an icon, under a line
 * that says who they are: two across while the grid is as narrow as a
 * phone, three at a tablet's width and six at a desktop's (Bulma's fixed
 * grid counts its columns by its own width). Each wordmark is its icon, a
 * gap, then its name, which wraps under itself rather than under the icon.
 * A phone sets them a size smaller. Below the desktop breakpoint the
 * wordmarks start at their column's left edge, so each column's icons line
 * up, and from it up each is centered in its cell.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  Cell,
  Container,
  Grid,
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
            <Cell key={logo.name} textAlignDesktop="centered">
              {/*
                The icon and the name are two flex items on one line, so a
                long name wraps under itself; display names the flex
                container, without which flexWrap gives no class. A word too
                wide for the cell even at a phone's smaller size breaks
                rather than run into the next one, which no helper does.
              */}
              <IconText
                iconProps={{ name: logo.icon }}
                display="inline-flex"
                flexWrap="nowrap"
                textSize="5"
                textSizeMobile="6"
                textWeight="semibold"
                textColor="grey"
                style={{ overflowWrap: 'anywhere' }}
              >
                {logo.name}
              </IconText>
            </Cell>
          ))}
        </Grid>
      </Container>
    </Section>
  );
}
