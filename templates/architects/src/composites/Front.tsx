import type { ReactNode } from 'react';
import { FRONTS } from '../drawings/fronts.tsx';
import { Feet, Person } from '../drawings/parts.tsx';
import type { Project } from '../projects.ts';

/** One building's front on a piece of street `long` feet long. */
export const Front = ({
  project,
  long,
  top = project.high + 5,
  children,
}: {
  project: Project;
  long: number;
  top?: number;
  children?: ReactNode;
}) => (
  <div className="on-ground">
    <Feet long={long} top={top}>
      {FRONTS[project.id]}
      {project.wide + 6 < long && <Person x={project.wide + 5} />}
      {children}
    </Feet>
  </div>
);
