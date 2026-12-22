import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Divider,
  Icon,
  IconText,
  Level,
  Link,
  Title,
} from '@allxsmith/bestax-bulma';

/**
 * A heading over a part of a page, with a rule under it and, at its right,
 * a link to the rest.
 */
export function SectionTitle({
  children,
  id,
  link,
}: {
  children: ReactNode;
  id?: string;
  link?: { label: string; to: string };
}) {
  return (
    <>
      <Level isMobile mb="2">
        <Level.Left>
          <Title
            as="h2"
            id={id}
            textSize="4"
            textWeight="semibold"
            fontFamily="secondary"
            mb="0"
          >
            {children}
          </Title>
        </Level.Left>
        {link && (
          <Level.Right>
            <Link
              as={RouterLink}
              to={link.to}
              textSize="7"
              textWeight="medium"
              textColor="primary"
              colorShade="on-scheme"
            >
              <IconText>
                <span>{link.label}</span>
                <Icon name="arrow-right" />
              </IconText>
            </Link>
          </Level.Right>
        )}
      </Level>
      <Divider mt="0" mb="5" />
    </>
  );
}
