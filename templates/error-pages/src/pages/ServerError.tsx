import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  CopyButton,
  Flex,
  Icon,
  Link,
  IconText,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { ErrorPage } from '../blocks/error-page';
import { ErrorNav } from '../composites/ErrorNav';
import { Probe } from '../composites/Probe';
import { SITE } from '../content';

const REFERENCE = 'drw_8f3k2q9x7m · Dec 16, 2026, 14:03 UTC';

export function ServerError() {
  const [tries, setTries] = useState(0);
  const [trying, setTrying] = useState(false);
  // A demo's retry: it thinks for a moment, then says it failed again.
  useEffect(() => {
    if (!trying) return;
    const timer = setTimeout(() => {
      setTrying(false);
      setTries(count => count + 1);
    }, 1200);
    return () => clearTimeout(timer);
  }, [trying]);
  return (
    <ErrorPage
      header={<ErrorNav />}
      scene={<Probe palette="ember" seed={28} />}
      code="Error 500"
      icon="bug"
      color="danger"
      title="Something broke on our side"
      text="It isn’t you. The on-call team already knows. Try again in a minute, and if it keeps happening, send support the reference below."
      actions={
        <>
          <Button
            color="primary"
            size="medium"
            isLoading={trying}
            onClick={() => setTrying(true)}
          >
            <Icon name="rotate-right" />
            <span>Try again</span>
          </Button>
          <Button
            as="a"
            href={`mailto:${SITE.support}?subject=${encodeURIComponent(`Error 500, ${REFERENCE}`)}`}
            size="medium"
          >
            <Icon name="life-ring" />
            <span>Contact support</span>
          </Button>
        </>
      }
      foot={
        <span role="status">
          {tries > 0 &&
            `Still failing after ${tries === 1 ? 'one more try' : `${tries} more tries`}. This demo never recovers.`}
        </span>
      }
    >
      <Box bgColor="scheme-main-bis" shadow="shadowless">
        <Strong display="block" textSize="7" mb="2">
          Reference for support
        </Strong>
        <Flex
          alignItems="center"
          justifyContent="space-between"
          gap="1"
          flexWrap="wrap"
        >
          <Paragraph fontFamily="code" textSize="7">
            {REFERENCE}
          </Paragraph>
          <CopyButton
            value={REFERENCE}
            size="small"
            labels={{ copy: 'Copy reference', copied: 'Copied' }}
          />
        </Flex>
      </Box>
      <Box
        className="driftwire-incident"
        bgColor="warning"
        backgroundColorShade="soft"
        shadow="shadowless"
        p="4"
      >
        <IconText
          textWeight="semibold"
          gap="1"
          textColor="warning"
          colorShade="on-scheme"
          iconProps={{ name: 'triangle-exclamation' }}
        >
          Known issue
        </IconText>
        <Paragraph textColor="warning" colorShade="on-scheme">
          Webhooks are slow in EU West. It may be related.{' '}
          <Link
            as={RouterLink}
            to="/"
            textColor="inherit"
            style={{ textDecoration: 'underline' }}
          >
            See the status page
          </Link>
          .
        </Paragraph>
      </Box>
    </ErrorPage>
  );
}
