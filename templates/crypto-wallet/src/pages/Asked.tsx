import { useEffect, useRef } from 'react';
import { Link as RouterLink } from 'react-router';
import { Button, Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { AskSlip } from '../composites/AskSlip.tsx';
import { useAsk } from '../composites/useAsk.ts';
import { usePurse } from '../purse.tsx';
import { IN_REACH } from '../site.ts';

function Asking() {
  const { answered, ask, goNext, hasNext, setAnswered, words } = useAsk();
  const headRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (answered) headRef.current?.focus();
  }, [answered]);

  if (ask)
    return (
      <div className="asked">
        <AskSlip key={ask.id} ask={ask} onAnswered={setAnswered} />
      </div>
    );
  return (
    <div className="asked sent">
      <span className="roundel is-settled">
        <Icon name="check" />
      </span>
      <div ref={headRef} tabIndex={-1}>
        <Title as="h1">{words}</Title>
        <Paragraph>
          {answered
            ? 'You can change your mind on In reach.'
            : 'When a site wants to take something, it asks here first.'}
        </Paragraph>
      </div>
      <div className="sent-actions">
        {hasNext && <Button onClick={goNext}>See the next one</Button>}
        <Button as={RouterLink} to={IN_REACH} color="primary">
          See what’s in reach
        </Button>
      </div>
    </div>
  );
}

/** What a site is asking for, and what came of it. */
export function Asked() {
  const { account } = usePurse();
  return <Asking key={account.id} />;
}
