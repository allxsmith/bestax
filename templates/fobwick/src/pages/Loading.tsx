import { Button, EmptyState, Icon, Loader } from '@allxsmith/bestax-bulma';

/** What shows while the key store is first read. */
export const Loading = () => (
  <div className="whole">
    <Loader aria-label="Reading the key store" />
  </div>
);

/** What shows when the key store can't be read. */
export const NoAnswer = () => (
  <main className="whole">
    <EmptyState
      size="large"
      icon={<Icon name="plug-circle-xmark" />}
      title="The key store didn’t answer"
      titleAs="h1"
      description="So there’s no saying what hangs from any key. Don’t turn one off on a guess."
    >
      <EmptyState.Actions>
        <Button color="primary" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  </main>
);
