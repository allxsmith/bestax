import {
  Block,
  Column,
  Columns,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { QrCard } from '../blocks/app-download';
import { Band } from '../blocks/marketing-kit';
import { downloadAddress } from '../address';
import { RainArt } from './RainArt';
import { Stores } from './Stores';

/** The band that closes a page: the stores, the code for a phone, and the rain. */
export function DownloadBand() {
  return (
    <Band aria-labelledby="get-it">
      <div className="rain-download">
        <Columns gap="0" isDesktop mb="0">
          <Column className="rain-download-words" sizeDesktop="7">
            <Title
              as="h2"
              id="get-it"
              textSize="2"
              textSizeMobile="3"
              textWeight="bold"
            >
              Give your plants a better week
            </Title>
            <SubTitle as="p" textSize="5" mt="3" mb="5" className="rain-tinted">
              Free to download. Add your first plant before the kettle boils.
            </SubTitle>
            <Stores />
            <Block mt="5" mb="0" visibilityMobile="hidden">
              <QrCard
                value={downloadAddress()}
                title="On a computer?"
                text="Point your phone’s camera here to get Rainpip."
              />
            </Block>
          </Column>
          <Column p="0">
            <RainArt className="rain-download-art" />
          </Column>
        </Columns>
      </div>
    </Band>
  );
}
