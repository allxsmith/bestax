import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import {
  Box,
  Button,
  Dialog,
  Icon,
  Input,
  ListItem,
  Modal,
  Notification,
  Strong,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { compare, grouped, isAmount, isZero } from '../amount.ts';
import { focusIfLost } from '../blocks/lost-focus';
import { coins, limitWords, money, untilWords, usedWords } from '../format.ts';
import { usePurse } from '../purse.tsx';
import type { Within } from '../reach.ts';
import { SiteMark } from './marks.tsx';
import { useSaid } from './useSaid.tsx';
import { useWork } from './useWork.ts';

/** Lowers what a site may take. It can't be raised here: the site asks for that. */
function LowerLimit({
  within: { grant, holding },
  onClose,
  onDone,
}: {
  within: Within;
  onClose: () => void;
  onDone: (words: string) => void;
}) {
  const { reload, wallet } = usePurse();
  const { problem, run } = useWork();
  const { limit, site, symbol } = grant;
  const most = limit === 'none' ? holding?.amount : limit;
  const form = useForm({
    schema: z.object({
      limit: z
        .string()
        .transform(text => text.replace(/[,\s]/g, ''))
        .refine(isAmount, 'Enter how much, like 100 or 0.5')
        .refine(
          text => !isAmount(text) || !isZero(text),
          'To allow nothing, cut it off'
        )
        .refine(
          text =>
            !isAmount(text) || limit === 'none' || compare(text, limit) <= 0,
          `It can take ${most && coins(most, symbol)} now, and this can only be less`
        ),
    }),
    defaultValues: { limit: '' },
  });
  return (
    <Modal
      active
      onClose={onClose}
      type="card"
      aria-label={`Change what ${site} can take`}
      modalCardTitle={`What ${site} can take`}
    >
      <Form
        form={form}
        onSubmit={async values => {
          const isDone = await run('limit', async () => {
            await wallet.setLimit(grant.id, values.limit);
            await reload();
          });
          if (isDone)
            onDone(`${site} can take up to ${coins(values.limit, symbol)}`);
        }}
      >
        <Input
          bind={form.field('limit')}
          label={`No more than, in ${symbol}`}
          inputMode="decimal"
          autoComplete="off"
          placeholder={most && grouped(most)}
          message={`${limitWords(grant, holding)}, as it stands. It can only go down here: to give more, let the site ask again.`}
        />
        {problem && (
          <Notification color="danger" role="alert">
            {problem}
          </Notification>
        )}
        <div className="modal-actions">
          <FormSubmit color="primary">Set the limit</FormSubmit>
          <Button type="button" onClick={onClose}>
            Leave it
          </Button>
        </div>
      </Form>
    </Modal>
  );
}

/** Every site with a limit, the largest first, and how to change it. */
export function Sites() {
  const { reach, reload, wallet } = usePurse();
  const { running, problem, run } = useWork();
  const { line, say } = useSaid();
  const [changing, setChanging] = useState<Within>();
  const [cutting, setCutting] = useState<Within>();
  const headRef = useRef<HTMLDivElement>(null);
  const [cuts, setCuts] = useState(0);

  // The row that had the button is gone.
  useEffect(() => {
    if (cuts) focusIfLost(headRef.current);
  }, [cuts]);

  const cutOff = async ({ grant }: Within) => {
    setCutting(undefined);
    const isDone = await run(grant.id, async () => {
      await wallet.setLimit(grant.id, null);
      await reload();
    });
    if (!isDone) return;
    say(`${grant.site} can’t take ${grant.symbol} any more`);
    setCuts(count => count + 1);
  };

  return (
    <section className="sites">
      {line}
      <div ref={headRef} tabIndex={-1}>
        <Title as="h2" className="is-sr-only">
          {reach.sites.length ? 'Sites with a limit' : 'No site has a limit'}
        </Title>
      </div>
      {problem && (
        <Notification color="danger" role="alert">
          {problem}
        </Notification>
      )}
      <UnorderedList>
        {reach.sites.map(within => {
          const { grant, holding, worth } = within;
          return (
            <ListItem key={grant.id}>
              <Box className="site">
                <SiteMark origin={grant.origin} name={grant.site} />
                <div className="site-what">
                  <Strong>{grant.site}</Strong>
                  <div>
                    {grant.about && `${grant.about}. `}
                    {usedWords(grant)}.
                  </div>
                </div>
                <div className="site-limit">
                  <div className={grant.limit === 'none' ? 'is-wrong' : ''}>
                    {limitWords(grant, holding)}
                  </div>
                  <div>{untilWords(grant)}</div>
                </div>
                <div className="site-worth">
                  {worth === undefined ? 'No price' : money(worth)}
                </div>
                <div className="site-actions">
                  <Button
                    size="small"
                    disabled={Boolean(running)}
                    aria-label={`Change what ${grant.site} can take of your ${grant.symbol}`}
                    onClick={() => setChanging(within)}
                  >
                    Change
                  </Button>
                  <Button
                    size="small"
                    aria-label={`Cut off ${grant.site} from your ${grant.symbol}`}
                    isLoading={running === grant.id}
                    disabled={Boolean(running)}
                    onClick={() => setCutting(within)}
                  >
                    <Icon name="scissors" size="small" />
                    <span>Cut off</span>
                  </Button>
                </div>
              </Box>
            </ListItem>
          );
        })}
      </UnorderedList>
      {changing && (
        <LowerLimit
          within={changing}
          onClose={() => setChanging(undefined)}
          onDone={words => {
            setChanging(undefined);
            say(words);
          }}
        />
      )}
      <Dialog
        isOpen={Boolean(cutting)}
        title={`Cut off ${cutting?.grant.site ?? ''}?`}
        message={`It won’t be able to take ${cutting?.grant.symbol ?? 'anything'} any more. What it has taken already stays taken.`}
        confirmText="Cut it off"
        cancelText="Leave it"
        showCancel
        focusCancel
        onCancel={() => setCutting(undefined)}
        onConfirm={() => cutting && void cutOff(cutting)}
      />
    </section>
  );
}
