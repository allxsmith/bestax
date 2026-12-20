import clsx from 'clsx';
import { useStorageSlot } from '@docusaurus/theme-common';
import {
  PACKAGE_MANAGERS,
  DEFAULT_PACKAGE_MANAGER,
  TAB_STORAGE_KEY,
  renderCommand,
} from '@site/src/components/PackageManagerTabs/translate.mjs';
import styles from './styles.module.css';

/**
 * A package's install command, written for the package manager the reader
 * picked in the hero or a docs tab group, the way the hero's command is.
 * `command` is in pnpm's vocabulary (`add @allxsmith/bestax-ai`). The server
 * render shows pnpm's, since it can't know the choice.
 */
export default function InstallLine({ command, className }) {
  const [storedManager] = useStorageSlot(TAB_STORAGE_KEY);
  const manager = PACKAGE_MANAGERS.includes(storedManager)
    ? storedManager
    : DEFAULT_PACKAGE_MANAGER;
  return (
    <pre className={clsx(styles.line, className)}>
      <span className={styles.prompt} aria-hidden="true">
        $
      </span>
      <code className={styles.code}>{renderCommand(command, manager)}</code>
    </pre>
  );
}
