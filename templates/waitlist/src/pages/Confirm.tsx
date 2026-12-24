import { useState, type FormEvent } from 'react';
import { Link as RouterLink, Navigate } from 'react-router';
import {
  Box,
  Button,
  Flex,
  Icon,
  Link,
  Paragraph,
  PinInput,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { Middle } from '../composites/Middle';
import { PageTitle, focusTitle } from '../composites/PageTitle';
import { Resend } from '../composites/Resend';
import { DEMO_CODE, confirm, demoSpot, hasOpened, waveOf } from '../line';

const CODE_ID = 'code';

export function Confirm() {
  const [spot] = useState(demoSpot);
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState('');
  const [tries, setTries] = useState(0);
  const [status, setStatus] = useState<'open' | 'checking' | 'done'>('open');

  if (!spot) return <Navigate to="/" replace />;

  const refuse = (words: string) => {
    setTries(tries + 1);
    setProblem(words);
    document.getElementById(CODE_ID)?.focus();
  };

  const check = async (event: FormEvent) => {
    event.preventDefault();
    if (status === 'checking') return;
    if (code.length < 6) {
      refuse('Enter all six digits of the code.');
      return;
    }
    setProblem('');
    setStatus('checking');
    let isRight: boolean;
    try {
      isRight = await confirm(spot, code);
    } catch {
      setStatus('open');
      refuse('We couldn’t check that code. Try again in a minute.');
      return;
    }
    setStatus(isRight ? 'done' : 'open');
    if (isRight) focusTitle();
    else
      refuse(
        'That code doesn’t match. Use the newest email, or send a new code.'
      );
  };

  if (status === 'done') {
    return (
      <Middle>
        <Box p="5" textAlign="centered">
          <PageTitle
            icon="circle-check"
            color="success"
            title="Email confirmed"
          >
            Spot <Strong fontFamily="monospace">#{spot.place}</Strong> is yours.{' '}
            {hasOpened(waveOf(spot.place))
              ? 'Your wave is open, so look for your invite.'
              : `We’ll write when wave ${waveOf(spot.place)} opens.`}
          </PageTitle>
          <Button as={RouterLink} to={`/spot/${spot.key}`} color="primary">
            <span>See your spot</span>
            <Icon name="arrow-right" size="small" />
          </Button>
        </Box>
      </Middle>
    );
  }
  return (
    <Middle>
      <Box p="5" textAlign="centered">
        <PageTitle icon="envelope-open-text" title="Check your inbox">
          Enter the six-digit code we sent to <Strong>{spot.email}</Strong>.
        </PageTitle>
        <form onSubmit={event => void check(event)} noValidate>
          {/* Not a flex row, whose children can't get narrower than the boxes. */}
          <div>
            <PinInput
              id={CODE_ID}
              aria-label="Confirmation code"
              value={code}
              color={problem ? 'danger' : undefined}
              aria-invalid={problem ? true : undefined}
              aria-describedby={problem ? 'code-problem' : undefined}
              onChange={value => {
                setCode(value);
                setProblem('');
              }}
            />
          </div>
          {/* New each time, so the same words are read again. */}
          {problem && (
            <Paragraph
              key={tries}
              id="code-problem"
              role="alert"
              textSize="7"
              textColor="danger"
              colorShade="on-scheme"
              mt="3"
            >
              <Icon name="circle-exclamation" size="small" /> {problem}
            </Paragraph>
          )}
          <Button
            type="submit"
            color="primary"
            isFullwidth
            mt="5"
            isLoading={status === 'checking'}
          >
            Confirm my email
          </Button>
        </form>
        <Flex
          justifyContent="center"
          alignItems="center"
          flexWrap="wrap"
          gap="2"
          mt="4"
        >
          <span>Didn’t get it?</span>
          <Resend>Send a new code</Resend>
          <Link as={RouterLink} to="/#join">
            Use another email
          </Link>
        </Flex>
        <Paragraph textSize="7" textColor="grey" mt="4">
          This demo sends no email. Its code is{' '}
          <Span fontFamily="monospace">{DEMO_CODE}</Span>.
        </Paragraph>
      </Box>
    </Middle>
  );
}
