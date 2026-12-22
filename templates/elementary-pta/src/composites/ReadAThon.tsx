import type { ReactNode } from 'react';
import { CampaignProgress } from '../blocks/campaign-progress';
import { READ_A_THON } from '../content';

/** How the Read-a-thon is going, on the home page and the fundraisers page. */
export function ReadAThon({
  layout,
  action,
}: {
  layout?: 'wide';
  action?: ReactNode;
}) {
  return (
    <CampaignProgress
      {...READ_A_THON}
      layout={layout}
      action={action}
      level="h2"
    />
  );
}
