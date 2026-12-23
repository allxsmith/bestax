import { Block, Flex, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { FIRM } from '../content';
import { Initials } from './Initials';

/** The firm's monogram and its name, with a line under it from a tablet up. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="1.5">
      <Initials name={FIRM.name} initials="W&A" size={40} />
      <Block mb="0">
        <Title as="p" textSize="5" mb="0">
          {FIRM.name}
        </Title>
        <Paragraph textSize="7" textColor="grey" displayMobile="none">
          Attorneys at law · {FIRM.city}
        </Paragraph>
      </Block>
    </Flex>
  );
}
