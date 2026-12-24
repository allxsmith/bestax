import {
  cloneElement,
  Fragment,
  isValidElement,
  useEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { Link, useNavigation } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Column,
  Columns,
  Container,
  Divider,
  Flex,
  Hero,
  Icon,
  Media,
  Paragraph,
  Tag,
  Theme,
  Title,
} from '@allxsmith/bestax-bulma';
import { KeyShield } from '../../../scenes/key-shield';
import { SceneButton } from '../../../scenes/scene-kit';
import { authConfig } from '../config.ts';

// Whether the mock API answers, as startApp decides.
const DEMO = import.meta.env.VITE_API_MOCK !== 'off';

// The night sky the art sits on, in both color schemes: the field of the
// scene kit's night palette (#060a1d) as Bulma's hue, saturation and
// lightness. The panel takes it as its own primary color, so a primary Hero
// paints it, and as its scheme's hue, so what sits on it is tinted to
// match. data-theme="dark" gives the panel Bulma's dark scheme whatever the
// page's. All of it is scoped to the panel's wrapper; the page's own colors
// are untouched.
export function NightSky({
  children,
  ...helpers
}: { children: ReactNode } & Omit<ComponentProps<typeof Theme>, 'children'>) {
  return (
    <Theme
      {...helpers}
      primaryH="230"
      primaryS="66%"
      primaryL="7%"
      schemeH="230"
      schemeS="40%"
      bulmaVars={{ '--bulma-primary-invert-l': '100%' }}
      data-theme="dark"
    >
      {children}
    </Theme>
  );
}

// The app's mark: the template's logo, or a tile with its icon, a key
// unless the template gives another (authConfig.brand).
export function BrandMark({ onNight = false }: { onNight?: boolean }) {
  const { icon, logo, logoOnNight } = authConfig.brand ?? {};
  const shown = onNight ? (logoOnNight ?? logo) : logo;
  // The app's name sits beside the mark wherever it shows, so the mark is
  // decoration, a logo's alt text included.
  if (shown)
    return (
      <Flex alignItems="center" aria-hidden data-testid="brand-mark">
        {shown}
      </Flex>
    );
  return (
    <Avatar
      icon={icon ?? <Icon name="key" />}
      shape="rounded"
      size="32x32"
      color={onNight ? 'white' : 'primary'}
      aria-hidden
      data-testid="brand-mark"
    />
  );
}

// The mark and the app's name, linking home.
export function Brand({
  onNight = false,
  ...helpers
}: { onNight?: boolean } & Omit<ComponentProps<typeof Flex>, 'children'>) {
  return (
    <Flex alignItems="center" gap="2" {...helpers}>
      <BrandMark onNight={onNight} />
      {/* A title, not plain text, so the name keeps the heading color
          rather than taking the link's. */}
      <Link to="/">
        <Title as="p" size="6">
          {authConfig.appName}
        </Title>
      </Link>
    </Flex>
  );
}

// The picture: the template's own (authConfig.art), or the kit's mascot as
// a button that plays its trick. Its words are key-shield's own, from the
// mascot in its block.json.
function Art() {
  const { art } = authConfig;
  if (!art) {
    return (
      <SceneButton label="Turn the key" says="The shield turns its key">
        <KeyShield />
      </SceneButton>
    );
  }
  // Only a component takes fit: a DOM element would get a stray attribute,
  // and a fragment a warning.
  if (
    covers() &&
    isValidElement<{ fit?: unknown }>(art) &&
    typeof art.type !== 'string' &&
    art.type !== Fragment &&
    art.props.fit === undefined
  )
    return cloneElement(art, { fit: 'cover' });
  return art;
}

// Whether the art fills the whole panel (authConfig.artFit), which only a
// template's own art does.
const covers = () => authConfig.artFit === 'cover' && Boolean(authConfig.art);

// The art beside every signed-out page from the tablet breakpoint up: the
// mark, the picture, and the app's pitch under it. It fills its column, so
// a page taller than the screen keeps the sky all the way down.
function ArtPanel() {
  return (
    <NightSky fullHeight>
      <Hero color="primary" size="fullheight" fullHeight pos="relative">
        {/* A covering art is a layer under the whole panel. The head, body
            and foot are positioned too, so they paint over it. */}
        {covers() && (
          <Block overlay mb="0">
            <Art />
          </Block>
        )}
        <Hero.Head p="6" pos="relative">
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap="3"
          >
            <Brand onNight />
            {/* Only while the mock answers: on a real backend, things do
                leave the browser. Hidden at tablet width, where the panel
                is too narrow for it. */}
            {DEMO && (
              <Tag isRounded visibilityTabletOnly="hidden">
                <Icon name="shield-halved" size="small" />
                <span>A demo: nothing leaves your browser</span>
              </Tag>
            )}
          </Flex>
        </Hero.Head>
        <Hero.Body pos="relative">
          {!covers() && (
            <Container>
              <Columns isCentered>
                <Column size="9">
                  <Art />
                </Column>
              </Columns>
            </Container>
          )}
        </Hero.Body>
        <Hero.Foot p="6" pos="relative">
          {authConfig.tagline && (
            <Title as="p" size="3" mb="2">
              {authConfig.tagline}
            </Title>
          )}
          <Paragraph textColor="grey-lighter">
            Sign in with a passkey: your fingerprint, face or screen lock, and
            nothing to remember.
          </Paragraph>
        </Hero.Foot>
      </Hero>
    </NightSky>
  );
}

// The same art on a phone, as a band above the form.
function ArtBand() {
  return (
    <NightSky>
      <Hero color="primary">
        {covers() ? (
          // A covering art runs edge to edge, in a band twice as wide as it
          // is tall, whatever the scene's own shape, so the form stays on
          // the first screen.
          <Block aspectRatio="2by1" overflow="hidden" mb="0">
            <Art />
          </Block>
        ) : (
          <Hero.Body py="3">
            <Columns isCentered isMobile>
              <Column size="half">
                <Art />
              </Column>
            </Columns>
          </Hero.Body>
        )}
      </Hero>
    </NightSky>
  );
}

// The frame every signed-out page sits in: the art on one side and the
// page on the other, or the art as a band above it on a phone. Bulma's
// columns stack below the tablet breakpoint, where the panel hides and the
// band shows. With the art turned off (art: false), the page is centered on
// its own.
export function AuthLayout({
  title,
  intro,
  icon,
  tone = 'primary',
  children,
  footer,
}: {
  title: string;
  intro?: ReactNode;
  // A Font Awesome icon's name for the tile above the heading, in the
  // page's tone: success for a done page, warning or danger for a held or
  // refused one.
  icon?: string;
  tone?: Tone;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const withArt = authConfig.art !== false;
  // The page's main landmark. These pages sit outside the app's own layout,
  // so nothing around them has one.
  return (
    <main>
      <Columns isGapless mb="0">
        {withArt && (
          <Column size="5" visibilityMobile="hidden">
            <ArtPanel />
          </Column>
        )}
        <Column>
          {/* The page fills the screen, the band included, so on a phone the
            form starts just under the band. */}
          <Hero size="fullheight">
            {withArt && (
              <Hero.Head visibilityTablet="hidden">
                <ArtBand />
              </Hero.Head>
            )}
            <Hero.Body>
              <Container>
                <Columns isCentered>
                  <Column
                    sizeTablet={withArt ? '11' : '6'}
                    sizeDesktop={withArt ? '9' : '5'}
                    sizeWidescreen={withArt ? '7' : '4'}
                  >
                    <Brand
                      mb="6"
                      visibilityTablet={withArt ? 'hidden' : undefined}
                    />
                    {icon && <IconTile icon={icon} tone={tone} mb="4" />}
                    {/* textSize, not size: Title's size would make it an h3. */}
                    <Title as="h1" textSize="3" mb="2">
                      {title}
                    </Title>
                    {intro && (
                      <Paragraph
                        textColor="grey"
                        mb="5"
                        style={{ overflowWrap: 'anywhere' }}
                      >
                        {intro}
                      </Paragraph>
                    )}
                    {children}
                    {footer && (
                      <Paragraph textAlign="centered" textColor="grey" mt="5">
                        {footer}
                      </Paragraph>
                    )}
                  </Column>
                </Columns>
              </Container>
            </Hero.Body>
          </Hero>
        </Column>
      </Columns>
    </main>
  );
}

// A link back to where the visitor came from, with an arrow.
export function BackLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link to={to}>
      <Icon name="arrow-left" size="small" mr="2" />
      {children}
    </Link>
  );
}

// A line across the form with a word in it: "or", between two ways in.
export function OrDivider({ children }: { children: ReactNode }) {
  return (
    <Flex alignItems="center" gap="3" my="5">
      <Divider flexGrow="1" my="0" aria-hidden />
      <Paragraph
        textSize="7"
        textTransform="uppercase"
        textColor="grey"
        flexShrink="0"
      >
        {children}
      </Paragraph>
      <Divider flexGrow="1" my="0" aria-hidden />
    </Flex>
  );
}

export type Tone = 'primary' | 'info' | 'success' | 'warning' | 'danger';

// An icon on a tinted tile: a page's mark, or the lead of a row. Bulma's
// soft shade of a color follows the scheme, so the tile reads in both.
export function IconTile({
  icon,
  tone = 'primary',
  ...helpers
}: { icon: string; tone?: Tone } & Omit<
  ComponentProps<typeof Icon>,
  'name' | 'children'
>) {
  return (
    <Icon
      {...helpers}
      name={icon}
      size="large"
      bgColor={tone}
      backgroundColorShade="soft"
      textColor={tone}
      colorShade="bold"
      radius="large"
      features="fa-lg"
    />
  );
}

// A tinted panel with an icon: a notice, a hold, an error.
export function Callout({
  icon,
  tone = 'info',
  title,
  children,
  ...rest
}: {
  icon: string;
  tone?: Tone;
  title?: ReactNode;
  children: ReactNode;
} & Omit<ComponentProps<typeof Box>, 'children' | 'title'>) {
  return (
    <Box
      hasShadow={false}
      bgColor={tone}
      backgroundColorShade="soft"
      p="4"
      {...rest}
    >
      <Media>
        <Media.Left>
          <Icon name={icon} textColor={tone} colorShade="bold" />
        </Media.Left>
        <Media.Content>
          {title && (
            <Paragraph textColor={tone} colorShade="bold" textWeight="semibold">
              {title}
            </Paragraph>
          )}
          <Paragraph>{children}</Paragraph>
        </Media.Content>
      </Media>
    </Box>
  );
}

// An account as a row: its initials, its name and its email, beside the
// middle of the initials when there is no name, and something at its end,
// such as its role, if `trailing` gives it. A long name or email wraps
// inside the row.
export function AccountRow({
  name,
  email,
  trailing,
}: {
  name?: string;
  email: string;
  trailing?: ReactNode;
}) {
  return (
    <Box p="3" mb="4" data-testid="account-row">
      <Media display="flex" alignItems="center">
        <Media.Left>
          <Avatar
            name={name ?? email}
            size="48x48"
            color="primary"
            aria-hidden
          />
        </Media.Left>
        <Media.Content style={{ overflowWrap: 'anywhere' }}>
          {name && <Paragraph textWeight="semibold">{name}</Paragraph>}
          <Paragraph textColor="grey">{breakable(email)}</Paragraph>
        </Media.Content>
        {trailing && <Media.Right>{trailing}</Media.Right>}
      </Media>
    </Box>
  );
}

// An address, with places a long one may wrap: after each dot and the @.
export function breakable(address: string) {
  return address
    .split(/(?<=[.@])/)
    .flatMap((part, index) => (index ? [<wbr key={index} />, part] : [part]));
}

// Brings a form's message into view as its answer comes, when the page has
// scrolled past it. One the page opens with leaves the scroll alone, so Back
// returns to where the page was read.
function useInView(message?: string) {
  const ref = useRef<HTMLDivElement>(null);
  const { state } = useNavigation();
  const waiting = useRef(false);
  useEffect(() => {
    if (state !== 'idle') {
      waiting.current = true;
      return;
    }
    if (waiting.current && message)
      ref.current?.scrollIntoView({ block: 'nearest' });
    waiting.current = false;
  }, [message, state]);
  return {
    ref,
    // Clear of a bar that stays at the top of the page.
    style: { scrollMarginTop: '5rem' },
  };
}

// An action's error, said where the form is. role="alert" so a screen
// reader hears it the moment it appears. A page whose changes are spread
// down it says how they went in a PageResult instead.
export function FormError({ error }: { error?: string }) {
  const inView = useInView(error);
  if (!error) return null;
  return (
    <div {...inView}>
      <Callout
        icon="circle-exclamation"
        tone="danger"
        mb="4"
        role="alert"
        data-testid="error"
      >
        {error}
      </Callout>
    </div>
  );
}

// What an action did, said where the form is. The status is on the page from
// the start, so a screen reader hears the words arrive in it.
export function FormNotice({ notice }: { notice?: string }) {
  const inView = useInView(notice);
  return (
    <div role="status" {...inView}>
      {notice && (
        <Callout icon="circle-check" tone="success" mb="4" data-testid="notice">
          {notice}
        </Callout>
      )}
    </div>
  );
}
