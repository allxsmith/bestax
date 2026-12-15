import { Link } from 'react-router';
import {
  Avatar,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  Hero,
  Icon,
  Media,
  Paragraph,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { authConfig, NightSky, useSession } from './blocks/auth-kit';
import { KeyShield } from './scenes/key-shield';

const FEATURES = [
  [
    'fingerprint',
    'Passkeys and autofill',
    'Real WebAuthn, checked by the mock',
  ],
  ['envelope', 'Emailed links and codes', 'A demo inbox shows what was sent'],
  ['building', 'Single sign-on', 'A stand-in identity provider'],
  [
    'key',
    'Password resets',
    'A link that works once, and signs out everywhere',
  ],
  [
    'shield-halved',
    'Guards and error pages',
    'Signed in, signed out, roles, 401, 403, 404',
  ],
  [
    'database',
    'A mock API in the browser',
    'MSW and IndexedDB, and nothing leaves the page',
  ],
] as const;

// The kit's own front page: what it does, at a glance.
export function Home() {
  const session = useSession();
  return (
    <NightSky>
      <Hero size="fullheight" color="primary">
        <Hero.Body>
          <Container>
            <Columns isVCentered isDesktop>
              <Column size="7">
                <Flex alignItems="center" gap="2" mb="5">
                  <Avatar
                    icon={<Icon name="key" />}
                    shape="rounded"
                    size="32x32"
                    color="white"
                    aria-hidden
                  />
                  <Title as="h1" textSize="5">
                    {authConfig.appName}
                  </Title>
                </Flex>
                <Title as="p" size="1" textSizeMobile="2" isSpaced>
                  Accounts, done properly, on a mock API.
                </Title>
                <SubTitle as="p" size="5" textColor="grey-lighter">
                  The auth kit: sign-up, sign-in, passkeys, emailed links,
                  single sign-on and password resets, for any bestax template.
                  Everything runs in your browser.
                </SubTitle>
                <Buttons mb="5">
                  {session ? (
                    <Button
                      as={Link}
                      to={authConfig.signedInPath}
                      color="white"
                      size="medium"
                    >
                      Open the app
                    </Button>
                  ) : (
                    <>
                      <Button
                        as={Link}
                        to="/sign-up"
                        color="white"
                        size="medium"
                      >
                        Create an account
                      </Button>
                      <Button
                        as={Link}
                        to="/sign-in"
                        color="white"
                        size="medium"
                        isOutlined
                      >
                        Sign in
                      </Button>
                    </>
                  )}
                </Buttons>
                <Columns isMultiline gap="3">
                  {FEATURES.map(([icon, title, text]) => (
                    <Column key={title} sizeTablet="half">
                      <Box p="4" hasShadow={false}>
                        <Media>
                          <Media.Left>
                            <Icon name={icon} textColor="info" />
                          </Media.Left>
                          <Media.Content>
                            <Title as="p" size="6" mb="1">
                              {title}
                            </Title>
                            <Paragraph textColor="grey-light">{text}</Paragraph>
                          </Media.Content>
                        </Media>
                      </Box>
                    </Column>
                  ))}
                </Columns>
              </Column>
              <Column size="5">
                <KeyShield />
              </Column>
            </Columns>
          </Container>
        </Hero.Body>
      </Hero>
    </NightSky>
  );
}
