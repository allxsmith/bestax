import { Link } from 'react-router';
import {
  Button,
  DescriptionList,
  Icon,
  Select,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Board, Peg, Rail } from '../composites/Board';
import { Panel } from '../composites/Panel';
import { Pill } from '../composites/Pill';
import { setPrefs, usePrefs } from '../composites/prefs';
import { Tile } from '../composites/Tile';
import { troubleWords, useBoard, type Hanging } from '../composites/trouble';
import { useTitle } from '../composites/useTitle';
import { inWords, plural } from '../composites/words';

const AGES = [1, 2, 3, 5];

const READING = [
  ['More cuts', 'Harder to guess. Nine is the most.'],
  ['The same cuts', 'The same password, letter for letter.'],
  ['Gone green', 'Not changed for as long as you say below.'],
  ['Steel', 'A passkey. Nothing to guess or to share by mistake.'],
];

const tagsOf = (hanging: Hanging, to: string) =>
  hanging.logins.map(({ id, name }) => ({ id, name, to: `${to}/${id}` }));

export function Checkup() {
  useTitle('Checkup');
  const { logins, keyCount, bad, good, toDo, hangingOf } = useBoard();
  const { oldAfter } = usePrefs();
  return (
    <>
      <Board className="cabinet">
        <div className="cabinet-head">
          <div>
            <Title as="h1" mb="0">
              {logins.length}{' '}
              {plural(logins.length, 'login hangs', 'logins hang')} on{' '}
              {keyCount} {plural(keyCount, 'key')}.
            </Title>
            <p className="is-quiet">
              Every password is cut as a key. Two logins with the same password
              share one, so a thief who copies it opens both.
            </p>
          </div>
          {toDo.length > 0 && (
            <Button
              as={Link}
              to={`/checkup/${toDo[0].id}`}
              color="primary"
              size="medium"
            >
              <Span>Start with the worst</Span>
              <Icon name="arrow-right" size="small" />
            </Button>
          )}
        </div>
        {bad.length > 0 ? (
          <Rail
            title={`${toDo.length} ${plural(toDo.length, 'login')} to sort out`}
          >
            {bad.map(each => (
              <Peg
                key={each.key.cut}
                shape={each.key}
                metal={each.metal}
                why={each.why}
                isWide={each.logins.length > 2}
                tags={tagsOf(each, '/checkup')}
              />
            ))}
          </Rail>
        ) : (
          <p className="rail-title">
            Nothing to sort out. Every login has a good key of its own.
          </p>
        )}
        {good.length > 0 && (
          <Rail
            title={`${good.length} good ${plural(good.length, 'key')}`}
            isSmall
          >
            {good.map(each => (
              <Peg
                key={each.key.cut}
                shape={each.key}
                metal={each.metal}
                length="7.375rem"
                tags={tagsOf(each, '/items')}
              />
            ))}
          </Rail>
        )}
      </Board>
      <div className="two-columns is-narrow-last">
        <Panel
          title={toDo.length > 0 ? 'In the order we’d do them' : 'All sorted'}
          text={
            toDo.length > 0
              ? 'About two minutes each, on the site itself.'
              : 'We’ll put a login here when its password needs changing.'
          }
        >
          {toDo.length > 0 && (
            <ol>
              {toDo.map((login, at) => {
                const trouble = hangingOf(login.id)?.trouble;
                return (
                  <li key={login.id} className="to-do">
                    <span className="to-do-at" aria-hidden="true">
                      {at + 1}
                    </span>
                    <Tile item={login} size={36} />
                    <div className="to-do-words">
                      <span className="to-do-name">{login.name}</span>
                      {trouble && (
                        <Pill
                          tone={trouble.kind === 'old' ? 'old' : 'bad'}
                          icon={
                            trouble.kind === 'old'
                              ? 'hourglass-half'
                              : 'triangle-exclamation'
                          }
                        >
                          {troubleWords(trouble)}
                        </Pill>
                      )}
                    </div>
                    <Button
                      as={Link}
                      to={`/checkup/${login.id}`}
                      color={at === 0 ? 'primary' : undefined}
                    >
                      Change
                      <span className="is-sr-only">
                        {' '}
                        the password for {login.name}
                      </span>
                    </Button>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>
        <div>
          <Panel title="Reading a key" isPadded>
            <DescriptionList orientation="vertical" className="reading">
              {READING.map(([label, value]) => (
                <DescriptionList.Item key={label} label={label} value={value} />
              ))}
            </DescriptionList>
          </Panel>
          <Panel
            title="Old, by your rule"
            text="A strong password used once doesn’t wear out. Set how long you’d keep one."
            isPadded
          >
            <Select
              aria-label="When a password counts as old"
              value={oldAfter}
              onChange={event =>
                setPrefs({ oldAfter: Number(event.target.value) })
              }
            >
              {AGES.map(years => (
                <option key={years} value={years}>
                  After {inWords(years)} {plural(years, 'year')}
                </option>
              ))}
              <option value={0}>Never</option>
            </Select>
          </Panel>
        </div>
      </div>
    </>
  );
}
