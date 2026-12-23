import {
  PaletteCover,
  WorkCard,
  WorkMeta,
  WorkTags,
  WorkTitle,
} from '../blocks/work-grid';
import { KIND_LABEL, type Project } from '../content';

/** A project in a grid: its poster cover, the client and year, its title and its kinds of work. */
export function ProjectCard({
  project,
  row,
}: {
  project: Project;
  /** For a row of unequal columns, whose covers keep one height. */
  row?: boolean;
}) {
  const to = `/work/${project.slug}`;
  return (
    <WorkCard
      to={to}
      cover={
        <PaletteCover
          tone={project.tone}
          icon={project.icon}
          wordmark={project.client}
          line={project.line}
          size={row ? 'row' : 'tile'}
        />
      }
    >
      <WorkMeta>
        {project.client} · {project.year}
      </WorkMeta>
      <WorkTitle to={to} arrow>
        {project.title}
      </WorkTitle>
      <WorkTags tags={project.kinds.map(kind => KIND_LABEL[kind])} />
    </WorkCard>
  );
}
