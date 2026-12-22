import { useState } from 'react';
import {
  Block,
  Collapse,
  Flex,
  Icon,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import type { StepsData } from '../chat/parts.ts';

/**
 * The steps a reply took: a bordered Collapse whose trigger sums them up,
 * open while they run and folded once they finish, unless the reader opened
 * or closed it, with each step's icon, verb and target under it.
 */
export function StepList({
  steps,
  running,
}: {
  steps: StepsData;
  running: boolean;
}) {
  // Null until the reader toggles it; until then it follows the steps.
  const [toggled, setToggled] = useState<boolean | null>(null);
  return (
    <Collapse
      bordered
      open={toggled ?? running}
      onOpenChange={setToggled}
      mb="3"
      trigger={
        <Flex alignItems="center" gap="2" px="3" py="2">
          <Icon
            name={running ? 'circle-notch' : 'list-check'}
            features={running ? 'fa-spin' : undefined}
            bgColor={running ? 'primary' : 'success'}
            backgroundColorShade="soft"
            textColor={running ? 'primary' : 'success'}
            colorShade="on-scheme"
            radius="small"
            textSize="7"
          />
          <Strong textSize="6">{steps.summary}</Strong>
          {!running && steps.seconds !== undefined && (
            <Span textSize="7" textColor="grey">
              {steps.seconds} s
            </Span>
          )}
        </Flex>
      }
    >
      <Block role="list" px="3" py="2" mb="0" textSize="7" aria-label="Steps">
        {steps.items.map((step, index) => (
          <Flex role="listitem" key={index} alignItems="center" gap="2" py="1">
            <Icon
              name={
                step.state === 'running'
                  ? 'circle-notch'
                  : step.state === 'failed'
                    ? 'circle-xmark'
                    : step.state === 'stopped'
                      ? 'circle-stop'
                      : 'circle-check'
              }
              features={step.state === 'running' ? 'fa-spin' : undefined}
              textColor={
                step.state === 'running'
                  ? 'primary'
                  : step.state === 'failed'
                    ? 'danger'
                    : step.state === 'stopped'
                      ? 'grey'
                      : 'success'
              }
              size="small"
            />
            <Span>{step.verb}</Span>
            {step.target && (
              <Span
                textWeight="semibold"
                fontFamily="code"
                style={{ minWidth: 0 }}
              >
                {step.target}
              </Span>
            )}
          </Flex>
        ))}
      </Block>
    </Collapse>
  );
}
