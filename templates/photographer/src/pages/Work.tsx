import { useSearchParams } from 'react-router';
import {
  Button,
  Buttons,
  Container,
  Section,
  Tag,
} from '@allxsmith/bestax-bulma';
import { PhotoWall } from '../composites/PhotoWall';
import { useTitle } from '../composites/useTitle';
import { PageHead } from '../composites/Words';
import { PHOTOS, SERIES, photosIn, seriesAt, yearsOf } from '../content';

const CHOICES = [
  { slug: undefined, name: 'All', count: PHOTOS.length },
  ...SERIES.map(({ slug, name }) => ({
    slug,
    name,
    count: photosIn(slug).length,
  })),
];

/** Every photograph, or one series of them. The address keeps the pick. */
export function Work() {
  useTitle('Work');
  const [params, setParams] = useSearchParams();
  const series = seriesAt(params.get('series'));
  return (
    <>
      <PageHead
        over="Work"
        title={`Photographs, ${yearsOf(PHOTOS)}`}
        text="My favorites from every series. Pick one to see it large, with where and how it was made."
      >
        <Buttons role="group" aria-label="Series" mt="5">
          {CHOICES.map(({ slug, name, count }) => {
            const isOn = slug === series?.slug;
            return (
              <Button
                key={name}
                size="small"
                isRounded
                color={isOn ? 'primary' : undefined}
                aria-pressed={isOn}
                onClick={() =>
                  setParams(slug ? { series: slug } : {}, {
                    replace: true,
                    preventScrollReset: true,
                  })
                }
              >
                <span>{name}</span>
                <Tag isRounded ml="2">
                  {count}
                </Tag>
              </Button>
            );
          })}
        </Buttons>
      </PageHead>
      <Section>
        <Container>
          <PhotoWall
            key={series?.slug ?? 'all'}
            photos={series ? photosIn(series.slug) : PHOTOS}
            label={series?.name ?? 'All the photographs'}
            isWide
          />
        </Container>
      </Section>
    </>
  );
}
