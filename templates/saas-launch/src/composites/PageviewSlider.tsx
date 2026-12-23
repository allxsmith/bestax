import { Box, Flex, IconText, Slider, Tag } from '@allxsmith/bestax-bulma';
import { PAGEVIEWS } from '../content';

/** How many pageviews a month, on a Slider whose steps set the plans' prices. */
export function PageviewSlider({
  step,
  onChange,
}: {
  step: number;
  onChange: (step: number) => void;
}) {
  return (
    <Box>
      <Flex justifyContent="space-between" alignItems="center" mb="3">
        <IconText
          iconProps={{ name: 'chart-column', textColor: 'grey' }}
          display="inline-flex"
          flexWrap="nowrap"
          textWeight="semibold"
        >
          <span id="pageviews-label">Monthly pageviews</span>
        </IconText>
        <Tag
          size="medium"
          backgroundColor="primary"
          backgroundColorShade="soft"
        >
          {PAGEVIEWS[step].label}
        </Tag>
      </Flex>
      <Slider
        aria-labelledby="pageviews-label"
        color="primary"
        min={0}
        max={PAGEVIEWS.length - 1}
        step={1}
        value={step}
        onChange={onChange}
        marks={PAGEVIEWS.map((p, value) => ({ value, label: p.label }))}
        getAriaValueText={value =>
          `${PAGEVIEWS[value].label} pageviews a month`
        }
      />
    </Box>
  );
}
