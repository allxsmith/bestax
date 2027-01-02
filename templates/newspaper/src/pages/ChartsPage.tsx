import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import { Art } from '../composites/Art';
import {
  ChartStory,
  CostBars,
  FerryBars,
  QueueGrid,
  TripLines,
} from '../composites/Charts';
import { Byline } from '../composites/Face';
import { useTitle } from '../composites/hooks';
import { MoreStories } from '../composites/PlainStory';
import { Kicker } from '../composites/Story';
import { StoryTools } from '../composites/StoryTools';
import { CHARTS_PATH, storyOf } from '../data/stories';

const STORY = storyOf('two-years-without-a-bridge')!;

/** A story told in charts, each with its numbers to open. */
export function ChartsPage() {
  useTitle(STORY.title);
  return (
    <article className="page-width page-body">
      <header className="charts-head">
        <div>
          <Kicker>Harbor, in charts</Kicker>
          <Title as="h1" className="hd is-story" mb="0">
            {STORY.title}
          </Title>
          <Paragraph className="read is-story-dek">{STORY.dek}</Paragraph>
          <div className="charts-by">
            <Byline name={STORY.by} />
            <StoryTools
              slug={STORY.slug}
              title={STORY.title}
              path={CHARTS_PATH}
            />
          </div>
        </div>
        <Art art={STORY.art} className="is-plain" isDescribed />
      </header>
      <div className="charts-body">
        <ChartStory
          title="The ferry carried more people each summer"
          counts="Passengers a month, from May 2025 to April 2027"
          source="Harbor office counts"
        >
          {showTable => <FerryBars showTable={showTable} />}
        </ChartStory>
        <ChartStory
          title="Driving around took more than three times as long"
          counts="Minutes from Bell Hill to the fish market, by time of day on a weekday"
          source="Town traffic counts, March 2025 and March 2027"
        >
          {showTable => <TripLines showTable={showTable} />}
        </ChartStory>
        <ChartStory
          title="The line for the boat was longest on a Friday at five"
          counts="Minutes waiting for the ferry, by day and hour, in April 2027"
          source="Harbor office counts"
        >
          {showTable => <QueueGrid showTable={showTable} />}
        </ChartStory>
        <ChartStory
          title="Where the $6.4 million went"
          counts="Millions of dollars"
          source="Town accounts, April 2027"
        >
          {showTable => <CostBars showTable={showTable} />}
        </ChartStory>
        <div className="charts-more">
          <MoreStories story={STORY} title="More from the harbor" hasDek />
        </div>
      </div>
    </article>
  );
}
