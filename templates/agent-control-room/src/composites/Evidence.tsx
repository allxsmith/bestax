import {
  DescriptionList,
  Icon,
  LinkButton,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { useRef, useState } from 'react';
import type { Evidence as Shown } from '../agents';
import { money } from '../write';

const ICON: Record<Shown['kind'], string> = {
  letter: 'envelope',
  checks: 'list-check',
  sum: 'money-bill-wave',
  list: 'tags',
  draft: 'pen',
};

/** One thing to go by: a letter, what was checked, the money, or what goes out. */
export function Evidence({
  shown,
  amount,
  draft,
  onDraft,
}: {
  shown: Shown;
  /** The money you allow, which a draft names. */
  amount: number;
  /** Your own wording, if you changed it. */
  draft?: string;
  /** Left out once there's an answer. */
  onDraft?: (draft: string) => void;
}) {
  return (
    <section className="evidence">
      <Title as="h3" className="head-6">
        <Icon name={ICON[shown.kind]} size="small" />
        {shown.title}
      </Title>
      {shown.kind === 'letter' ? (
        <>
          <blockquote className="letter">“{shown.text}”</blockquote>
          <p className="is-quiet is-small">{shown.note}</p>
        </>
      ) : shown.kind === 'checks' ? (
        <ul className="checks">
          {shown.items.map(item => (
            <li key={item}>
              <Icon name="check" size="small" />
              {item}
            </li>
          ))}
        </ul>
      ) : shown.kind === 'sum' ? (
        <DescriptionList className="rows" orientationMobile="horizontal">
          {shown.rows.map(({ label, cents }) => (
            <DescriptionList.Item
              key={label}
              label={label}
              value={money(cents)}
            />
          ))}
          <DescriptionList.Item
            className="is-total"
            label={shown.total}
            value={money(shown.rows.reduce((sum, { cents }) => sum + cents, 0))}
          />
        </DescriptionList>
      ) : shown.kind === 'list' ? (
        <DescriptionList className="rows" orientationMobile="horizontal">
          {shown.rows.map(({ label, value }) => (
            <DescriptionList.Item key={label} label={label} value={value} />
          ))}
        </DescriptionList>
      ) : (
        <Draft
          text={draft ?? shown.text.replaceAll('{amount}', money(amount))}
          onChange={onDraft}
        />
      )}
    </section>
  );
}

/** What goes out, and a way to put it your own way. */
function Draft({
  text,
  onChange,
}: {
  text: string;
  onChange?: (text: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const turn = (open: boolean) => {
    setIsOpen(open);
    // Once it's drawn, the focus goes to what took the button's place.
    requestAnimationFrame(() => (open ? areaRef : buttonRef).current?.focus());
  };
  return (
    <div className="draft">
      {isOpen && onChange ? (
        <TextArea
          ref={areaRef}
          aria-label="What it will send"
          rows={6}
          message={
            text.trim() ? undefined : 'Left blank, it sends its own words.'
          }
          value={text}
          onChange={event => onChange(event.target.value)}
        />
      ) : (
        <p>{text}</p>
      )}
      {onChange ? (
        <LinkButton ref={buttonRef} onClick={() => turn(!isOpen)}>
          {isOpen ? 'Done changing it' : 'Change the wording'}
        </LinkButton>
      ) : null}
    </div>
  );
}
