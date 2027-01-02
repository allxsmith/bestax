import { Button, EmptyState, Icon, Loader } from '@allxsmith/bestax-bulma';

/** What shows while the inventory is first read. */
export const Loading = () => (
  <div className="whole">
    <Loader aria-label="Reading the inventory" />
  </div>
);

/** What shows when the inventory can't be read. */
export const NoAnswer = () => (
  <main className="whole">
    <EmptyState
      size="large"
      icon={<Icon name="plug-circle-xmark" />}
      title="The inventory didn’t answer"
      titleAs="h1"
      description="None of its places could be read, so there’s no map to draw."
    >
      <EmptyState.Actions>
        <Button color="primary" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  </main>
);
