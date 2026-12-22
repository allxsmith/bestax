/**
 * A docs site's pages down the side of the page being read: sections of
 * router links under their labels, folders in them that open and close, and
 * the page on show filled. `pagesAround` and `trailTo` read the same
 * sections, for the previous and next links at a page's foot and the
 * breadcrumb at its head, so the site's order is written once.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './docs-sidebar.css';
import { Fragment, useId, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Icon, Menu, classNames } from '@allxsmith/bestax-bulma';

/** A page of the docs. */
export interface DocPage {
  /** Its router path. */
  to: string;
  label: string;
  /** After the label, such as a Tag that says "New". */
  tag?: ReactNode;
}

/** Pages under one name, which opens and closes. */
export interface DocFolder {
  label: string;
  pages: DocPage[];
}

export interface DocSection {
  label: string;
  items: (DocPage | DocFolder)[];
}

const isFolder = (item: DocPage | DocFolder): item is DocFolder =>
  'pages' in item;

/** An address without the slash a host may leave at its end. */
const clean = (path: string) => path.replace(/(.)\/+$/, '$1');

/** Whether a page is the one at an address. */
const isAt = (page: DocPage, path: string) => clean(page.to) === clean(path);

/** Every page, in the order the sidebar lists them. */
export function docPages(sections: DocSection[]): DocPage[] {
  return sections.flatMap(section =>
    section.items.flatMap(item => (isFolder(item) ? item.pages : [item]))
  );
}

/** The pages before and after an address, in the sidebar's order. */
export function pagesAround(
  sections: DocSection[],
  path: string
): { previous?: DocPage; next?: DocPage } {
  const pages = docPages(sections);
  const at = pages.findIndex(page => isAt(page, path));
  if (at < 0) return {};
  return { previous: pages[at - 1], next: pages[at + 1] };
}

/** What a page sits under, outermost first, and its own label last. */
export function trailTo(sections: DocSection[], path: string): string[] {
  for (const section of sections) {
    for (const item of section.items) {
      const page = (isFolder(item) ? item.pages : [item]).find(page =>
        isAt(page, path)
      );
      if (page) {
        return isFolder(item)
          ? [section.label, item.label, page.label]
          : [section.label, page.label];
      }
    }
  }
  return [];
}

function PageLink({ page, current }: { page: DocPage; current: string }) {
  return (
    <Menu.Item as={Link} to={page.to} active={isAt(page, current)}>
      {page.label}
      {page.tag && <> {page.tag}</>}
    </Menu.Item>
  );
}

/**
 * A folder opens when the reader arrives at one of its pages, from the
 * sidebar or from anywhere else, and stays as they leave it until the next.
 */
function Folder({ folder, current }: { folder: DocFolder; current: string }) {
  const id = useId();
  const page = folder.pages.find(each => isAt(each, current))?.to;
  const [held, setHeld] = useState(page);
  const [open, setOpen] = useState(page !== undefined);
  if (page !== held) {
    setHeld(page);
    if (page !== undefined) setOpen(true);
  }
  return (
    <Menu.Item
      as="button"
      aria-expanded={open}
      aria-controls={open ? id : undefined}
      onClick={() => setOpen(!open)}
    >
      {folder.label}
      <Icon
        name={open ? 'chevron-down' : 'chevron-right'}
        size="small"
        float="right"
        textColor="grey"
      />
      {open && (
        <Menu.List id={id}>
          {folder.pages.map(page => (
            <PageLink key={page.to} page={page} current={current} />
          ))}
        </Menu.List>
      )}
    </Menu.Item>
  );
}

export function DocsSidebar({
  sections,
  onMuted,
}: {
  sections: DocSection[];
  /** For a column on `scheme-main-bis`, the shade the items then take too. */
  onMuted?: boolean;
}) {
  const current = useLocation().pathname;
  return (
    <Menu className={classNames('docs-sidebar', { 'is-on-muted': onMuted })}>
      {sections.map(section => (
        <Fragment key={section.label}>
          <Menu.Label textWeight="semibold">{section.label}</Menu.Label>
          <Menu.List>
            {section.items.map(item =>
              isFolder(item) ? (
                <Folder key={item.label} folder={item} current={current} />
              ) : (
                <PageLink key={item.to} page={item} current={current} />
              )
            )}
          </Menu.List>
        </Fragment>
      ))}
    </Menu>
  );
}
