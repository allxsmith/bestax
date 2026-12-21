import {
  Box,
  Button,
  Field,
  Flex,
  Icon,
  Input,
  Link,
  Navbar,
  Strong,
} from '@allxsmith/bestax-bulma';
import { ErrorPage } from './blocks/error-page';

// A box where a template's scene goes: the block sizes the panel, and
// whatever is in it fills it.
const Art = ({ icon, label }: { icon: string; label: string }) => (
  <Flex
    role="img"
    aria-label={label}
    alignItems="center"
    justifyContent="center"
    bgColor="primary"
    backgroundColorShade="soft"
    data-art
  >
    <Icon
      name={icon}
      size="large"
      textSize="1"
      textColor="primary"
      colorShade="on-scheme"
    />
  </Flex>
);

// The block on its own, twice: a page that was not found, with a bar, a
// search and two ways out, and a second one whose words come first.
export default function App() {
  return (
    <>
      <ErrorPage
        header={
          <Navbar aria-label="Site">
            <Navbar.Brand>
              <Navbar.Item>
                <Strong>Driftwire</Strong>
              </Navbar.Item>
            </Navbar.Brand>
          </Navbar>
        }
        scene={<Art icon="satellite" label="A probe adrift" />}
        code="Error 404"
        icon="compass"
        color="primary"
        title="This page drifted out of range"
        text="The link might be broken, or the page has moved. Search for it, or head somewhere we know is there."
        actions={
          <>
            <Button color="primary" size="medium">
              <Icon name="house" />
              <span>Go to the dashboard</span>
            </Button>
            <Button size="medium">
              <Icon name="arrow-left" />
              <span>Go back</span>
            </Button>
          </>
        }
        foot={
          <>
            Followed a link on our site?{' '}
            <Link href="#">Tell us it’s broken</Link>.
          </>
        }
      >
        <Field hasAddons>
          <Field.Control isExpanded hasIconsLeft>
            <Input
              aria-label="Search"
              placeholder="Search the docs and your workspace"
              iconLeftName="magnifying-glass"
            />
          </Field.Control>
          <Field.Control>
            <Button>Search</Button>
          </Field.Control>
        </Field>
      </ErrorPage>
      <ErrorPage
        reversed
        titleAs="h2"
        scene={<Art icon="wifi" label="A signal with nothing on it" />}
        code="No connection"
        icon="wifi"
        title="You’re offline"
        text="We’ll pick up where you left off as soon as you’re back."
        actions={
          <Button color="primary" size="medium">
            <Icon name="rotate-right" />
            <span>Try now</span>
          </Button>
        }
      >
        <Box>Three pages are saved on this device.</Box>
      </ErrorPage>
    </>
  );
}
