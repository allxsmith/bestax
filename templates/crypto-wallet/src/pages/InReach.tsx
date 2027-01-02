import { Box, Paragraph } from '@allxsmith/bestax-bulma';
import { Flow } from '../composites/Flow.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { Sites } from '../composites/Sites.tsx';
import { usePurse } from '../purse.tsx';
import { reachWords } from '../reach.ts';

export function InReach() {
  const { grants, reach } = usePurse();
  return (
    <>
      {grants.length ? (
        <PageHead
          title={`${reachWords(reach).replace(/^y/, 'Y')} could leave without asking you`}
        >
          You gave these sites a limit, and they can take up to it whenever they
          like. The rest moves only when you say so.
        </PageHead>
      ) : (
        <PageHead title="Nothing leaves without asking you">
          A site that wants to take coins later has to ask, and you can give it
          a limit. Until you do, all of it moves only when you say so.
        </PageHead>
      )}
      {reach.flows.length > 0 && (
        <Box className="flow-card">
          <div className="flow-sides" aria-hidden>
            <Paragraph>What you have</Paragraph>
            <Paragraph>Who can move it</Paragraph>
          </div>
          <Flow />
        </Box>
      )}
      <Sites />
    </>
  );
}
