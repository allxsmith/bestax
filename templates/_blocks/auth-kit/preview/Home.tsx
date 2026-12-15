import { Link } from 'react-router';
import {
  Button,
  Buttons,
  Container,
  Hero,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { authConfig, useSession } from './blocks/auth-kit';

export function Home() {
  const session = useSession();
  return (
    <Hero size="fullheight" color="primary">
      <Hero.Body>
        <Container>
          <Title as="h1">{authConfig.appName}</Title>
          <SubTitle as="p">
            Shared notes for small teams. Sign in with a passkey, a password, or
            a code from the demo inbox.
          </SubTitle>
          <Buttons>
            {session ? (
              <Button as={Link} to={authConfig.signedInPath} color="white">
                Open the app
              </Button>
            ) : (
              <>
                <Button as={Link} to="/sign-up" color="white">
                  Create an account
                </Button>
                <Button as={Link} to="/sign-in" color="white" isOutlined>
                  Sign in
                </Button>
              </>
            )}
          </Buttons>
        </Container>
      </Hero.Body>
    </Hero>
  );
}
