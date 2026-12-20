import { lazy } from 'react';
import Link from '@docusaurus/Link';
import InstallLine from '@site/src/components/InstallLine';
import MountWhenNear from '@site/src/components/MountWhenNear';
import styles from './styles.module.css';

// The AI kit loads only when the section comes near the viewport, in a chunk
// of its own.
const ChatDemo = lazy(() => import('./ChatDemo'));

const LINKS = [
  { to: '/docs/guides/library/ai', label: 'Read the AI kit guide' },
  { to: '/docs/api/ai/usechat', label: 'useChat' },
  { to: '/docs/api/ai/overview', label: 'AI kit overview' },
];

/**
 * The homepage's AI kit section: what @allxsmith/bestax-ai is, a live chat on
 * useChat and scriptedAdapter, and where to go next. It's about building an
 * AI app, where the AI-Ready section near the top is about coding agents
 * building with bestax, and the headings keep the two apart.
 */
export default function AiKitShowcase() {
  return (
    <section className={styles.section} aria-labelledby="ai-kit-title">
      <div className="container">
        <div className={styles.layout}>
          <div>
            <p className={styles.eyebrow}>AI kit</p>
            <h2 id="ai-kit-title" className={styles.heading}>
              Build the interface of your AI app
            </h2>
            <p className={styles.lede}>
              The AI kit, <code>@allxsmith/bestax-ai</code>, gives an AI app its
              interface in the bestax-bulma look: a reply rendered as it
              streams, a chat hook, and adapters for Anthropic,
              OpenAI-compatible, AI SDK and server-sent event routes, so your
              API key stays on your server.
            </p>
            <p className={styles.note}>
              The chat here answers from a script with{' '}
              <code>scriptedAdapter</code>, so it streams with no server and no
              key.
            </p>
            <InstallLine
              className={styles.install}
              command="add @allxsmith/bestax-ai"
            />
            <ul className={styles.links}>
              {LINKS.map(link => (
                <li key={link.to}>
                  <Link to={link.to}>
                    {link.label} <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <MountWhenNear className={styles.slot}>
            <ChatDemo />
          </MountWhenNear>
        </div>
      </div>
    </section>
  );
}
