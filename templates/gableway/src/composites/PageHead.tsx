import type { ReactNode } from 'react';
import {
  Container,
  Flex,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';

/** A page's heading and the line under it, with the page's own controls beside them. */
export function PageHead({
  title,
  text,
  children,
}: {
  title: string;
  text?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Section bgColor="scheme-main-bis" py="5">
      <Container>
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="2"
        >
          <div>
            <Title as="h1" id="page" tabIndex={-1} textSize="3">
              {title}
            </Title>
            {text && (
              <SubTitle as="p" textSize="6" mt="1" mb="0">
                {text}
              </SubTitle>
            )}
          </div>
          {children}
        </Flex>
      </Container>
    </Section>
  );
}
