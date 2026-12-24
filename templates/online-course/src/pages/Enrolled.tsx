import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Icon,
  Paragraph,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { IconRow } from '../composites/IconRow';
import { planOf } from '../content';
import { firstName, useOrder } from '../course';
import { comingUp, whenOf } from '../schedule';

/** After enrolling: what to do first. */
export function Enrolled() {
  const order = useOrder();
  const [live] = comingUp(new Date(), 1, ['live']);
  const plan = planOf(order?.plan ?? null);
  return (
    <Band>
      <Columns isCentered>
        <Column sizeDesktop="8">
          <Box p="5">
            {order ? (
              <>
                <Block textAlign="centered">
                  <Icon
                    name="circle-check"
                    size="large"
                    textSize="2"
                    textColor="success"
                    colorShade="on-scheme"
                  />
                  <Title as="h1" textSize="2" textSizeMobile="3" mt="3">
                    {order.gift
                      ? `Thank you, ${firstName(order.name)}`
                      : `Welcome aboard, ${firstName(order.name)}`}
                  </Title>
                  <SubTitle as="p" textSize="5" className="noon-words">
                    {order.gift
                      ? `We’d send the course to ${firstName(order.gift.name)} at ${order.gift.email}, and your receipt for $${plan.price} to ${order.email}.`
                      : `Your course is open. We’d send your receipt for $${plan.price} to ${order.email}.`}{' '}
                    This demo sends nothing.
                  </SubTitle>
                </Block>
                {!order.gift && (
                  <>
                    <IconRow
                      icon="play"
                      title="Watch the first lesson"
                      text="Nine minutes, and no math yet."
                    />
                    <IconRow
                      icon="print"
                      title="Print the tables"
                      text="The sun’s place for every day, and a worksheet to go with them."
                    />
                    {live && order.plan !== 'own' && (
                      <IconRow
                        icon="calendar"
                        title="Come to the next live class"
                        text={`${whenOf(live)}. Bring a question.`}
                      />
                    )}
                  </>
                )}
                <Buttons mt="5" mb="0">
                  {order.gift ? (
                    <Button as={RouterLink} to="/" color="primary">
                      Back to the course
                    </Button>
                  ) : (
                    <>
                      <Button
                        as={RouterLink}
                        to="/lessons/why-the-sun-knows"
                        color="primary"
                      >
                        <Icon name="play" />
                        <span>Start lesson one</span>
                      </Button>
                      <Button as={RouterLink} to="/my-course">
                        Go to my course
                      </Button>
                    </>
                  )}
                </Buttons>
              </>
            ) : (
              <>
                <Title as="h1" textSize="3">
                  You haven’t enrolled yet
                </Title>
                <Paragraph mb="4">
                  Your welcome shows here once you do.
                </Paragraph>
                <Button as={RouterLink} to="/enroll" color="primary">
                  Enroll
                </Button>
              </>
            )}
          </Box>
        </Column>
      </Columns>
    </Band>
  );
}
