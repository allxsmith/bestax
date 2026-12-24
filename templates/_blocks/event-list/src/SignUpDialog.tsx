import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Block,
  Box,
  Button,
  Flex,
  Icon,
  Modal,
  Paragraph,
  Strong,
  useLocale,
} from '@allxsmith/bestax-bulma';
import { sayDays } from './dates';
import { DateTile, type EventItem } from './DateTile';

export interface SignUpDialogProps {
  /** The event being signed up for. The dialog is open while there is one. */
  event?: EventItem;
  onClose: () => void;
  title?: string;
  /** The form's fields, which the page holds and checks. */
  children?: ReactNode;
  submit?: { label: string; icon?: string };
  /**
   * Called when the form is sent. Set `error` for one that can't be, or
   * `sent` once it is. If the promise rejects, the dialog says it didn't go
   * through. A visitor can close the dialog, and open another event's, while
   * this one is still on its way.
   */
  onSubmit: () => void | Promise<void>;
  /** Over the fields, when something needs a look. */
  error?: { title: string; text?: ReactNode };
  /** What the dialog says once the visitor is on the list, in place of the fields. */
  sent?: { title: string; children: ReactNode; actions?: ReactNode };
}

/**
 * The dialog a sign-up opens: the event at the top, the page's fields under
 * it, and once they're sent, a thank-you in their place. The page holds the
 * fields and says what's wrong with them.
 */
export function SignUpDialog({
  event,
  onClose,
  title = 'Sign up',
  children,
  submit = { label: 'Sign me up' },
  onSubmit,
  error,
  sent,
}: SignUpDialogProps) {
  const formId = useId();
  const { locale } = useLocale();
  // Which events' sign-ups are on their way, and which one's failed. The
  // dialog can move to another event, and back, before any settles.
  const [sending, setSending] = useState<string[]>([]);
  const [failed, setFailed] = useState<string>();
  const busy = event !== undefined && sending.includes(event.id);
  const problem =
    error ??
    (event && failed === event.id
      ? {
          title: 'That didn’t go through',
          text: 'You’re not on the list yet. Try again in a moment.',
        }
      : undefined);
  const shownIdRef = useRef<string>(undefined);
  useEffect(() => {
    shownIdRef.current = event?.id;
  }, [event?.id]);
  const close = () => {
    setFailed(undefined);
    onClose();
  };
  const [tries, setTries] = useState(0);
  const problemRef = useRef<HTMLDivElement>(null);
  const thanksRef = useRef<HTMLDivElement>(null);
  const isSent = sent !== undefined;

  // Each failed send takes focus to what's wrong, and a good one to the thanks.
  useEffect(() => {
    if (tries > 0) problemRef.current?.focus();
  }, [tries]);
  useEffect(() => {
    if (isSent) thanksRef.current?.focus();
  }, [isSent]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    // Enter in a field sends the form as the button does, while it's still sending too.
    if (busy || !event) return;
    const { id } = event;
    setSending(now => [...now, id]);
    setFailed(undefined);
    try {
      await onSubmit();
    } catch {
      if (shownIdRef.current === id) setFailed(id);
    }
    setSending(now => now.filter(other => other !== id));
    if (shownIdRef.current === id) setTries(n => n + 1);
  };

  return (
    <Modal
      isActive={event !== undefined}
      onClose={close}
      type="card"
      modalCardTitle={sent?.title ?? title}
      modalCardFoot={
        sent ? (
          <Flex justifyContent="flex-end" flexWrap="wrap" gap="1" flexGrow="1">
            {sent.actions}
            <Button color="primary" onClick={close}>
              Done
            </Button>
          </Flex>
        ) : (
          <Flex justifyContent="flex-end" gap="1" flexGrow="1">
            <Button onClick={close}>Cancel</Button>
            <Button
              type="submit"
              form={formId}
              color="primary"
              isLoading={busy}
            >
              {submit.icon && <Icon name={submit.icon} />}
              <span>{submit.label}</span>
            </Button>
          </Flex>
        )
      }
    >
      {event && (
        <Box
          shadow="shadowless"
          bgColor="scheme-main-bis"
          display="flex"
          alignItems="center"
          gap="2"
          p="4"
        >
          {event.date && (
            // The day is in words beside it.
            <div aria-hidden="true">
              <DateTile
                date={event.date}
                color={event.color ?? event.tag?.color}
              />
            </div>
          )}
          <div>
            <Strong display="block">{event.title}</Strong>
            {event.date && (
              <Paragraph textSize="7">
                {sayDays(event.date, event.end, locale)}
              </Paragraph>
            )}
            <Paragraph textSize="7">
              {[event.time, event.place].filter(Boolean).join(', ')}
            </Paragraph>
          </div>
        </Box>
      )}
      {sent ? (
        <div ref={thanksRef} tabIndex={-1}>
          <Block textAlign="centered" mb="0">
            <Icon
              name="circle-check"
              size="large"
              textSize="2"
              textColor="success"
              colorShade="on-scheme"
              mb="2"
            />
            {sent.children}
          </Block>
        </div>
      ) : (
        <form id={formId} noValidate onSubmit={send}>
          {problem && (
            <div ref={problemRef} tabIndex={-1} role="alert">
              <Box
                shadow="shadowless"
                bgColor="danger"
                backgroundColorShade="soft"
                display="flex"
                gap="2"
                p="4"
                mb="4"
              >
                <Icon
                  name="circle-exclamation"
                  textColor="danger"
                  colorShade="bold"
                />
                <div>
                  <Strong textColor="danger" colorShade="bold">
                    {problem.title}
                  </Strong>
                  {problem.text && (
                    <Paragraph textColor="danger" colorShade="bold">
                      {problem.text}
                    </Paragraph>
                  )}
                </div>
              </Box>
            </div>
          )}
          {children}
        </form>
      )}
    </Modal>
  );
}
