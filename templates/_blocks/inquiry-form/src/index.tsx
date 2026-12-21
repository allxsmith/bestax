// The two ends of a form that asks a business something, an application, a
// tour request, a valuation: the summary of what to fix when a send fails
// its checks, and the card that takes the form's place once it is sent,
// with what happens next. The fields between them are the page's.
import {
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  Avatar,
  Box,
  Flex,
  Icon,
  Link,
  Paragraph,
  Span,
  Stack,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

export interface FormProblem {
  /** The `id` of the control to fix, which its line links to. */
  field: string;
  /** What is wrong, such as "Enter your email address". */
  message: string;
}

export interface ErrorSummaryProps {
  problems: FormProblem[];
  /** The line under the heading. */
  hint?: ReactNode;
}

const COUNTS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

/**
 * What to fix before the form can go, over its fields. It takes focus each
 * time it is handed a new list of problems, so a screen reader hears it, and each line moves focus to its
 * field. It renders nothing while there are no problems.
 */
export function ErrorSummary({
  problems,
  hint = 'Fix them below, then send again.',
}: ErrorSummaryProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const shown = problems.length > 0;
  // On each new list, so a second send that fails says so as the first did.
  useEffect(() => {
    if (shown) boxRef.current?.focus();
  }, [shown, problems]);
  if (!shown) return null;
  const count = COUNTS[problems.length] ?? String(problems.length);
  return (
    // Box takes no ref, so a plain element round it takes the focus.
    <div ref={boxRef} tabIndex={-1} role="alert">
      <Box bgColor="danger" backgroundColorShade="soft" shadow="shadowless">
        <Flex gap="3">
          <Icon
            name="circle-exclamation"
            textColor="danger"
            colorShade="on-scheme"
          />
          <Stack gap="1">
            <Strong>
              {problems.length === 1
                ? 'One thing needs a look'
                : `${count} things need a look`}
            </Strong>
            <Paragraph textSize="7">{hint}</Paragraph>
            <Stack as="ul" gap="1">
              {problems.map(problem => (
                <li key={problem.field}>
                  <Link
                    href={`#${problem.field}`}
                    textColor="danger"
                    colorShade="on-scheme"
                    onClick={(event: MouseEvent) => {
                      const field = document.getElementById(problem.field);
                      if (!field) return;
                      event.preventDefault();
                      field.focus();
                    }}
                  >
                    {problem.message}
                  </Link>
                </li>
              ))}
            </Stack>
          </Stack>
        </Flex>
      </Box>
    </div>
  );
}

export interface NextStep {
  /** A Font Awesome name. */
  icon: string;
  title: string;
  text: string;
}

export interface SentCardProps {
  /** Such as "Application sent", the page's heading once the form is gone. */
  title: string;
  /** The line under it: who got it and where a copy went. */
  children?: ReactNode;
  /** What happens next, in order, as a list with no numbers: the icons carry the order. */
  next?: NextStep[];
  nextTitle?: string;
  /** Buttons and links at the foot: back to the search, see what was sent. */
  actions?: ReactNode;
  /** The heading's level. The page's own, `h1`, unless the page keeps one. */
  titleAs?: 'h1' | 'h2';
}

/**
 * What takes a form's place once it is sent. The card, named by its
 * heading, takes focus as it appears, so a screen reader starts from it.
 */
export function SentCard({
  title,
  children,
  next = [],
  nextTitle = 'What happens next',
  actions,
  titleAs = 'h1',
}: SentCardProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => boxRef.current?.focus(), []);
  return (
    <div ref={boxRef} tabIndex={-1} role="group" aria-labelledby={titleId}>
      <Box>
        <Avatar
          size={56}
          color="success"
          shape="circle"
          icon={<Icon name="check" />}
          aria-hidden="true"
        />
        <Title id={titleId} as={titleAs} textSize="3" mt="4" mb="2">
          {title}
        </Title>
        {children && <Paragraph textSize="5">{children}</Paragraph>}
        {next.length > 0 && (
          <>
            <Title
              as={titleAs === 'h1' ? 'h2' : 'h3'}
              textSize="6"
              mt="5"
              mb="3"
            >
              {nextTitle}
            </Title>
            <Stack as="ul" gap="4">
              {next.map(step => (
                <li key={step.title}>
                  <Flex gap="3">
                    <Avatar
                      size={40}
                      color="primary"
                      icon={<Icon name={step.icon} />}
                      aria-hidden="true"
                    />
                    <Paragraph>
                      <Strong>{step.title}</Strong>
                      <Span display="block" textColor="grey">
                        {step.text}
                      </Span>
                    </Paragraph>
                  </Flex>
                </li>
              ))}
            </Stack>
          </>
        )}
        {actions && (
          <Flex flexWrap="wrap" gap="2" mt="5">
            {actions}
          </Flex>
        )}
      </Box>
    </div>
  );
}
