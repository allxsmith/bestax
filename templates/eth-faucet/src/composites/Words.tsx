import {
  Box,
  CopyButton,
  DescriptionList,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { short } from '../format.ts';
import { RETURN_ADDRESS, RULES } from '../site.ts';

export const RuleList = () => (
  <DescriptionList hasDividers className="rules">
    {RULES.map(([about, rule]) => (
      <DescriptionList.Item key={about} label={about} value={rule} />
    ))}
  </DescriptionList>
);

/** Where unused coins go back to. */
export const PourBack = () => (
  <Box className="pour-back" id="pour-back">
    <Icon name="rotate-left" size="medium" />
    <div className="pour-back-words">
      <Title as="h2" mb="0">
        Pour back what you don’t use
      </Title>
      <Paragraph>
        Two claims’ worth keeps one more developer going for two days.
      </Paragraph>
    </div>
    <div className="pour-back-to">
      <span className="is-mono">{short(RETURN_ADDRESS)}</span>
      <CopyButton
        value={RETURN_ADDRESS}
        labels={{ copy: 'Copy the address' }}
      />
    </div>
  </Box>
);
