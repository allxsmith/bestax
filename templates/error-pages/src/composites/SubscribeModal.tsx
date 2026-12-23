import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  Checkboxes,
  Column,
  Columns,
  CopyButton,
  Icon,
  IconText,
  Input,
  Modal,
  Paragraph,
  Radio,
  Radios,
  Stack,
  Tabs,
} from '@allxsmith/bestax-bulma';
import { SITE, SUBSCRIBABLE } from '../content';

const WAYS = [
  { id: 'email', label: 'Email', icon: 'envelope' },
  { id: 'webhook', label: 'Webhook', icon: 'code' },
  { id: 'rss', label: 'RSS', icon: 'rss' },
];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FEED = `${SITE.status}/feed.rss`;

/** What a Subscribe link hands the router, so closing goes back past the link. */
export const FROM_LINK = { subscribeLink: true };

/**
 * The subscribe dialog, open while the address says `?subscribe=`, so any
 * page's Subscribe link opens it and Back closes it.
 */
export function SubscribeModal() {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const asked = params.get('subscribe');
  const way = Math.max(
    0,
    WAYS.findIndex(each => each.id === asked)
  );
  const [address, setAddress] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [scope, setScope] = useState('all');
  const [picked, setPicked] = useState(['dashboard', 'api', 'webhooks']);
  const [problem, setProblem] = useState('');
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState('');

  // Back closes the dialog by changing the address, so the answer is cleared
  // here, however it closed, and it opens on the form the next time.
  if (asked === null && (done || problem)) {
    setDone('');
    setProblem('');
  }

  // A link's dialog closes by going back, so the page isn't in the history
  // twice. One the address opened has no page behind it to go back to.
  const close = () => {
    if (state?.subscribeLink) return navigate(-1);
    setParams(
      all => {
        all.delete('subscribe');
        return all;
      },
      { replace: true, preventScrollReset: true }
    );
  };
  const show = (index: number) => {
    setProblem('');
    setParams(
      { subscribe: WAYS[index].id },
      { replace: true, preventScrollReset: true, state }
    );
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTries(tries + 1);
    const email = WAYS[way].id === 'email';
    const value = (email ? address : endpoint).trim();
    if (email && !EMAIL.test(value))
      return setProblem('Enter an email address, like sam@pinecove.example');
    if (!email && !/^https:\/\/\S+\.\S+/.test(value))
      return setProblem(
        'Enter an https address, like https://pinecove.example/hooks'
      );
    if (scope === 'some' && picked.length === 0)
      return setProblem('Pick at least one system, or choose every system');
    setProblem('');
    setDone(
      email
        ? `We’ve sent a link to ${value}. Open it to confirm.`
        : `We’ll send a test event to ${value} now, and each update after it.`
    );
  };

  const rss = WAYS[way].id === 'rss';
  return (
    <Modal
      type="card"
      active={asked !== null}
      onClose={close}
      modalCardTitle="Get status updates"
      modalCardFoot={
        done || rss ? (
          <Button onClick={close}>Close</Button>
        ) : (
          <Buttons isRight flexGrow="1">
            <Button onClick={close}>Cancel</Button>
            <Button color="primary" type="submit" form="subscribe">
              <Icon name="bell" />
              <span>Subscribe</span>
            </Button>
          </Buttons>
        )
      }
    >
      {/* Here before its words are, so they are announced. */}
      <Block role="status" mb="0">
        {done && (
          <Box
            shadow="shadowless"
            bgColor="success"
            backgroundColorShade="soft"
            textColor="success"
            colorShade="bold"
            p="4"
            mb="0"
          >
            {done}
          </Box>
        )}
      </Block>
      {!done && (
        <>
          <Tabs value={way} onChange={show} mb="5">
            <Tabs.List>
              {WAYS.map((each, index) => (
                <Tabs.Tab key={each.id} index={index} icon={each.icon}>
                  {each.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs>
          {rss ? (
            <>
              <Paragraph>
                Every update, in a feed any reader can follow. Nothing to sign
                up for.
              </Paragraph>
              <Box bgColor="scheme-main-bis" shadow="shadowless" mt="4" mb="0">
                <Paragraph fontFamily="code" textSize="7" mb="3">
                  {FEED}
                </Paragraph>
                <CopyButton
                  value={FEED}
                  size="small"
                  labels={{ copy: 'Copy feed address', copied: 'Copied' }}
                />
              </Box>
            </>
          ) : (
            <form id="subscribe" noValidate onSubmit={submit}>
              {WAYS[way].id === 'email' ? (
                <Input
                  type="email"
                  label="Email"
                  iconLeftName="envelope"
                  autoComplete="email"
                  placeholder="sam@pinecove.example"
                  value={address}
                  onChange={event => setAddress(event.target.value)}
                />
              ) : (
                <Input
                  type="url"
                  label="Your endpoint"
                  iconLeftName="code"
                  placeholder="https://pinecove.example/hooks/status"
                  message="We POST a small JSON event for each update."
                  value={endpoint}
                  onChange={event => setEndpoint(event.target.value)}
                />
              )}
              <Radios label="Tell me about" value={scope} onChange={setScope}>
                <Stack gap="1">
                  <Radio value="all"> Every system</Radio>
                  <Radio value="some"> Only the ones I pick</Radio>
                </Stack>
              </Radios>
              {scope === 'some' && (
                <Box bgColor="scheme-main-bis" shadow="shadowless">
                  <Checkboxes
                    aria-label="Systems"
                    value={picked}
                    onChange={setPicked}
                    mb="0"
                  >
                    <Columns isMultiline isMobile>
                      {SUBSCRIBABLE.map(system => (
                        <Column key={system.id} size="half" py="1">
                          <Checkbox value={system.id}> {system.name}</Checkbox>
                        </Column>
                      ))}
                    </Columns>
                  </Checkboxes>
                </Box>
              )}
              <Block role="alert" mb="0">
                {/* New each time, so the same words are read again. */}
                {problem && (
                  <Paragraph
                    key={tries}
                    textColor="danger"
                    colorShade="on-scheme"
                    mb="3"
                  >
                    {problem}
                  </Paragraph>
                )}
              </Block>
              <IconText
                display="inline-flex"
                flexWrap="nowrap"
                textSize="7"
                textColor="grey"
                gap="1"
                iconProps={{ name: 'circle-info' }}
              >
                A demo: nothing is sent. Every real update would carry a
                one-click unsubscribe.
              </IconText>
            </form>
          )}
        </>
      )}
    </Modal>
  );
}
