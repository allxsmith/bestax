import { Link as RouterLink } from 'react-router';
import { Button, CopyButton, Icon, Tag } from '@allxsmith/bestax-bulma';
import {
  SlotCover,
  WorkCard,
  WorkDescription,
  WorkFigure,
  WorkFigures,
  WorkFooter,
  WorkTitle,
} from '../blocks/work-grid';
import { KINDS, LANGUAGES, short, usesLine, type Project } from '../content';
import { ProjectPreview } from './ProjectPreview';

/** A project: what it looks like, what it does, its figures and the way in. */
export function ProjectCard({ project }: { project: Project }) {
  const to = `/projects/${project.slug}`;
  return (
    <WorkCard
      surface="card"
      to={to}
      cover={
        <SlotCover>
          <ProjectPreview preview={project.preview} />
        </SlotCover>
      }
    >
      <WorkTitle
        to={to}
        className="is-family-monospace"
        tag={
          project.archived ? (
            <Tag color="warning">
              <Icon name="box-archive" size="small" />
              <span>Archived</span>
            </Tag>
          ) : (
            <Tag>{KINDS[project.kind].one}</Tag>
          )
        }
      >
        {project.slug}
      </WorkTitle>
      <WorkDescription>{project.line}</WorkDescription>
      <WorkFigures>
        <WorkFigure dot={LANGUAGES[project.language]}>
          {project.language}
        </WorkFigure>
        <WorkFigure icon="star" iconColor="warning">
          {short(project.stars)}
        </WorkFigure>
        <WorkFigure icon={project.archived ? 'box-archive' : 'download'}>
          {usesLine(project)}
        </WorkFigure>
      </WorkFigures>
      <WorkFooter>
        <Button
          as={RouterLink}
          to={to}
          size="small"
          color="primary"
          isLight
          aria-label={`Case study: ${project.slug}`}
        >
          <span>Case study</span>
          <Icon name="arrow-right" size="small" />
        </Button>
        <CopyButton
          value={project.install}
          size="small"
          showLabel
          labels={{ copy: 'Copy install' }}
        />
      </WorkFooter>
    </WorkCard>
  );
}
