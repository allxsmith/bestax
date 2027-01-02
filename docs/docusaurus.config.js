// @ts-check
// `@type` JSDoc annotations allow editor autocompletion and type checking
// (when paired with `@ts-check`).
// There are various equivalent ways to declare your Docusaurus config.
// See: https://docusaurus.io/docs/api/docusaurus-config

import { themes as prismThemes } from 'prism-react-renderer';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { EXTRA_PACKAGES } from './src/theme/CodeBlock/sandbox/packages.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// The library version the docs were built from. A live example's StackBlitz and
// CodeSandbox buttons install a caret range from it, so a sandbox gets this
// release or a later compatible one, never an older one missing a documented prop.
const bestaxVersion = JSON.parse(
  readFileSync(path.join(__dirname, '../bulma-ui/package.json'), 'utf8')
).version;
// The same for each package beside the library in the live scope, which the
// sandbox of an example that imports it installs too. Before a package's first
// release this is a placeholder, and `releaseRange` in
// src/theme/CodeBlock/sandbox/projects.mjs says what a sandbox installs then.
const packageVersions = Object.fromEntries(
  EXTRA_PACKAGES.map(({ name, dir }) => [
    name,
    JSON.parse(
      readFileSync(path.join(__dirname, '..', dir, 'package.json'), 'utf8')
    ).version,
  ])
);

// Compact security posture for generated llms.txt / llms-full.txt. Keep in
// sync with the same block in bulma-ui/llms.txt and bulma-ui/AGENTS.md (#413).
// llmstxt.org forbids headings in this slot — paragraph + list only.
const llmsSecurityBlock = [
  'Supply-chain posture — same claims as the package README; every item is verifiable:',
  '',
  '- Signed provenance on every release (sigstore; check `npm audit signatures` or the npm Provenance section)',
  '- npm OIDC trusted publishing — no long-lived `NPM_TOKEN`; release commits are GPG-signed',
  '- Socket.dev scans every PR for malware, install scripts, obfuscated code, and privilege escalation',
  '- Install scripts blocked unless allow-listed; versions younger than 3 days will not install',
  '- Every GitHub Action pinned to a full commit SHA',
  '- CodeQL, Dependency Review, Dependabot, and a high-severity `pnpm audit` gate',
  '- Layered AI review (CodeRabbit + an independent adversarial Claude review) plus required green CI, an approving review, and a human merge',
  '',
  'Full detail: https://github.com/allxsmith/bestax/blob/main/SECURITY.md · https://bestax.io/docs/guides/security',
].join('\n');

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Bestax-Bulma',
  tagline: 'A Bulma React Component Libary',
  favicon: 'img/logo.svg',

  // Set the production url of your site here
  url: 'https://bestax.io',
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often '/<projectName>/'
  baseUrl: '/',

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'allxsmith', // Usually your GitHub org/user name.
  projectName: 'bestax', // Usually your repo name.
  trailingSlash: false,

  customFields: {
    bestaxVersion,
    packageVersions,
  },

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          editUrl: 'https://github.com/allxsmith/bestax/edit/main/docs',
        },
        blog: {
          showReadingTime: true,
          blogSidebarCount: 'ALL',
          blogSidebarTitle: 'All posts',
          // Docusaurus globs every markdown file in blog/ as a post. Keep the
          // default exclusions and also skip CLAUDE.md (an agent runbook that
          // lives in blog/, not a post).
          exclude: [
            '**/_*.{js,jsx,ts,tsx,md,mdx}',
            '**/_*/**',
            '**/*.test.{js,jsx,ts,tsx}',
            '**/__tests__/**',
            '**/CLAUDE.md',
          ],
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          editUrl: 'https://github.com/allxsmith/bestax',
          // Useful options to enforce blogging best practices
          onInlineTags: 'ignore',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],
  plugins: [
    // Keeps cssnano's discardUnused from stripping Font Awesome's @font-face
    // rules (FA v7 resolves its family through var(), which the minifier can't
    // follow). Without this every FA icon renders as a blank box in production.
    './plugins/preserve-font-face.js',
    // Copies the ionicons v8 Stencil bundle to /ionicons/ so the live examples
    // load their web components from this origin instead of unpkg.com.
    './plugins/local-ionicons.js',
    // Emits build/.devto-publish/ copies of posts flagged publish_to_devto,
    // with images and internal links rewritten to production URLs. Publishing
    // to dev.to itself stays a manual act.
    './plugins/devto-preprocessor.js',
    // Reads each template's manifest under templates/ at the repo root, with
    // the taxonomy, through scripts/lib/templates.mjs, for the Templates page.
    './plugins/templates.js',
    // Adds the Themes section: each theme in
    // src/components/ThemeGallery/themes.mjs, with its stylesheet in
    // bulma-ui/src/themes/.
    './plugins/themes.js',
    [
      // docusaurus-plugin-llms, which takes these options, followed by a note
      // in what it writes on the live examples' site images, and the
      // templates' and the themes' sections of llms.txt.
      './plugins/llms.js',
      {
        // Generate both the curated index (/llms.txt) and the full
        // concatenated docs (/llms-full.txt) at build time, per llmstxt.org.
        generateLLMsTxt: true,
        generateLLMsFullTxt: true,
        // Emit a per-page markdown file for every doc page and point llms.txt
        // at them (e.g. /docs/guides/intro.md). Without this, llms.txt links to
        // .md URLs (addMdExtension defaults true) that 404 because no markdown
        // is emitted. preserveDirectoryStructure (default) keeps the .md paths
        // aligned with the HTML routes. excludeImports strips MDX import lines
        // so the generated markdown is clean for agent ingestion.
        generateMarkdownFiles: true,
        excludeImports: true,
        removeDuplicateHeadings: true,
        docsDir: 'docs',
        title: 'Bestax-Bulma',
        description:
          'A Bulma React component library. LLM-friendly documentation for @allxsmith/bestax-bulma.',
        rootContent: llmsSecurityBlock,
        fullRootContent: llmsSecurityBlock,
        includeBlog: false,
        includeOrder: ['guides/*', 'skills/*', 'api/*', 'components/*'],
        includeUnmatchedLast: true,
      },
    ],
  ],
  themes: [
    '@docusaurus/theme-live-codeblock',
    // '@docusaurus/theme-mermaid',
    // '@docusaurus/theme-search-algolia',
  ],
  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {
        defaultMode: 'light',
        disableSwitch: false,
        respectPrefersColorScheme: true,
      },
      announcementBar: {
        // Docusaurus remembers a dismissal by id, so a new announcement needs a
        // new id or readers who closed the last one never see it.
        id: 'templates',
        content:
          'New: <a href="/templates">Bulma templates, ported to bestax</a>',
        backgroundColor: '#fafbfc',
        textColor: '#091E42',
        isCloseable: true,
      },
      // Replace with your project's social card
      image: 'img/bestax-social-card.png',
      metadata: [
        {
          name: 'keywords',
          content:
            'bulma, bulma-react, bulma components, bulma ui, react, react components, react bulma, react-bulma-components, react ui, typescript, component library, ui library, ui kit, design system, frontend, web components, css framework, bootstrap alternative, material alternative, storybook',
        },
        { name: 'twitter:card', content: 'summary_large_image' },
        // { name: 'algolia-site-verification', content: '23EA554671D943E3' },
      ],
      algolia: {
        appId: 'O2KH2Y2NMJ',
        apiKey: '18510063a0a75567625bf05512573ad6',
        indexName: 'docs_bestax.io',
        contextualSearch: true, // Recommended for multi-language or multi-version sites
        searchPagePath: 'search', // Enables a dedicated search page at /search
      },

      navbar: {
        title: 'Bestax',
        logo: {
          alt: 'Bestax Logo',
          src: 'img/logo.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'guideSidebar',
            position: 'left',
            label: 'Getting Started',
          },
          // {
          //   type: 'docSidebar',
          //   sidebarId: 'componentSidebar',
          //   position: 'left',
          //   label: 'Components',
          // },
          {
            type: 'docSidebar',
            sidebarId: 'apiSidebar',
            position: 'left',
            label: 'Components',
          },
          // TODO(nav refactor): rework the AI-docs nav — Skills gets its own
          // top-nav dropdown while the LLMs guide is buried inside the
          // "Getting Started" (guideSidebar) side menu. Plan: surface the LLMs
          // guide in a dedicated side menu and keep Skills at the top. Another day.
          {
            type: 'docSidebar',
            sidebarId: 'skillsSidebar',
            position: 'left',
            label: 'Skills',
          },
          { to: '/templates', label: 'Templates', position: 'left' },
          { to: '/themes', label: 'Themes', position: 'left' },
          { to: '/blog', label: 'Blog', position: 'left' },
          {
            href: 'https://github.com/allxsmith/bestax',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Docs',
            items: [
              {
                label: 'Tutorial',
                to: '/docs/intro',
              },
            ],
          },
          {
            title: 'Community',
            items: [
              {
                label: 'Discord',
                href: 'https://discord.gg/zehJrQGtKu',
              },
              {
                label: 'X',
                href: 'https://x.com/allxsmith',
              },
              {
                label: 'dev.to',
                href: 'https://dev.to/allxsmith',
              },
              {
                label: 'Medium',
                href: 'https://medium.com/@allxsmith',
              },
            ],
          },
          {
            title: 'More',
            items: [
              {
                label: 'Blog',
                to: '/blog',
              },
              {
                label: 'GitHub',
                href: 'https://github.com/allxsmith/bestax',
              },
              {
                label: 'NPM',
                href: 'https://www.npmjs.com/package/@allxsmith/bestax-bulma',
              },
              {
                label: 'Security',
                to: '/docs/guides/security',
              },
              {
                label: 'Accessibility',
                to: '/docs/guides/accessibility',
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Bestax. <br/>Source code licensed <a href="https://opensource.org/licenses/mit-license.php">MIT</a>. Website content licensed <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.<br/>Built with <a href="https://docusaurus.io/">Docusaurus</a>.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
      },
    }),
};

export default config;
