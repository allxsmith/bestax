import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Icon,
  Loader,
  Notification,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { PaleNotice, PaleTag } from '../blocks/pale-tones';
import { PageHead } from '../composites/PageHead.tsx';
import { Row } from '../composites/Row.tsx';
import { useSaid } from '../composites/useSaid.tsx';
import { useWork } from '../composites/useWork.ts';
import { daysAgo } from '../clock.ts';
import { dayWords } from '../format.ts';
import { usePurse } from '../purse.tsx';
import type { WayBack } from '../wallet/types.ts';

const KINDS: Record<WayBack['kind'], { icon: string; title: string }> = {
  device: { icon: 'mobile-screen', title: 'Another device' },
  people: { icon: 'user-group', title: 'People you trust' },
  words: { icon: 'file-lines', title: 'Words on paper' },
};

const COUNTS = ['No way', 'One way', 'Two ways', 'Three ways'];

function checkedWords({ words, checkedAt }: WayBack) {
  if (!checkedAt) return words;
  const day = dayWords(checkedAt);
  const when = daysAgo(checkedAt) < 2 ? day.toLowerCase() : `on ${day}`;
  return `${words}. Checked ${when}`;
}

export function Recovery() {
  const { wallet } = usePurse();
  const { problem, run, running } = useWork();
  const { line, say } = useSaid();
  const [ways, setWays] = useState<WayBack[]>();
  const [hasFailed, setHasFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let isOld = false;
    wallet.waysBack().then(
      next => {
        if (isOld) return;
        setWays(next);
        setHasFailed(false);
      },
      () => !isOld && setHasFailed(true)
    );
    return () => {
      isOld = true;
    };
  }, [tries, wallet]);

  const ready = ways?.filter(way => way.ready).length ?? 0;
  const count = COUNTS[ready] ?? `${ready} ways`;
  return (
    <>
      {line}
      <PageHead
        title={
          ways
            ? `${count} back in ${ready === 1 ? 'is' : ready ? 'are' : 'is'} ready`
            : 'Ways back in'
        }
      >
        If this device is lost, these are how you get your purse back. The demo
        only shows the steps: there’s no phrase here to write down.
      </PageHead>
      {(problem || hasFailed) && (
        <Notification color="danger" role="alert">
          <Flex alignItems="center" justifyContent="space-between" gap="2">
            {problem ?? 'The wallet isn’t answering.'}
            {hasFailed && (
              <Button size="small" onClick={() => setTries(tries + 1)}>
                Try again
              </Button>
            )}
          </Flex>
        </Notification>
      )}
      {!ways ? (
        !hasFailed && (
          <Flex justifyContent="center" p="6">
            <Loader aria-label="Reading your ways back in" />
          </Flex>
        )
      ) : (
        <Box p="0" className="rows">
          <UnorderedList>
            {ways.map(way => (
              <Row
                key={way.id}
                {...KINDS[way.kind]}
                actions={
                  <>
                    {way.ready ? (
                      <PaleTag color="primary" isRounded>
                        <Icon name="check" size="small" /> Ready
                      </PaleTag>
                    ) : (
                      <PaleTag isRounded className="is-off">
                        {way.status ??
                          (way.checkedAt ? 'Not working' : 'Not set up')}
                      </PaleTag>
                    )}
                    {(way.ready || way.checkedAt) && (
                      <Button
                        size="small"
                        isLoading={running === way.id}
                        disabled={Boolean(running)}
                        aria-label={`Check again: ${way.words}`}
                        onClick={async () => {
                          let works = false;
                          const isDone = await run(way.id, async () => {
                            const checked = await wallet.checkWayBack(way.id);
                            works = checked.ready;
                            setWays(before =>
                              before?.map(each =>
                                each.id === checked.id ? checked : each
                              )
                            );
                          });
                          if (isDone)
                            say(
                              `${way.words}: it ${works ? 'still works' : 'doesn’t work any more'}`
                            );
                        }}
                      >
                        Check again
                      </Button>
                    )}
                  </>
                }
              >
                {checkedWords(way)}
              </Row>
            ))}
          </UnorderedList>
        </Box>
      )}
      <PaleNotice color="danger" className="warning">
        <Icon name="circle-exclamation" />
        <span>
          Nobody who helps you will ever ask for your words. Anyone who does is
          robbing you.
        </span>
      </PaleNotice>
    </>
  );
}
