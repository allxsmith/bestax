import { Link } from 'react-router';
import {
  Block,
  Breadcrumb,
  Column,
  Columns,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { findPiece, type ShopSection } from '../data/products';
import { DisplayTitle } from './DisplayTitle';
import { PiecePicture } from './Pictures';

/** A collection's opening: what it is, beside two of its pieces. */
export function CollectionHead({
  section,
  path,
  text,
}: {
  section: ShopSection;
  path: string;
  text: string;
}) {
  return (
    <Block className="framed" bgColor="scheme-main-ter" mb="5">
      <Columns gap="0" mb="0">
        <Column p="6" alignSelf="center">
          <Breadcrumb aria-label="Where you are">
            <Link to="/">Home</Link>
            <Link to={path} aria-current="page">
              {section.crumb ?? section.title}
            </Link>
          </Breadcrumb>
          <DisplayTitle as="h1" textSize="1" mb="4">
            {section.title}
          </DisplayTitle>
          <Paragraph textSize="5">{text}</Paragraph>
        </Column>
        <Column p="0">
          <Columns isMobile gap="0" mb="0">
            {section.pictures?.map(({ id, color }) => {
              const piece = findPiece(id);
              return (
                piece && (
                  <Column key={id} p="0">
                    <PiecePicture piece={piece} color={color} />
                  </Column>
                )
              );
            })}
          </Columns>
        </Column>
      </Columns>
    </Block>
  );
}
