import { Title } from '@allxsmith/bestax-bulma';
import { seriesLine, type Series } from '../content';
import { PhotoLink } from './PhotoLink';

/** A series: its cover, with its name and what's in it at the foot. */
export function SeriesCard({ series }: { series: Series }) {
  return (
    <PhotoLink
      to={`/work/${series.slug}`}
      drawing={series.cover}
      shape="portrait"
    >
      <Title
        as="h3"
        textSize="4"
        fontFamily="secondary"
        textWeight="medium"
        textColor="white"
        mb="1"
      >
        {series.name}
      </Title>
      <span>{seriesLine(series.slug)}</span>
    </PhotoLink>
  );
}
