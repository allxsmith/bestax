import { Icon, Timeline } from '@allxsmith/bestax-bulma';

export interface NextStep {
  icon: string;
  title: string;
  text: string;
}

/** What happens after a request is sent, in order. */
export function NextSteps({ steps }: { steps: NextStep[] }) {
  return (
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
  );
}
