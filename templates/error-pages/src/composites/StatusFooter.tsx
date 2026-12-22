import { Link as RouterLink } from 'react-router';
import {
  Container,
  Flex,
  Footer,
  Icon,
  IconText,
  Link,
} from '@allxsmith/bestax-bulma';
import { SITE } from '../content';

const LINKS: Array<[icon: string, label: string, to: string]> = [
  ['bell', 'Subscribe', '?subscribe=email'],
  ['rss', 'RSS feed', '?subscribe=rss'],
  ['clock-rotate-left', 'History', '/history'],
];

/** The status site's foot: who this is, and the ways to keep up. */
export function StatusFooter() {
  return (
    <Footer bgColor="scheme-main-bis" py="5" mt="6">
      <Container>
        <Flex
          flexWrap="wrap"
          justifyContent="space-between"
          alignItems="center"
          gap="4"
          textSize="7"
        >
          <span>
            © 2026 {SITE.name}, an invented service made for a bestax template.
          </span>
          <Flex
            as="nav"
            aria-label="Keep up"
            flexWrap="wrap"
            columnGap="5"
            rowGap="2"
          >
            {LINKS.map(([icon, label, to]) => (
              <Link
                key={label}
                as={RouterLink}
                to={to}
                preventScrollReset={to.startsWith('?')}
                textColor="inherit"
              >
                <IconText gap="1">
                  <Icon name={icon} textColor="grey" />
                  <span>{label}</span>
                </IconText>
              </Link>
            ))}
          </Flex>
        </Flex>
      </Container>
    </Footer>
  );
}
