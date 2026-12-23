// The page a one-page dashboard sits in: the app shell, folded to its rail,
// with a link for each row, a search over the rows and panels, the alerts
// under the bell and the light and dark switch.
import type { ReactNode } from 'react';
import { Box, Flex, Icon, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { AppShell, Notifications, SearchButton } from '../app-shell';
import { SchemeToggle } from '../color-scheme';
import { useRowOrder } from '../dashboard-shell';

/** A row of the dashboard, for its link in the column and its entries in the search. */
export interface FrameRow {
  /** The `id` of the row's `DashRow`. */
  id: string;
  title: string;
  /** A Font Awesome name: what the folded column shows for the row. */
  icon: string;
  /** Its panels, for the count beside the row and the search. */
  panels: { id: string; title: string }[];
  /** How many of its alerts are firing. */
  firing?: number;
}

/** An alert under the bell. */
export interface FrameAlert {
  id: string;
  text: ReactNode;
  state: 'firing' | 'pending';
  /** How long it has been so, already written. */
  since: string;
}

/** Something else the search offers, such as a host to switch to. */
export interface FrameAction {
  id: string;
  label: string;
  group: string;
  icon: string;
  onSelect: () => void;
}

export interface DashFrameProps {
  /** The app's name, beside its mark. */
  name: string;
  /** A Font Awesome name: the app's mark. */
  icon: string;
  rows: FrameRow[];
  alerts?: FrameAlert[];
  /** What the search offers beyond the rows and their panels. */
  actions?: FrameAction[];
  searchPlaceholder?: string;
  /** A line at the foot of the open column that says where the figures come from. */
  dataNote?: ReactNode;
  /** The dashboard: its `DashBar` and its `DashRows`. */
  children: ReactNode;
}

/** Goes to a row or a panel by its hash, again if the address already names it. */
function goTo(hash: string) {
  const { pathname, search } = window.location;
  if (window.location.hash === hash)
    window.history.replaceState(
      window.history.state,
      '',
      `${pathname}${search}`
    );
  window.location.hash = hash;
}

/** The frame of a one-page dashboard. It sits inside the page's `Dashboard`. */
export function DashFrame({
  name,
  icon,
  rows,
  alerts = [],
  actions = [],
  searchPlaceholder = 'Search the panels',
  dataNote,
  children,
}: DashFrameProps) {
  const ordered = useRowOrder(rows);
  return (
    <AppShell
      brand={
        // The gap closes up on the narrowest phones, so the name shows whole.
        <Flex
          alignItems="center"
          style={{ gap: 'clamp(0.25rem, calc((100vw - 300px) / 5), 1rem)' }}
        >
          <Icon
            name={icon}
            size="medium"
            bgColor="primary"
            textColor="white"
            radius="normal"
          />
          <Strong>{name}</Strong>
        </Flex>
      }
      rows={ordered.map(row => ({
        id: row.id,
        label: row.title,
        icon: row.icon,
        count: row.panels.length,
        alert: row.firing ? `${row.firing} firing` : undefined,
      }))}
      rowsLabel="On this dashboard"
      navLabel="Rows"
      defaultCollapsed
      navFooter={
        dataNote && (
          <Box
            hasShadow={false}
            bgColor="info"
            backgroundColorShade="soft"
            p="3"
            mt="5"
            mb="0"
          >
            <Flex alignItems="center" gap="1" mb="1">
              <Icon name="flask" textColor="info" colorShade="bold" />
              <Strong textColor="info" colorShade="bold">
                Demo data
              </Strong>
            </Flex>
            <Paragraph textSize="7">{dataNote}</Paragraph>
          </Box>
        )
      }
      search={
        <SearchButton
          placeholder={searchPlaceholder}
          actions={[
            ...ordered.flatMap(row => [
              {
                id: `#${row.id}`,
                label: row.title,
                group: 'Rows',
                icon: <Icon name={row.icon} />,
              },
              ...row.panels.map(panel => ({
                id: `#${row.id}/${panel.id}`,
                label: panel.title,
                group: 'Panels',
                icon: <Icon name="chart-area" />,
              })),
            ]),
            ...actions.map(action => ({
              id: action.id,
              label: action.label,
              group: action.group,
              icon: <Icon name={action.icon} />,
            })),
          ]}
          onSelect={id => {
            if (id.startsWith('#')) goTo(id);
            else actions.find(action => action.id === id)?.onSelect();
          }}
        />
      }
      actions={
        <>
          <Notifications
            notices={alerts.map(alert => ({
              id: alert.id,
              icon: alert.state === 'firing' ? 'bell' : 'hourglass-half',
              color: alert.state === 'firing' ? 'danger' : 'warning',
              text: alert.text,
              when: `${alert.state === 'firing' ? 'Firing' : 'Pending'} for ${alert.since}`,
              unread: alert.state === 'firing',
            }))}
            footer={alerts.length === 0 ? 'Nothing is firing.' : undefined}
          />
          <SchemeToggle />
        </>
      }
    >
      {children}
    </AppShell>
  );
}
