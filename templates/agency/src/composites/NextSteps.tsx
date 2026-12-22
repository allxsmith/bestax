import { Box, Icon, Timeline, Title } from '@allxsmith/bestax-bulma';

export interface NextStep {
  icon: string;
  title: string;
  text: string;
}

/** What happens after a brief is sent, as a Timeline on the scheme's second shade. */
export function NextSteps({ steps }: { steps: NextStep[] }) {
  return (
    <Box bgColor="scheme-main-bis" shadow="shadowless" mb="0">
      <Title as="h2" textSize="5" textWeight="bold" mb="4">
        What happens next
      </Title>
      <Timeline color="primary" titleAs="h3">
        {steps.map(step => (
          <Timeline.Item
            key={step.title}
            title={step.title}
            icon={<Icon name={step.icon} />}
          >
            {step.text}
          </Timeline.Item>
        ))}
      </Timeline>
    </Box>
  );
}
