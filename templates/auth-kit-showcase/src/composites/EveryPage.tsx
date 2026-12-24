import { Link } from 'react-router';
import {
  Block,
  Box,
  Cell,
  Flex,
  Grid,
  Icon,
  IconText,
  Menu,
  Paragraph,
  Tag,
} from '@allxsmith/bestax-bulma';
import type { PageGroup } from '../content';

/**
 * Every page of the kit, in groups the way a visitor meets them, each a
 * Box with a menu of links. A page behind sign-in shows a lock until the
 * visitor signs in, a page for signed-out visitors shows a way out while
 * they're signed in, and one for some roles names them.
 */
export function EveryPage({
  groups,
  signedIn,
}: {
  groups: PageGroup[];
  signedIn: boolean;
}) {
  return (
    <Grid
      isFixed
      fixedCols={1}
      fixedColsTablet={2}
      fixedColsDesktop={4}
      gap={5}
    >
      {groups.map(group => (
        <Cell key={group.title}>
          <Box fullHeight p="4" mb="0">
            <Menu>
              <Menu.Label>
                <IconText
                  iconProps={{ name: group.icon }}
                  display="inline-flex"
                  flexWrap="nowrap"
                >
                  {group.title}
                </IconText>
              </Menu.Label>
              <Menu.List>
                {group.pages.map(link => (
                  <Menu.Item key={link.path} as={Link} to={link.path}>
                    <Flex alignItems="center" gap="2">
                      <Block mb="0" flexGrow="1">
                        <Paragraph>{link.title}</Paragraph>
                        <Paragraph
                          fontFamily="code"
                          textSize="7"
                          textColor="grey"
                        >
                          {link.path}
                        </Paragraph>
                      </Block>
                      {link.roles && (
                        <Tag isRounded size="normal">
                          {link.roles}
                        </Tag>
                      )}
                      {link.signedIn && !signedIn && (
                        <Icon
                          name="lock"
                          size="small"
                          textColor="grey"
                          aria-label="Sign in first"
                          role="img"
                        />
                      )}
                      {link.signedOut && signedIn && (
                        <Icon
                          name="right-from-bracket"
                          size="small"
                          textColor="grey"
                          aria-label="Sign out first"
                          role="img"
                        />
                      )}
                    </Flex>
                  </Menu.Item>
                ))}
              </Menu.List>
            </Menu>
          </Box>
        </Cell>
      ))}
    </Grid>
  );
}
