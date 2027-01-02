import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Icon,
  Input,
  Modal,
  Select,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import { focusIfLost } from '../blocks/lost-focus';
import { Card, Face, Facts, Sky, Story } from '../composites/Page';
import { Slip } from '../composites/Slip';
import { usePicked, useTitle } from '../hooks';
import type { Claim, ClaimKind } from '../office';
import {
  approvedClaims,
  claimDay,
  claimTotal,
  deciderOf,
  KINDS,
  leftWords,
  personOf,
  ruleBroken,
  sum,
  waitingClaims,
} from '../reading';
import { useWork } from '../work';
import {
  capital,
  count,
  dateNumber,
  dayThe,
  firstName,
  many,
  manyWords,
  money,
  monthDay,
  ordinal,
} from '../write';

const the = (day: string) => `the ${ordinal(dateNumber(day))}`;

/** Splits a claim between two of the kinds it goes under. */
function Split({
  claim,
  first,
  parts,
  onChange,
}: {
  claim: Claim;
  /** What the first part is, in words. */
  first: string;
  parts: { kinds: [ClaimKind, ClaimKind]; text: string };
  onChange: (parts: { kinds: [ClaimKind, ClaimKind]; text: string }) => void;
}) {
  useEffect(() => document.getElementById('split-title')?.focus(), []);
  const rest = sum([claim.amount, -(Number(parts.text) || 0)]);
  const isRight = partsRight(claim, parts.text);
  const pick = (at: 0 | 1) => (
    <Select
      aria-label={`${at ? 'The rest' : first} goes under`}
      value={parts.kinds[at]}
      onChange={event => {
        const kinds = [...parts.kinds] as [ClaimKind, ClaimKind];
        kinds[at] = event.target.value as ClaimKind;
        onChange({ ...parts, kinds });
      }}
    >
      {KINDS.map(kind => (
        <option key={kind}>{kind}</option>
      ))}
    </Select>
  );
  return (
    <div className="split">
      <Title as="h3" className="head-3" id="split-title" tabIndex={-1}>
        Split it in two
      </Title>
      <div>
        <span>{first}</span>
        {pick(0)}
        <Input
          aria-label={`How much of it, ${first.toLowerCase()}`}
          inputMode="decimal"
          autoComplete="off"
          value={parts.text}
          color={isRight ? undefined : 'danger'}
          aria-invalid={isRight ? undefined : true}
          aria-describedby="split-sum"
          onChange={event => onChange({ ...parts, text: event.target.value })}
        />
      </div>
      <div>
        <span>The rest</span>
        {pick(1)}
        <strong className="figure">{isRight ? money(rest, 2) : ''}</strong>
      </div>
      <p
        id="split-sum"
        className={isRight ? 'is-quiet is-small' : 'help is-danger'}
      >
        {isRight
          ? `It adds up to ${money(claim.amount, 2)}, the whole claim.`
          : `Type an amount under ${money(claim.amount, 2)}, like ${(claim.amount / 2).toFixed(2)}.`}
      </p>
    </div>
  );
}
const partsRight = ({ amount }: Claim, text: string) =>
  /^\d+(\.\d{1,2})?$/.test(text.trim()) &&
  Number(text) > 0 &&
  Number(text) < amount;

/** Hands a claim back, with what to change. */
function SendBack({
  claim,
  isOpen,
  onClose,
  onDone,
}: {
  claim: Claim;
  isOpen: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const { office, send } = useWork();
  const [why, setWhy] = useState('');
  const [problem, setProblem] = useState('');
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const name = firstName(personOf(office, claim.who).name);
  return (
    <Modal
      active={isOpen}
      onClose={onClose}
      modalCardTitle={`Send it back to ${name}`}
      portal
    >
      <form
        noValidate
        className="piled"
        onSubmit={async event => {
          event.preventDefault();
          if (!why.trim()) {
            setProblem(`Tell ${name} what to change`);
            fieldRef.current?.focus();
            return;
          }
          const went = await send(
            to => to.sendBack(claim.n, why.trim()),
            `“${claim.what}” went back to ${name}.`
          );
          if (!went) return;
          onClose();
          onDone();
        }}
      >
        <TextArea
          ref={fieldRef}
          label="What should change?"
          placeholder="The receipt doesn’t show the day"
          rows={3}
          value={why}
          color={problem ? 'danger' : undefined}
          message={problem || undefined}
          messageColor={problem ? 'danger' : undefined}
          aria-invalid={problem ? true : undefined}
          onChange={event => {
            setWhy(event.target.value);
            setProblem('');
          }}
        />
        <div className="foot">
          <Button color="primary" type="submit">
            Send it back
          </Button>
          <Button type="button" onClick={onClose}>
            Never mind
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** One claim beside its receipt and the rule it breaks. */
function Detail({ claim, onDone }: { claim: Claim; onDone: () => void }) {
  const { office, send } = useWork();
  const person = personOf(office, claim.who);
  const name = firstName(person.name);
  const rule = ruleBroken(office, claim);
  const [parts, setParts] = useState<{
    kinds: [ClaimKind, ClaimKind];
    text: string;
  } | null>(null);
  const [isBacking, setIsBacking] = useState(false);
  const splitButtonRef = useRef<HTMLButtonElement>(null);
  const { usual, left, day } = claimDay(office, claim.amount);
  const decider = deciderOf(office, claim);
  const isLater = day !== usual;
  const canSplit = claim.amount >= 0.02;
  return (
    <Box className="slab is-flush claim-card">
      <div className="claim-open">
        <div className="claim-slip">
          {claim.receipt ? (
            <Slip receipt={claim.receipt} />
          ) : (
            <p>
              <Icon name="receipt" size="medium" />
              No receipt
            </p>
          )}
        </div>
        <div className="claim-words">
          <p className="is-quiet">
            {person.name}, {claim.kind.toLowerCase()}, {monthDay(claim.date)}
          </p>
          <Title as="h2" className="head-2" tabIndex={-1} id="claim-title">
            {claim.what}
          </Title>
          <p className="big figure">{money(claim.amount, 2)}</p>
          {rule ? (
            <PaleNotice className="rule">
              <strong>{rule.title}</strong>
              <p>{rule.why}</p>
              {claim.note ? (
                <p>
                  {name} says: “{claim.note}”
                </p>
              ) : null}
            </PaleNotice>
          ) : claim.note ? (
            <p className="is-quiet claim-note">
              {name} says: “{claim.note}”
            </p>
          ) : null}
          {parts ? (
            <Split
              claim={claim}
              first={rule?.allowed ? 'Up to the limit' : 'The first part'}
              parts={parts}
              onChange={setParts}
            />
          ) : (
            <p className="is-quiet claim-when">
              Claims are paid on {dayThe(usual)}.{' '}
              {isLater
                ? `With this one, ${left < 0 ? `you’d be ${leftWords(left)} that day` : 'the line would touch the ground after it'}, so you can pay it on ${the(day)} instead.`
                : left < 0
                  ? `With this one, you’d be ${leftWords(left)} that day, and no later day is better.`
                  : `With this one, there’s ${leftWords(left)} that day.`}
            </p>
          )}
          {decider.id !== office.you ? (
            <p className="claim-own">
              {claim.who === office.you
                ? 'It’s yours'
                : `It’s over ${money(office.rules.owner)}`}
              , so {firstName(decider.name)} decides.
            </p>
          ) : (
            <div className="claim-do">
              <Button
                color="primary"
                size="medium"
                aria-disabled={
                  parts && !partsRight(claim, parts.text) ? true : undefined
                }
                onClick={async () => {
                  if (parts && !partsRight(claim, parts.text)) return;
                  const one = Number(parts?.text);
                  const went = await send(
                    to =>
                      to.approve(
                        [claim.n],
                        day,
                        parts
                          ? [
                              { kind: parts.kinds[0], amount: one },
                              {
                                kind: parts.kinds[1],
                                amount: sum([claim.amount, -one]),
                              },
                            ]
                          : undefined
                      ),
                    `“${claim.what}” is approved, to be paid on ${dayThe(day)}.`
                  );
                  if (went) onDone();
                }}
              >
                <Icon name="check" />
                <span>
                  {parts ? 'Approve both for' : 'Approve for'} {the(day)}
                </span>
              </Button>
              <div>
                <Button size="medium" onClick={() => setIsBacking(true)}>
                  <Icon name="rotate-left" />
                  <span>Send back</span>
                </Button>
                {canSplit ? (
                  <Button
                    ref={splitButtonRef}
                    size="medium"
                    onClick={() =>
                      setParts(
                        parts
                          ? null
                          : {
                              kinds: [
                                claim.kind,
                                claim.kind === 'Trade fair'
                                  ? 'Travel'
                                  : 'Trade fair',
                              ],
                              text: (rule?.allowed ?? claim.amount / 2).toFixed(
                                2
                              ),
                            }
                      )
                    }
                  >
                    <Icon name={parts ? 'xmark' : 'code-branch'} />
                    <span>{parts ? 'Undo' : 'Split'}</span>
                  </Button>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="claim-story">
        <Story entries={claim.story} />
      </div>
      <SendBack
        claim={claim}
        isOpen={isBacking}
        onClose={() => setIsBacking(false)}
        onDone={onDone}
      />
    </Box>
  );
}

export function Expenses() {
  const { office, send } = useWork();
  const [params, pick] = usePicked();
  useTitle('Expenses');
  const waiting = waitingClaims(office);
  const broken = waiting.filter(claim => ruleBroken(office, claim));
  const fine = waiting.filter(
    claim =>
      !ruleBroken(office, claim) && deciderOf(office, claim).id === office.you
  );
  const open =
    waiting.find(({ n }) => String(n) === params.get('claim')) ?? waiting[0];
  const ready = approvedClaims(office);
  const fineDay = claimDay(office, claimTotal(fine)).day;
  const { rules } = office;
  /** The next claim's name takes the focus from the one that went. */
  const next = () => {
    pick({ claim: null });
    requestAnimationFrame(() =>
      focusIfLost(
        document.getElementById('claim-title') ??
          document.querySelector<HTMLElement>('main h1')
      )
    );
  };
  const look = broken.length
    ? `${count(broken.length)} to look at`
    : 'none of them breaks a rule';
  return (
    <>
      <Sky
        title={
          !waiting.length
            ? 'No claims to approve'
            : `${capital(manyWords(waiting.length, 'claim'))}, and ${look}`
        }
        lead={
          !waiting.length
            ? 'New ones show up here as people send them.'
            : broken.length && fine.length
              ? `The other ${fine.length === 1 ? 'one keeps' : `${count(fine.length)} keep`} to the rules, and come${fine.length === 1 ? 's' : ''} to ${money(claimTotal(fine), 2)}. ${money(claimTotal(waiting), 2)} in all.`
              : `${money(claimTotal(waiting), 2)} in all.`
        }
        actions={
          <>
            <Button as={Link} to="/claim">
              Claim something back
            </Button>
            {fine.length > 1 ? (
              <Button
                onClick={async () => {
                  const went = await send(
                    to =>
                      to.approve(
                        fine.map(({ n }) => n),
                        fineDay
                      ),
                    `${capital(manyWords(fine.length, 'claim'))} approved, to be paid on ${dayThe(fineDay)}.`
                  );
                  if (went) next();
                }}
              >
                <Icon name="check" />
                <span>
                  Approve the {count(fine.length)} for {the(fineDay)}
                </span>
              </Button>
            ) : null}
          </>
        }
      />
      <div className="page expenses">
        {open ? (
          <>
            <Box className="slab is-flush claim-list">
              <ul>
                {waiting.map(claim => {
                  const person = personOf(office, claim.who);
                  const rule = ruleBroken(office, claim);
                  return (
                    <li key={claim.n}>
                      <button
                        type="button"
                        aria-current={claim === open ? 'true' : undefined}
                        onClick={() => {
                          pick({ claim: String(claim.n) });
                          const card = document.querySelector('.claim-card');
                          // On a phone the claim is above the list.
                          if (card && card.getBoundingClientRect().bottom < 120)
                            requestAnimationFrame(() =>
                              document.getElementById('claim-title')?.focus()
                            );
                        }}
                      >
                        <Face person={person} />
                        <span>
                          <strong>{claim.what}</strong>
                          <span className="is-quiet">
                            {person.name}, {monthDay(claim.date)}
                          </span>
                          {rule ? (
                            <span className="is-bad claim-flag">
                              <Icon name="triangle-exclamation" size="small" />
                              {rule.short}
                            </span>
                          ) : null}
                        </span>
                        <strong className="figure">
                          {money(claim.amount, 2)}
                        </strong>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {ready.length ? (
                <p className="claim-ready is-quiet">
                  <strong>Already approved:</strong>{' '}
                  {many(ready.length, 'claim')}, {money(claimTotal(ready), 2)},
                  paid {paidOn(ready)}.
                </p>
              ) : null}
            </Box>
            <Detail key={open.n} claim={open} onDone={next} />
          </>
        ) : (
          <Card title="It’s all decided" className="is-wide">
            <p className="card-words">
              {ready.length
                ? `${many(ready.length, 'claim')}, ${money(claimTotal(ready), 2)}, paid ${paidOn(ready)}.`
                : 'Nothing is waiting to be paid.'}
            </p>
          </Card>
        )}
        <Card title="House rules" className="is-wide">
          <Facts
            className="house-rules"
            facts={[
              ['Hotels', `up to ${money(rules.hotel)} a night`],
              ['Meals', `up to ${money(rules.meal)} a head, and say who came`],
              [`Anything over ${money(rules.receipt)}`, 'needs a receipt'],
              [
                `Anything over ${money(rules.owner)}`,
                `${firstName(personOf(office, office.owner).name)} says yes first`,
              ],
            ]}
          />
        </Card>
      </div>
    </>
  );
}

/** The days approved claims are paid on: one of them, or the first and the last. */
function paidOn(claims: Claim[]) {
  const days = [...new Set(claims.map(({ payOn }) => payOn!))].sort();
  return days.length === 1
    ? `on ${dayThe(days[0]!)}`
    : `from ${dayThe(days[0]!)} to ${dayThe(days.at(-1)!)}`;
}
