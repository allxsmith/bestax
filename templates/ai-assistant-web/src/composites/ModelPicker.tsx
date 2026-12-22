import { useState } from 'react';
import { Link } from 'react-router';
import {
  Button,
  Divider,
  Flex,
  Icon,
  Menu,
  Paragraph,
  Popover,
  Span,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import { MODELS, modelById, type Model } from '../chat/seed.ts';
import { planById, usePaid } from '../account/plans.ts';
import { useChats } from '../chat/store.tsx';

/** A model's line in the picker: its icon on a tile, its name, its tags and what it's for. */
function ModelItem({
  model,
  picked,
  left,
  isOnPlan,
  onPick,
}: {
  model: Model;
  picked: boolean;
  /** Messages left in this window. */
  left: number;
  /** Whether the person's plan has it at all. */
  isOnPlan: boolean;
  onPick: () => void;
}) {
  return (
    <Menu.Item
      as="button"
      // Each model is a button that says whether it is the one picked.
      aria-pressed={picked}
      active={picked}
      onClick={onPick}
    >
      <Flex alignItems="center" gap="1">
        <Icon
          name={model.icon}
          size="medium"
          bgColor={picked ? 'primary' : 'grey-lighter'}
          textColor={picked ? 'white' : 'grey-dark'}
          radius="normal"
        />
        <Flex
          flexDirection="column"
          alignItems="flex-start"
          flexGrow="1"
          style={{ minWidth: 0 }}
        >
          <Flex alignItems="center" columnGap="1" flexWrap="wrap">
            <Strong textColor="inherit">{model.name}</Strong>
            {model.tag && <Tag mb="0">{model.tag}</Tag>}
            {model.plan && (
              <Tag color="warning" isLight mb="0">
                {model.plan}
              </Tag>
            )}
          </Flex>
          <Span textSize="7">
            {left > 0
              ? model.line
              : isOnPlan
                ? 'Used up for this window'
                : `Comes with ${model.plan}`}
          </Span>
        </Flex>
        {picked && <Icon name="check" />}
      </Flex>
    </Menu.Item>
  );
}

/**
 * The model picker in the composer's toolbar: a Popover from a small ghost
 * Button, holding a Menu of the three models, the picked one pressed, what the
 * plan allows, and a link to the page that compares them. It opens on whichever
 * side has room, so it's whole near the top of a page and at its foot.
 */
export function ModelPicker({
  modelId,
  onPick,
  showsCaps = true,
}: {
  modelId: string;
  onPick: (id: string) => void;
  /** Says which models are used up, and what the plan allows. */
  showsCaps?: boolean;
}) {
  const store = useChats();
  const [open, setOpen] = useState(false);
  const plan = planById(usePaid().plan);
  const picked = modelById(modelId);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      position="auto"
      ariaLabel="Model"
      trigger={
        <Button
          type="button"
          size="small"
          color="ghost"
          aria-label={`Model: ${picked.name}`}
        >
          <Icon name={picked.icon} />
          <Span>{picked.name}</Span>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size="small" />
        </Button>
      }
    >
      {/* As wide as its longest line on a wide screen, and on a phone short
          of the screen's edges. On a short screen it scrolls. */}
      <Popover.Body
        style={{
          width: 'min(22rem, 100vw - 6.5rem)',
          maxHeight: 'max(45vh, 100vh - 28rem)',
          overflowY: 'auto',
        }}
      >
        <Menu>
          <Menu.Label>Model</Menu.Label>
          <Menu.List>
            {MODELS.map(model => (
              <ModelItem
                key={model.id}
                model={model}
                picked={model.id === picked.id}
                left={
                  showsCaps
                    ? store.capOf(model.id) - (store.used[model.id] ?? 0)
                    : model.cap
                }
                isOnPlan={!showsCaps || store.capOf(model.id) > 0}
                onPick={() => {
                  onPick(model.id);
                  setOpen(false);
                }}
              />
            ))}
          </Menu.List>
        </Menu>
        <Divider my="2" />
        <Paragraph textSize="7" mb="1">
          <Icon name="eye" size="small" textColor="primary" mr="1" />
          <Strong>Every model shows its thinking</Strong>
        </Paragraph>
        {showsCaps && (
          <Paragraph textSize="7" textColor="grey" mb="2">
            {plan.name}: {store.capOf('current')} Current
            {store.capOf('headwater') > 0 &&
              ` and ${store.capOf('headwater')} Headwater`}{' '}
            messages every 5 hours.
          </Paragraph>
        )}
        <Button as={Link} to="/features#models" size="small" color="ghost">
          <Icon name="scale-balanced" />
          <span>Compare models</span>
        </Button>
      </Popover.Body>
    </Popover>
  );
}
