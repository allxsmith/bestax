import { Button, EmptyState, Icon, Loader } from '@allxsmith/bestax-bulma';

/** What shows while the scanner is first read. */
export const Loading = () => (
  <div className="whole">
    <Loader aria-label="Reading the scanner" />
  </div>
);

/** What shows when the scanner can't be read. */
export const NoAnswer = () => (
  <main className="whole">
    <EmptyState
      size="large"
      icon={<Icon name="plug-circle-xmark" />}
      title="The scanner didn’t answer"
      titleAs="h1"
      description="None of its alerts could be read, so there’s nothing to sift."
    >
      <EmptyState.Actions>
        <Button color="primary" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  </main>
);
