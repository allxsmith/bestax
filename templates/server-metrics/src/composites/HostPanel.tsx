// A panel of the host on show: its figures, or why there are none.
import { DashPanel, type DashPanelProps } from '../blocks/dashboard-shell';
import { PanelEmpty, PanelLoading } from '../blocks/dashboard-panels';
import type { PanelId } from '../rows.ts';
import { useHost } from '../useHost.tsx';

export function HostPanel({
  children,
  data,
  status,
  tone,
  ...panel
}: DashPanelProps & { id: PanelId }) {
  const { host, loading } = useHost();
  const silent = host.silentFor !== undefined;
  if (loading || silent)
    return (
      <DashPanel {...panel}>
        {loading ? (
          <PanelLoading lines={panel.compact ? 3 : 5} />
        ) : (
          <PanelEmpty
            title="No data"
            description={
              panel.compact
                ? undefined
                : `${host.id} last reported ${host.silentFor} minutes ago.`
            }
          />
        )}
      </DashPanel>
    );
  return (
    <DashPanel {...panel} data={data} status={status} tone={tone}>
      {children}
    </DashPanel>
  );
}
