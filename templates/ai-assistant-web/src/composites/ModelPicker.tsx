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
import { useChats } from '../chat/store.tsx';

/** A model's line in the picker: its icon on a tile, its name, its tags and what it's for. */
function ModelItem({
  model,
  picked,
  left,
  onPick,
}: {
  model: Model;
  picked: boolean;
  /** Messages left in this window. */
  left: number;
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
      <Flex alignItems="center" gap="3">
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
          <Flex alignItems="center" gap="2">
            <Strong textColor="inherit">{model.name}</Strong>
            {model.tag && <Tag mb="0">{model.tag}</Tag>}
            {model.plan && (
              <Tag color="warning" isLight mb="0">
                {model.plan}
              </Tag>
            )}
          </Flex>
          <Span textSize="7">
            {left > 0 ? model.line : 'Used up for this window'}
          </Span>
        </Flex>
        {picked && <Icon name="check" />}
      </Flex>
    </Menu.Item>
  );
}

/**
 * The model picker in the composer's toolbar: a Popover from a small ghost
 * Button, holding a Menu of the three models as radio items, what the plan
 * allows, and a link to the page that compares them.
 */
export function ModelPicker({
  modelId,
  onPick,
}: {
  modelId: string;
  onPick: (id: string) => void;
}) {
  const store = useChats();
  const [open, setOpen] = useState(false);
  const picked = modelById(modelId);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      position="top-left"
      ariaLabel="Model"
      trigger={
        <Button size="small" color="ghost" aria-label={`Model: ${picked.name}`}>
          <Icon name={picked.icon} />
          <Span>{picked.name}</Span>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size="small" />
        </Button>
      }
    >
      <Menu style={{ minWidth: '18rem' }}>
        <Menu.Label>Model</Menu.Label>
        <Menu.List role="menu">
          {MODELS.map(model => (
            <ModelItem
              key={model.id}
              model={model}
              picked={model.id === picked.id}
              left={model.cap - (store.used[model.id] ?? 0)}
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
      <Paragraph textSize="7" textColor="grey" mb="2">
        Plus: 150 Current and 40 Headwater messages every 5 hours.
      </Paragraph>
      <Button as={Link} to="/features#models" size="small" color="ghost">
        <Icon name="scale-balanced" />
        <span>Compare models</span>
      </Button>
    </Popover>
  );
}
