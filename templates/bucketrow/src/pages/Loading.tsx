import { Button, EmptyState, Icon, Loader } from '@allxsmith/bestax-bulma';

/** What shows while the incidents are first read. */
export const Loading = () => (
  <div className="whole">
    <Loader aria-label="Reading the incidents" />
  </div>
);

/** What shows when the incident tool can't be read. */
export const NoAnswer = () => (
  <main className="whole">
    <EmptyState
      size="large"
      icon={<Icon name="plug-circle-xmark" />}
      title="The incident tool didn’t answer"
      titleAs="h1"
      description="That isn’t the same as nothing being wrong. Ask whoever is on call."
    >
      <EmptyState.Actions>
        <Button color="primary" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  </main>
);
