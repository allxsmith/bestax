import { useNavigate, useSearchParams } from 'react-router';
import {
  Block,
  Card,
  Column,
  Columns,
  Flex,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { DonationForm } from '../blocks/donation-form';
import { Faq } from '../blocks/faq';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { Campaign } from '../composites/GiveBox';
import { IconRow } from '../composites/IconRow';
import { AMOUNTS, GIVING_QUESTIONS, OTHER_WAYS, TOWARD } from '../content';
import { keepGift } from '../giving';

/**
 * The donation form, with the campaign beside it. The address starts it on a
 * gift: `?often=month&dollars=20`.
 */
export function Donate() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const often = params.get('often');
  const toward = params.get('toward') ?? '';
  return (
    <>
      <Band tone="muted">
        <Columns mb="4">
          <Column sizeDesktop="8">
            <Title as="h1" textSize="1" textSizeMobile="2" textWeight="bold">
              Give to Rootward
            </Title>
            <SubTitle as="p" textSize="5" mt="3">
              Every dollar plants, waters or restores something in the valley.
              Eighty-four cents of it goes straight to the work.
            </SubTitle>
          </Column>
        </Columns>
        <DonationForm
          // A link to another gift starts the form anew on it.
          key={params.toString()}
          amounts={AMOUNTS}
          toward={TOWARD}
          minimum={5}
          reaches="the trees"
          newsletter="Send me the Root Letter, once a month"
          note="Change or stop a monthly gift any time from your receipt. Gifts are tax-deductible."
          receiptPrefix="RW"
          initial={{
            often: often === 'once' || often === 'month' ? often : undefined,
            dollars: Number(params.get('dollars')) || undefined,
            toward: TOWARD.includes(toward) ? toward : undefined,
          }}
          onSubmit={donation => {
            keepGift(donation);
            navigate('/donate/thanks');
          }}
          aside={
            <>
              <Block mb="5">
                <Campaign compact />
              </Block>
              <Card>
                <Card.Content>
                  <Title as="h2" textSize="5" textWeight="semibold" mb="4">
                    Other ways to give
                  </Title>
                  <Flex flexDirection="column" gap="1.5">
                    {OTHER_WAYS.map(([icon, title, text]) => (
                      <IconRow
                        key={title}
                        icon={icon}
                        title={title}
                        text={text}
                      />
                    ))}
                  </Flex>
                </Card.Content>
              </Card>
            </>
          }
        />
      </Band>
      <Band aria-labelledby="questions-title">
        <Faq
          questions={GIVING_QUESTIONS}
          head={
            <SectionHead
              id="questions-title"
              icon="circle-question"
              eyebrow="Questions"
              title="Questions about giving"
              align="left"
            />
          }
        />
      </Band>
    </>
  );
}
