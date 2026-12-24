import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Dropdown,
  Flex,
  Icon,
  IconButton,
  Link,
  Section,
  Span,
  Strong,
  Tabs,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle } from '../blocks/color-scheme';
import { SECTIONS, SITE, storyOf } from '../content';
import { Wordmark } from './Wordmark';

/** The section the page on show belongs to: its own, or its story's. */
function useCurrentSection() {
  const { pathname } = useLocation();
  const [, kind, id] = pathname.split('/');
  if (kind === 'sections') return id;
  if (kind === 'stories') return storyOf(id)?.section;
  return undefined;
}

/**
 * The magazine's head. From the desktop up: the issue at the left, the
 * wordmark in the middle, and search, the color scheme and Subscribe at the
 * right. Below it the wordmark moves left, and Subscribe and the rest of
 * the site fold into a menu. Under both, the sections as navigation tabs,
 * which scroll sideways where they don't fit. The narrowest phones leave the
 * color scheme to the footer, which has it too.
 */
export function Masthead() {
  const current = useCurrentSection();
  const navigate = useNavigate();
  return (
    <header>
      <Section py="4">
        <Container>
          <Columns isMobile isVCentered gap="2">
            <Column visibilityTouch="hidden">
              <Span textSize="7" textColor="grey">
                {SITE.issueDate} · <Strong>{SITE.issue}</Strong>
              </Span>
            </Column>
            <Column isNarrow>
              <Link
                as={RouterLink}
                to="/"
                aria-label={`${SITE.name}, front page`}
              >
                <Span visibilityTouch="hidden">
                  <Wordmark />
                </Span>
                <Span visibilityDesktop="hidden">
                  <Wordmark small />
                </Span>
              </Link>
            </Column>
            <Column>
              <Flex justifyContent="flex-end" alignItems="center" gap="2">
                <IconButton
                  as={RouterLink}
                  to="/search"
                  icon={<Icon name="magnifying-glass" />}
                  aria-label="Search"
                />
                <Span className="masthead-scheme">
                  <SchemeToggle />
                </Span>
                <Button
                  as={RouterLink}
                  to="/subscribe"
                  color="primary"
                  visibilityTouch="hidden"
                >
                  <Icon name="envelope-open-text" />
                  <span>Subscribe</span>
                </Button>
                <Span visibilityDesktop="hidden">
                  <Dropdown right icon="bars" label="Menu">
                    <Dropdown.Item
                      as="button"
                      onClick={() => void navigate('/subscribe')}
                    >
                      Subscribe
                    </Dropdown.Item>
                    <Dropdown.Item
                      as="button"
                      onClick={() => void navigate('/#letter')}
                    >
                      The Sunday letter
                    </Dropdown.Item>
                    <Dropdown.Divider />
                    {SECTIONS.map(section => (
                      <Dropdown.Item
                        key={section.id}
                        as="button"
                        onClick={() => void navigate(`/sections/${section.id}`)}
                      >
                        {section.label}
                      </Dropdown.Item>
                    ))}
                  </Dropdown>
                </Span>
              </Flex>
            </Column>
          </Columns>
        </Container>
      </Section>
      <nav aria-label="Sections">
        <Tabs align="centered" mb="0">
          <ul>
            {SECTIONS.map(section => {
              const active = section.id === current;
              return (
                <Tabs.Item key={section.id} active={active}>
                  <RouterLink
                    to={`/sections/${section.id}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    {section.label}
                  </RouterLink>
                </Tabs.Item>
              );
            })}
          </ul>
        </Tabs>
      </nav>
    </header>
  );
}
