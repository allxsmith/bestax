import {
  Button,
  Column,
  Columns,
  Container,
  Icon,
  ListItem,
  OrderedList,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { Lines } from '../composites/Lines.tsx';
import { Wheel } from '../composites/marks.tsx';
import { Panel } from '../composites/Panel.tsx';
import { dollars } from '../format.ts';
import { AN_HOUR, AT_NIGHT, COMING_OUT } from '../prices.ts';
import {
  firstName,
  ON_CALL,
  PHONE,
  PHONE_LINK,
  plumberOf,
  WHILE_YOU_WAIT,
} from '../site.ts';

/** Water going everywhere: the wheel, the phone, and what to do meanwhile. */
export const Emergency = () => (
  <>
    <div className="leak">
      <Container>
        <div>
          <Title as="h1" tabIndex={-1}>
            Turn the water off. <span>It’s a small wheel.</span>
          </Title>
          <Paragraph className="lead">
            It’s on the pipe where the water comes in, often under the kitchen
            sink or by the front door. Turn it right, until it stops.
          </Paragraph>
          <Button as="a" href={PHONE_LINK} color="danger" className="call">
            <Icon name="phone" />
            <span>Call {PHONE}</span>
          </Button>
          <Paragraph className="on-call">
            Any time, day or night. {firstName(plumberOf(ON_CALL))} has the
            phone tonight.
          </Paragraph>
        </div>
        <Wheel />
      </Container>
    </div>
    <Container className="under">
      <Columns isDesktop>
        <Column sizeDesktop="three-fifths">
          <Panel title="While you wait">
            <OrderedList className="meanwhile">
              {WHILE_YOU_WAIT.map(({ title, text }) => (
                <ListItem key={title}>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </ListItem>
              ))}
            </OrderedList>
            <Paragraph className="gas">
              <strong>Can you smell gas?</strong> Go outside first. Then call
              the gas company, not us.
            </Paragraph>
          </Panel>
        </Column>
        <Column>
          <Panel title="What it costs">
            <Lines
              className="is-figures"
              rows={[
                ['Coming out, 8 to 6', COMING_OUT],
                ['Coming out at night', AT_NIGHT],
                ['Then, each hour', AN_HOUR],
              ].map(([label, price]) => ({
                id: String(label),
                label,
                value: dollars(Number(price)),
              }))}
            />
            <Paragraph className="quiet">
              If talking you through it on the phone fixes it, that’s free.
            </Paragraph>
          </Panel>
        </Column>
      </Columns>
    </Container>
  </>
);
