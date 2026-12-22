import {
  Link,
  redirect,
  useActionData,
  useLoaderData,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Flex,
  Icon,
  IconText,
  Link as BulmaLink,
  Paragraph,
  Span,
  Strong,
  SubTitle,
  Tag,
  Title,
  Toast,
  Grid,
  Cell,
  Group,
} from '@allxsmith/bestax-bulma';
import { authApi, demoApi, errorMessage, useSession } from '../blocks/auth-kit';
import { CallToAction } from '../blocks/call-to-action';
import { AskUs, Faq } from '../blocks/faq';
import { FeatureGrid } from '../blocks/feature-grid';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { SiteFooter } from '../blocks/site-footer';
import { NightSky } from '../blocks/auth-kit';
import { template } from '../blocks/page-viewer/template.ts';
import { Brand } from '../composites/Brand';
import { DemoAccounts } from '../composites/DemoAccounts';
import { EveryPage } from '../composites/EveryPage';
import { InYourApp } from '../composites/InYourApp';
import { NightHero, SmallMascot } from '../composites/NightHero';
import { useDemoAction } from '../composites/useDemoAction';
import {
  FEATURES,
  NAV,
  PAGE_GROUPS,
  PRODUCT,
  QUESTIONS,
  SMALL_ONES,
  roleOf,
} from '../content';

/**
 * The demo accounts, as the mock API has them now, or null where nothing
 * answers its demo paths, as on a copy moved to a real backend.
 */
export async function homeLoader() {
  return { accounts: await demoApi.accounts().catch(() => null) };
}

/**
 * The page's own demo changes: signing in as an account, signing out and
 * a reset. Each comes back to the page, where its loader and the session
 * are read again.
 */
export async function homeAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    switch (form.get('intent')) {
      case 'sign-in-as':
        await demoApi.signInAs(String(form.get('email') ?? ''));
        break;
      case 'sign-out':
        await authApi.signOut();
        break;
      case 'reset':
        await demoApi.reset();
        break;
    }
  } catch (error) {
    // When, so each failure is a toast of its own.
    return { error: errorMessage(error), at: Date.now() };
  }
  return redirect('/');
}

/** Where StackBlitz opens this template, and a file of it. */
const stackblitz = (file?: string) =>
  template.stackblitz &&
  (file ? `${template.stackblitz}?file=${file}` : template.stackblitz);

function HeroWords() {
  const session = useSession();
  const demo = useDemoAction();
  const user = session?.user;
  return (
    <>
      <Group gap="2">
        <Tag isRounded color="primary">
          <Icon name="shield-halved" size="small" />
          <span>Live demo</span>
        </Tag>
        <Span textColor="grey-lighter">
          Nothing you type leaves your browser
        </Span>
      </Group>
      <Title
        as="h1"
        textSize="1"
        textSizeMobile="2"
        textWeight="bold"
        textColor="white"
        mt="5"
      >
        Every account page your React app needs
      </Title>
      <SubTitle as="p" textSize="5" textColor="grey-lighter" mt="5">
        {PRODUCT.name} gives you sign-up, passkeys, two-factor, recovery and a
        security center, built with bestax on React Router. The flows are real
        and only the backend is mocked, so you can try each one right here.
      </SubTitle>
      {user ? (
        <>
          <Flex alignItems="center" gap="3" mt="6">
            <Avatar name={user.name} size="32x32" color="white" aria-hidden />
            <Block mb="0">
              <Strong textColor="white" display="block">
                Signed in as {user.name}
              </Strong>
              <Paragraph textSize="7" textColor="grey-lighter">
                {roleOf(user.role).opens}
              </Paragraph>
            </Block>
          </Flex>
          <Group breakpoint="tablet" alignItems="stretch" mt="5">
            <Button
              as={Link}
              to="/app/account/security"
              color="white"
              size="medium"
            >
              <Icon name="user-shield" />
              <span>Open the security center</span>
            </Button>
            <Button
              color="white"
              isOutlined
              size="medium"
              isLoading={demo.isRunning('sign-out')}
              isDisabled={demo.busy}
              onClick={() => demo.run('sign-out')}
            >
              <Icon name="right-from-bracket" />
              <span>Sign out</span>
            </Button>
          </Group>
        </>
      ) : (
        <>
          <Group breakpoint="tablet" alignItems="stretch" mt="6">
            <Button as={Link} to="/sign-in" color="white" size="medium">
              <Icon name="right-to-bracket" />
              <span>Try signing in</span>
            </Button>
            <Button
              as={Link}
              to="/sign-up"
              color="white"
              isOutlined
              size="medium"
            >
              <Icon name="user-plus" />
              <span>Create an account</span>
            </Button>
          </Group>
          <Paragraph textColor="grey-lighter" mt="4">
            <IconText
              iconProps={{ name: 'circle-check' }}
              display="inline-flex"
              flexWrap="nowrap"
            >
              Three demo accounts, an inbox for the mail, and a reset
            </IconText>
          </Paragraph>
        </>
      )}
    </>
  );
}

export function Home() {
  const { accounts } = useLoaderData<typeof homeLoader>();
  const failed = useActionData<typeof homeAction>();
  const session = useSession();
  const signedIn = Boolean(session);
  const readme = stackblitz('src/blocks/auth-kit/README.md');
  const own = stackblitz();

  return (
    <>
      <NightHero>
        <HeroWords />
      </NightHero>

      <main id="main">
        <Band id="features" aria-labelledby="features-title">
          <SectionHead
            id="features-title"
            icon="puzzle-piece"
            eyebrow="In the kit"
            title="Every page between a visitor and their account"
            text={`Each one is a real page in this ${PRODUCT.name} demo. Open it, try it, then read its source in StackBlitz.`}
          />
          <FeatureGrid
            features={FEATURES.map(feature => ({
              icon: feature.icon,
              title: feature.title,
              text: feature.text,
              // What the link needs first, if it can't open as things are.
              aside: session
                ? feature.signedOut && (
                    <Tag>
                      <Icon name="right-from-bracket" size="small" />
                      <span>Sign out first</span>
                    </Tag>
                  )
                : feature.signedIn && (
                    <Tag>
                      <Icon name="lock" size="small" />
                      <span>Sign in first</span>
                    </Tag>
                  ),
              footer: (
                <BulmaLink
                  as={Link}
                  to={feature.link.to}
                  textWeight="semibold"
                  textColor="primary"
                  colorShade="on-scheme"
                >
                  <IconText>
                    <span>{feature.link.label}</span>
                    <Icon name="arrow-right" />
                  </IconText>
                </BulmaLink>
              ),
            }))}
          />
          <Box shadow="shadowless" bgColor="scheme-main-bis" p="5" mt="5">
            <Strong display="block" mb="4">
              And the small ones, which are easy to forget
            </Strong>
            <Grid
              isFixed
              fixedCols={1}
              fixedColsTablet={2}
              fixedColsDesktop={3}
              gap={3}
            >
              {SMALL_ONES.map(([icon, label]) => (
                <Cell key={label}>
                  <IconText
                    iconProps={{
                      name: icon,
                      textColor: 'primary',
                      colorShade: 'on-scheme',
                    }}
                    display="inline-flex"
                    flexWrap="nowrap"
                  >
                    {label}
                  </IconText>
                </Cell>
              ))}
            </Grid>
          </Box>
        </Band>

        <Band id="pages" tone="muted" aria-labelledby="pages-title">
          <SectionHead
            id="pages-title"
            icon="sitemap"
            eyebrow="Every page"
            title="Go straight to any page"
            text={
              session
                ? `You're signed in as ${session.user.name.split(' ')[0]}, so the pages behind sign-in open, and the ways in wait until you sign out.`
                : 'Grouped the way a visitor meets them. A lock means signing in first, as one of the demo accounts below.'
            }
          />
          <EveryPage groups={PAGE_GROUPS} signedIn={signedIn} />
        </Band>

        <Band id="accounts" aria-labelledby="accounts-title">
          <SectionHead
            id="accounts-title"
            icon="users"
            eyebrow="Demo accounts"
            title="Sign in as someone already here"
            text="Each account shows a different side of the kit. Their passwords are here on purpose: it's a demo."
          />
          {accounts ? (
            <DemoAccounts
              accounts={accounts}
              signedInAs={session?.user.email}
            />
          ) : (
            <Paragraph textAlign="centered" textColor="grey">
              This copy's API has no demo accounts: its backend is a real one.
            </Paragraph>
          )}
        </Band>

        <Band id="code" tone="muted" aria-labelledby="code-title">
          <InYourApp />
        </Band>

        <Band id="faq" aria-labelledby="faq-title">
          <Faq
            questions={QUESTIONS}
            head={
              <SectionHead
                id="faq-title"
                icon="circle-question"
                eyebrow="FAQ"
                title="Questions, answered"
                align="left"
              />
            }
            aside={
              <AskUs icon="book-open" title="Read the kit's README">
                <Paragraph>
                  Every option, every API path the pages call, and how to swap
                  the mock for your backend.
                </Paragraph>
                {readme && (
                  <BulmaLink
                    href={readme}
                    target="_blank"
                    rel="noreferrer"
                    textWeight="semibold"
                    textColor="primary"
                    colorShade="on-scheme"
                  >
                    <IconText>
                      <span>Open it in StackBlitz</span>
                      <Icon name="arrow-up-right-from-square" />
                    </IconText>
                  </BulmaLink>
                )}
              </AskUs>
            }
          />
        </Band>

        <Band aria-labelledby="start-title">
          <NightSky>
            <CallToAction
              titleId="start-title"
              title="Start your app with the accounts done"
              text="Open your own copy in StackBlitz, change the name and the colors, and build the rest of your app on top."
              art={<SmallMascot />}
              actions={
                <>
                  {own && (
                    <Button
                      as="a"
                      href={own}
                      target="_blank"
                      rel="noreferrer"
                      color="white"
                    >
                      <Icon name="bolt" />
                      <span>Open in StackBlitz</span>
                    </Button>
                  )}
                  <Button
                    as={Link}
                    to={session ? '/app' : '/sign-in'}
                    color="white"
                    isOutlined
                  >
                    <Icon
                      name={session ? 'table-columns' : 'right-to-bracket'}
                    />
                    <span>{session ? 'Open the app' : 'Try signing in'}</span>
                  </Button>
                </>
              }
            />
          </NightSky>
        </Band>
      </main>

      {failed && (
        // Keyed on the failure, so each one shows: a Toast hides itself
        // once, and the same one would stay hidden.
        <Toast key={failed.at} message={failed.error} type="danger" />
      )}

      <SiteFooter
        brand={<Brand />}
        about={PRODUCT.about}
        columns={[
          {
            title: 'The kit',
            items: NAV.map(link => ({ label: link.label, to: link.to })),
          },
          {
            title: 'Start here',
            items: [
              { label: 'Sign in', icon: 'right-to-bracket', to: '/sign-in' },
              { label: 'Create an account', icon: 'user-plus', to: '/sign-up' },
              {
                label: 'Security center',
                icon: 'user-shield',
                to: '/app/account/security',
              },
            ],
          },
        ]}
        copyright={`© 2026 ${PRODUCT.name}. An invented product, made for a bestax template, as are its people, accounts and mail.`}
      />
    </>
  );
}
