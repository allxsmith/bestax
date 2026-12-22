import type { ReactNode } from 'react';
import { Block, SubTitle, Title } from '@allxsmith/bestax-bulma';
import { Band, SoftTag } from '../../blocks/marketing-kit';

/** A page's own head: an eyebrow, the page's title and a lead, on a soft band. */
export function PageHead({
  icon,
  eyebrow,
  title,
  text,
  children,
}: {
  icon: string;
  eyebrow: string;
  title: string;
  text: string;
  /** What sits under the lead, such as a search box or two buttons. */
  children?: ReactNode;
}) {
  return (
    <Band tone="soft">
      <Block textAlign="centered" mb="0">
        <SoftTag icon={icon} isRounded>
          {eyebrow}
        </SoftTag>
        <Title as="h1" textSize="2" textWeight="bold" mt="4" mb="4">
          {title}
        </Title>
        <SubTitle
          as="p"
          textSize="5"
          mx="auto"
          mb={children ? '5' : '0'}
          style={{ maxWidth: '46rem' }}
        >
          {text}
        </SubTitle>
        {children}
      </Block>
    </Band>
  );
}
