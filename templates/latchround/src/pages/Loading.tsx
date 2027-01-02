import { Button, EmptyState, Icon, Loader } from '@allxsmith/bestax-bulma';

/** What shows while the scanner is first read. */
export const Loading = () => (
  <div className="whole">
    <Loader aria-label="Reading the scans" />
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
      description="None of its scans could be read, so there’s no plan to draw."
    >
      <EmptyState.Actions>
        <Button color="primary" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  </main>
);

/** What shows when the scanner answers, and has no scan to show yet. */
export const NoScans = () => (
  <main className="whole">
    <EmptyState
      size="large"
      icon={<Icon name="moon" />}
      title="No scan has run yet"
      titleAs="h1"
      description="The plan shows how far a scan got, so it needs one to draw."
    />
  </main>
);
