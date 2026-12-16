import { Column, Columns, SubTitle, Title } from '@allxsmith/bestax-bulma';
import { Eyebrow } from '../blocks/marketing-kit';

/** A page's words in its night band: an eyebrow, a size 2 heading and a line. */
export function PageIntro({
  icon,
  eyebrow,
  title,
  text,
}: {
  icon: string;
  eyebrow: string;
  title: string;
  text: string;
}) {
  return (
    <Columns mb="0">
      <Column sizeTablet="10" sizeDesktop="7">
        <Eyebrow icon={icon} onPrimary>
          {eyebrow}
        </Eyebrow>
        <Title
          as="h1"
          textSize="2"
          textSizeMobile="3"
          textWeight="bold"
          textColor="white"
          mt="4"
        >
          {title}
        </Title>
        <SubTitle
          as="p"
          textSize="5"
          textColor="primary"
          colorShade="90"
          mt="3"
        >
          {text}
        </SubTitle>
      </Column>
    </Columns>
  );
}
