import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { StatusRegion } from '@allxsmith/bestax-bulma';
import { now } from './clock.ts';
import { fittings } from './fittings';
import { isMoving } from './format.ts';
import {
  Refusal,
  type Account,
  type Activity,
  type Claim,
  type Level,
} from './fittings/types.ts';

/** Which part said no. */
export type Part = 'signIn' | 'humanCheck' | 'payout';

interface Faucet {
  account: Account | null;
  level: Level | null;
  activity: Activity | null;
  /** The claim made on this visit. */
  claim: Claim | null;
  /** Whether the human check has passed. */
  isHuman: boolean;
  refused: { part: Part; refusal: Refusal } | null;
  busy: 'signIn' | 'payout' | null;
  /** How often the check has been started, so a new try draws it afresh. */
  tries: number;
  signIn: (way: string) => Promise<void>;
  signOut: () => Promise<void>;
  pass: (proof: string) => void;
  refuse: (part: Part, refusal: Refusal) => void;
  send: (to: string) => Promise<void>;
  /** Puts away what a part refused, to try again. */
  retry: () => void;
  /** Asks every part where things stand, and lets go of the claim in hand. */
  reload: () => Promise<void>;
  say: (text: string) => void;
}

const FaucetContext = createContext<Faucet | null>(null);

export function useFaucet() {
  const faucet = useContext(FaucetContext);
  if (!faucet) throw new Error('useFaucet needs a FaucetProvider around it');
  return faucet;
}

const refusalOf = (error: unknown) =>
  error instanceof Refusal ? error : new Refusal('not-answering');

/**
 * An account whose sign-in stops giving its next claim's time once that has
 * come keeps the time, or now if it's sooner, so the wait is seen to be over.
 */
const readAgain = (who: Account | null, before: Account | null) =>
  who && !who.nextClaimAt && before?.nextClaimAt && before.name === who.name
    ? {
        ...who,
        nextClaimAt: new Date(
          Math.min(before.nextClaimAt.getTime(), now().getTime())
        ),
      }
    : who;

const textOf = ({ text }: { text: string }) => text;

/** How often a claim on its way is asked after. */
const POLL = 1000;
/** How often a page left open looks again, so a shut faucet opens by itself. */
const LOOK_AGAIN = 60_000;

/** What the parts say, and the claim in hand, for every page to read. */
export function FaucetProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [claim, setClaim] = useState<Claim | null>(null);
  const [proof, setProof] = useState<string | null>(null);
  const [refused, setRefused] = useState<Faucet['refused']>(null);
  const [busy, setBusy] = useState<Faucet['busy']>(null);
  const [tries, setTries] = useState(0);
  const [said, setSaid] = useState<{ id: string; text: string }[]>([]);
  // An answer that comes after everything was started again is dropped.
  const visitRef = useRef(0);
  // Only the newest look counts, so a slow one can't undo a sign-in.
  const lookRef = useRef(0);
  const hasReadRef = useRef(false);
  // What a first look that failed told, so the look that succeeds takes it back.
  const missRef = useRef<Refusal | null>(null);

  const say = useCallback(
    (text: string) =>
      setSaid(all => [...all.slice(-4), { id: `${Date.now()}-${text}`, text }]),
    []
  );

  const refuse = useCallback((part: Part, refusal: Refusal) => {
    setRefused({ part, refusal });
    if (part === 'humanCheck') setTries(count => count + 1);
  }, []);

  /** Who is signed in and what is left, read again. */
  const look = useCallback(() => {
    lookRef.current += 1;
    const mine = lookRef.current;
    return Promise.all([
      fittings.signIn.current(),
      fittings.payout.level(),
      fittings.payout.activity(),
    ])
      .then(([who, stands, day]) => {
        if (mine !== lookRef.current) return;
        hasReadRef.current = true;
        setAccount(before => readAgain(who, before));
        setLevel(stands);
        setActivity(day);
        const miss = missRef.current;
        missRef.current = null;
        if (miss) setRefused(old => (old?.refusal === miss ? null : old));
      })
      .catch((error: unknown) => {
        // What was read before still stands, so only a first miss is told.
        if (mine !== lookRef.current || hasReadRef.current) return;
        missRef.current = refusalOf(error);
        refuse('payout', missRef.current);
      });
  }, [refuse]);

  const reload = useCallback(async () => {
    visitRef.current += 1;
    setClaim(null);
    setProof(null);
    setRefused(null);
    setBusy(null);
    setTries(count => count + 1);
    await look();
  }, [look]);

  useEffect(() => {
    void look();
    const again = () => {
      if (!document.hidden) void look();
    };
    const timer = setInterval(again, LOOK_AGAIN);
    document.addEventListener('visibilitychange', again);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', again);
    };
  }, [look]);

  const id = claim?.id;
  const isOnItsWay = isMoving(claim);
  useEffect(() => {
    if (!id || !isOnItsWay) return;
    let isOver = false;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      // A miss says nothing about the payout, so it's asked again.
      const next = await fittings.payout.claim(id).catch(() => null);
      if (isOver) return;
      if (next) setClaim(next);
      // The day's figures take in the claim once it has settled.
      if (next?.state === 'settled' || next?.state === 'failed') void look();
      timer = setTimeout(ask, POLL);
    };
    timer = setTimeout(ask, POLL);
    return () => {
      isOver = true;
      clearTimeout(timer);
    };
  }, [id, isOnItsWay, look]);

  const faucet = useMemo<Faucet>(
    () => ({
      account,
      level,
      activity,
      claim,
      isHuman: proof !== null,
      refused,
      busy,
      tries,
      say,
      refuse,
      reload,
      retry() {
        setRefused(null);
        // With nothing read yet, trying again is reading it.
        if (!level) void look();
      },
      async signIn(way) {
        if (busy) return;
        const mine = visitRef.current;
        setBusy('signIn');
        setRefused(null);
        try {
          const who = await fittings.signIn.start(way);
          if (mine !== visitRef.current) return;
          setAccount(who);
          void look();
        } catch (error) {
          if (mine === visitRef.current) refuse('signIn', refusalOf(error));
        } finally {
          if (mine === visitRef.current) setBusy(null);
        }
      },
      async signOut() {
        try {
          await fittings.signIn.signOut();
        } catch (error) {
          refuse('signIn', refusalOf(error));
          return;
        }
        setAccount(null);
        await reload();
        say('Signed out');
      },
      pass(given) {
        setRefused(null);
        // One that failed has been read by now. One that arrived keeps its link
        // until the next is made.
        setClaim(old => (old?.state === 'failed' ? null : old));
        setProof(given);
      },
      async send(to) {
        if (busy || proof === null) return;
        const mine = visitRef.current;
        setBusy('payout');
        setRefused(null);
        try {
          const sent = await fittings.payout.send({ to, proof });
          if (mine !== visitRef.current) return;
          setClaim(sent);
          // A check is good for one claim, so the next one starts with a new one.
          setProof(null);
          void look();
        } catch (error) {
          if (mine !== visitRef.current) return;
          const refusal = refusalOf(error);
          const { reason } = refusal;
          if (reason === 'human-check-failed') setProof(null);
          refuse(
            reason === 'human-check-failed'
              ? 'humanCheck'
              : reason === 'signed-out'
                ? 'signIn'
                : 'payout',
            refusal
          );
          // Who is signed in and what is left may be why.
          void look();
        } finally {
          if (mine === visitRef.current) setBusy(null);
        }
      },
    }),
    [
      account,
      level,
      activity,
      claim,
      proof,
      refused,
      busy,
      tries,
      say,
      refuse,
      reload,
      look,
    ]
  );

  return (
    <FaucetContext value={faucet}>
      {children}
      <StatusRegion items={said} describe={textOf} />
    </FaucetContext>
  );
}
