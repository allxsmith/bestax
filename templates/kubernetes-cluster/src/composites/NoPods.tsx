import { PanelEmpty } from '../blocks/dashboard-panels';
import { useCluster } from '../useCluster.tsx';

/** What a panel about pods holds when none match the namespace and the node. */
export function NoPods() {
  const { namespace, node } = useCluster().shown;
  return (
    <PanelEmpty
      title="No pods"
      description={`Nothing in ${namespace ?? 'any namespace'} runs on ${node ?? 'this cluster'}.`}
    />
  );
}
