import { Link } from 'react-router';
import {
  Icon,
  Link as TextLink,
  Span,
  Tag,
  type LinkProps,
} from '@allxsmith/bestax-bulma';
import type { Project } from '../chat/seed.ts';

/** The project a chat is in, as a Tag that opens the project's page. */
export function ProjectTag({
  project,
  displayMobile,
}: {
  project: Project;
  displayMobile?: LinkProps['displayMobile'];
}) {
  return (
    <TextLink
      as={Link}
      to={`/app/projects/${project.id}`}
      displayMobile={displayMobile}
    >
      <Tag color={project.color} isLight isRounded isHoverable mb="0">
        <Icon name={project.icon} size="small" />
        <Span>{project.name}</Span>
      </Tag>
    </TextLink>
  );
}
