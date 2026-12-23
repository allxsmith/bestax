import { Block, Box, Icon, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import { useColorMode } from '../blocks/color-scheme';
import { TownMap } from '../scenes/town-map';
import type { Company } from '../data/jobs';

/** Where a company's workplace is: the town from above with a pin, and the address. */
export function PlaceCard({
  company,
  title,
}: {
  company: Company;
  /** A heading over the address. Left out, the office's name leads. */
  title?: string;
}) {
  const { scheme } = useColorMode();
  return (
    <Box mb="0" p="0" overflow="clipped">
      <Block relative mb="0" aria-hidden="true">
        <TownMap
          seed={company.founded}
          palette={scheme === 'dark' ? 'dusk' : 'day'}
          still
          label=""
        />
        <Block
          overlay
          mb="0"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          <Icon
            name="building"
            size="large"
            radius="rounded"
            textSize="5"
            bgColor="primary"
            textColor="white"
            className="map-pin"
          />
        </Block>
      </Block>
      <Paragraph p="4">
        <Strong display="block">{title ?? company.office}</Strong>
        {title ? `${company.office}, ${company.street}` : company.street}
      </Paragraph>
    </Box>
  );
}
