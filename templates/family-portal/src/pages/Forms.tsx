import { Link } from 'react-router';
import {
  Block,
  Button,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { saveFile } from '../blocks/file-save';
import { SectionBox } from '../blocks/section-box';
import { portalApi } from '../api';
import { SIGN_UPS, type SignedForm } from '../data/seed';
import { shortDay } from '../dates';
import { PageHeader } from '../composites/PageHeader';
import { KidTag, Tile } from '../composites/Parts';
import { usePortal } from '../composites/usePortal';
import { useSend } from '../composites/useSend';

export function Forms() {
  const { signed, slip, signUps, parent } = usePortal();
  const [send, problem] = useSend();
  const save = (form: SignedForm) =>
    saveFile(
      `${form.id}.txt`,
      `${form.title}\nSigned by ${parent}, ${shortDay(form.on)}\n`,
      'text/plain'
    );
  return (
    <>
      <PageHeader
        title="Forms"
        description="Permission slips and sign-ups from the school, and the ones you’ve signed."
      />
      <SectionBox
        icon="pen-nib"
        title="To sign"
        note={slip ? 'Nothing waiting' : '1 waiting'}
        mb="5"
      >
        {slip ? (
          <Paragraph>
            You’re all caught up. New slips show here and on Today.
          </Paragraph>
        ) : (
          <Flex alignItems="center" flexWrap="wrap" gap="3">
            <Tile icon="bus" tone="warning" size={44} />
            <Block mb="0" flexGrow="1" className="shrinks">
              <Strong>Grade 4 trip: Kitefield Science Center</Strong>
              <Paragraph>
                For Ollie, Thursday, January 14.{' '}
                <Span textColor="warning" colorShade="bold">
                  Sign by Friday, December 18.
                </Span>
              </Paragraph>
            </Block>
            <Button as={Link} to="/app/forms/science-center" color="primary">
              <Icon name="pen-nib" />
              <Span>Review and sign</Span>
            </Button>
          </Flex>
        )}
      </SectionBox>
      <SectionBox
        icon="clipboard-list"
        title="Sign-ups"
        note="Optional, from the school and the PTA"
        flush
        mb="5"
      >
        <ul role="list" aria-label="Sign-ups">
          {SIGN_UPS.map(one => {
            const on = signUps.includes(one.id);
            return (
              <Flex
                as="li"
                key={one.id}
                alignItems="center"
                flexWrap="wrap"
                gap="3"
                px="5"
                py="3"
                className="ruled-row"
              >
                <Tile icon={one.icon} tone={one.tone} />
                <Block mb="0" flexGrow="1" className="shrinks">
                  <Strong>{one.title}</Strong>
                  <Paragraph textSize="7">
                    {one.text}. {on ? 'You’re signed up.' : `${one.by}.`}
                  </Paragraph>
                </Block>
                <Button
                  size="small"
                  aria-label={`${on ? 'Cancel' : 'Sign up'}: ${one.title}`}
                  onClick={() => void send(() => portalApi.signUp(one.id, !on))}
                >
                  {on ? 'Cancel' : 'Sign up'}
                </Button>
              </Flex>
            );
          })}
        </ul>
      </SectionBox>
      <SectionBox
        icon="circle-check"
        title="Signed"
        note="This school year"
        flush
      >
        <ul role="list" aria-label="Signed">
          {signed.map(form => (
            <Flex
              as="li"
              key={form.id}
              alignItems="center"
              gap="3"
              px="5"
              py="3"
              className="ruled-row"
            >
              <Block mb="0" flexGrow="1" className="shrinks">
                <Strong>{form.title}</Strong>
                <Paragraph textSize="7">Signed {shortDay(form.on)}</Paragraph>
              </Block>
              <KidTag kid={form.kid} />
              <IconButton
                icon="download"
                size="small"
                aria-label={`Download ${form.title}`}
                onClick={() => save(form)}
              />
            </Flex>
          ))}
        </ul>
      </SectionBox>
      {problem}
    </>
  );
}
