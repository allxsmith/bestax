import { useState } from 'react';
import {
  Button,
  Divider,
  Flex,
  Icon,
  Menu,
  Paragraph,
  Popover,
  type PopoverPosition,
  Span,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import { ProjectIcon } from '../blocks/chat-sidebar';
import {
  ENDPOINT,
  MODELS,
  PROJECTS,
  type Model,
  type ProjectId,
} from '../chat/seed.ts';

/** A model's line in the picker: its icon on a tile, its name, a tag and what it's for. */
function ModelItem({
  model,
  picked,
  onPick,
}: {
  model: Model;
  picked: boolean;
  onPick: () => void;
}) {
  return (
    <Menu.Item
      as="button"
      active={picked}
      onClick={onPick}
      aria-current={picked ? 'true' : undefined}
    >
      <Flex alignItems="center" gap="2">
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
          <Flex alignItems="center" gap="1">
            <Strong textColor="inherit">{model.name}</Strong>
            {model.tag && (
              <Tag size="normal" mb="0">
                {model.tag}
              </Tag>
            )}
          </Flex>
          <Span textSize="7">{model.line}</Span>
        </Flex>
        {picked && <Icon name="check" />}
      </Flex>
    </Menu.Item>
  );
}

/**
 * The model picker in the composer's toolbar: a Popover from a small ghost
 * Button, holding a Menu of the models, the team's own endpoint, and a link
 * to Settings. Every model answers from the demo's script.
 */
export function ModelPicker({
  modelId,
  onPick,
  onManage,
}: {
  modelId: string;
  onPick: (id: string) => void;
  onManage: () => void;
}) {
  const [open, setOpen] = useState(false);
  const picked = [...MODELS, ENDPOINT].find(m => m.id === modelId) ?? MODELS[1];
  const pick = (id: string) => {
    onPick(id);
    setOpen(false);
  };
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
      <Popover.Body>
        <Menu>
          <Menu.Label>Model</Menu.Label>
          <Menu.List>
            {MODELS.map(model => (
              <ModelItem
                key={model.id}
                model={model}
                picked={model.id === picked.id}
                onPick={() => pick(model.id)}
              />
            ))}
          </Menu.List>
          <Menu.Label>Your endpoints</Menu.Label>
          <Menu.List>
            <ModelItem
              model={ENDPOINT}
              picked={ENDPOINT.id === picked.id}
              onPick={() => pick(ENDPOINT.id)}
            />
          </Menu.List>
        </Menu>
        <Divider my="2" />
        <Paragraph textSize="7" textColor="grey" mb="2">
          In this demo every model answers from a script.
        </Paragraph>
        <Button
          size="small"
          color="ghost"
          onClick={() => {
            setOpen(false);
            onManage();
          }}
        >
          <Icon name="sliders" />
          <span>Manage models in Settings</span>
        </Button>
      </Popover.Body>
    </Popover>
  );
}

/**
 * The project a chat reads: a Popover from a small ghost Button, with a Menu
 * of the projects. In a chat already under way it's a plain label.
 */
export function ProjectPicker({
  projectId,
  onPick,
  position = 'top-left',
}: {
  projectId: ProjectId;
  onPick?: (id: ProjectId) => void;
  /** Where the projects open: over the button, as the composer needs. */
  position?: PopoverPosition;
}) {
  const [open, setOpen] = useState(false);
  const project = PROJECTS.find(p => p.id === projectId) ?? PROJECTS[0];
  if (!onPick)
    return (
      <Span
        display="inline-flex"
        alignItems="center"
        gap={2}
        textSize="7"
        px="2"
      >
        <Icon name={project.icon} textColor="grey" size="small" />
        <Span textWeight="medium">{project.name}</Span>
      </Span>
    );
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      position={position}
      ariaLabel="Project"
      trigger={
        <Button
          size="small"
          color="ghost"
          aria-label={`Project: ${project.name}`}
        >
          <Icon name={project.icon} />
          <Span>{project.name}</Span>
          <Icon name="chevron-down" size="small" />
        </Button>
      }
    >
      <Popover.Body>
        <Menu>
          <Menu.Label>Project</Menu.Label>
          <Menu.List>
            {PROJECTS.map(p => (
              <Menu.Item
                key={p.id}
                as="button"
                icon={<ProjectIcon project={p} />}
                active={p.id === project.id}
                aria-current={p.id === project.id ? 'true' : undefined}
                onClick={() => {
                  onPick(p.id);
                  setOpen(false);
                }}
              >
                {p.name}
              </Menu.Item>
            ))}
          </Menu.List>
        </Menu>
      </Popover.Body>
    </Popover>
  );
}
