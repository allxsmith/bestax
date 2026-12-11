---
slug: state-of-react-2026-12
title: 'The State of React: December 2026'
description: 'A December 2026 snapshot comparing bestax against Ant Design, Mantine, MUI, Chakra UI, shadcn/ui, React-Bootstrap, and react-bulma-components: Mantine ships seven components and a v10 alpha, bestax adds charts and an AI kit, and what everyone else shipped since November 10.'
authors: [asmith]
tags:
  [
    state-of-react,
    comparison,
    react,
    bulma,
    ant-design,
    mantine,
    mui,
    chakra,
    shadcn,
  ]
canonical_url: https://bestax.io/blog/state-of-react-2026-12
publish_to_devto: false
hide_table_of_contents: true
image: /img/state-of-react/2026-12.png
cover_image: /img/state-of-react/2026-12.png
---

import ComparisonChanges from '@site/src/components/ComponentComparison/Changes';
import november2026 from '@site/src/data/state-of-react/2026-11.json';
import december2026 from '@site/src/data/state-of-react/2026-12.json';

<img
  className="sor-cover"
  src="/img/state-of-react/2026-12.svg"
  alt="The State of React, December 2026, drawn as a synthwave radio-show cover: a glowing cyan React atom orbits a striped setting sun, equalizer bars rise along a pink horizon over a neon grid floor, THE STATE OF sits in gold above REACT in cyan and white, LIVE SET reads in the top left corner, EP. 005 in the top right, and a caption along the bottom reads December 2026, React component libraries, compared"
/>

Mantine shipped seven components and its first v10 alpha, and bestax grew two packages of its own, one for charts and one for AI chat. Nobody else in the table added a component this month.

:::info Snapshot: December 2026
This edition reflects each library **as of December 8, 2026** and covers everything since the [November edition](/blog/state-of-react-2026-11). The full matrix lives on its own [comparison page](/docs/guides/getting-started/compare), and the [latest edition of _The State of React_](/blog/tags/state-of-react) always has the freshest data.
:::

<!-- truncate -->

If you haven't read one of these before, _The State of React_ is a dated, side-by-side look at the mainstream React component libraries, capability by capability, with every cell linking to that library's own docs. I maintain [bestax](/docs/intro), a React component library for Bulma v1, so I've got a horse in this race. That's why every cell links out: you shouldn't have to take my word for any of it. It isn't affiliated with Devographics' annual State of React survey, which shares the name.

In the ring: **[bestax](/docs/intro)** (Bulma v1), **[react-bulma-components](https://react-bulma.dev/)** (the other Bulma wrapper), **[Ant Design](https://ant.design/)**, **[Mantine](https://mantine.dev/)**, **[MUI](https://mui.com/)**, **[Chakra UI](https://chakra-ui.com/)**, **[shadcn/ui](https://ui.shadcn.com/)**, and **[React-Bootstrap](https://react-bootstrap.netlify.app/)**.

## What Shipped since November

### Mantine

Of the other seven libraries, Mantine shipped the most again, and on the same day it put out the first look at its next major.

- **[9.9.0](https://github.com/mantinedev/mantine/releases/tag/9.9.0)** (December 4) added seven components:
  - **[QRCode](https://mantine.dev/core/qr-code/)** draws a QR code as SVG. The encoder is bundled, so it needs no other package and renders on the server.
  - **[CompareSlider](https://mantine.dev/core/compare-slider/)** stacks two layers, like a before and after photo, and reveals the bottom one as you drag a divider.
  - **[ColorWheel](https://mantine.dev/core/color-wheel/)** picks a hue on a ring.
  - **[DownloadTrigger](https://mantine.dev/core/download-trigger/)** hands its children a `download` function that saves a string, a `Blob`, or a `File` without a trip to the server.
  - **[Persona](https://mantine.dev/core/persona/)** is an avatar with a presence badge and up to four lines of text, the kind of thing you'd put in a people picker or a comment header.
  - **[Stat](https://mantine.dev/core/stat/)** shows one figure with its label, a trend, and an optional countdown.
  - **[Tilt](https://mantine.dev/core/tilt/)** turns its content in 3D toward the pointer, or toward the way a phone is tilted, and holds still for people who've asked for reduced motion.
- The same release added a `use-countdown` hook, a `largeStep` prop so NumberInput and Slider can jump with Shift or Page Up, and a `scrollFade` prop that fades ScrollArea's edges while there's more to scroll.
- [9.8.1](https://github.com/mantinedev/mantine/releases/tag/9.8.1) (November 15), [9.8.2](https://github.com/mantinedev/mantine/releases/tag/9.8.2) (November 20), and [9.8.3](https://github.com/mantinedev/mantine/releases/tag/9.8.3) (November 28) are fixes.
- **v10** is in alpha. `10.0.0-alpha.0` is on npm's `next` tag, and its docs are up at [alpha.mantine.dev](https://alpha.mantine.dev/), where [the changelog](https://alpha.mantine.dev/changelog/10-0-0/) gives February 9, 2027 as the release date. It's a big one:
  - A new **`@mantine/data-grid`** package, built on TanStack Table, with inline editing, virtualized rows, and server-side data. A data grid is one of the few rows Mantine's column leaves empty today.
  - The default colors move to `oklch()`, filled components pick black or white text for contrast on their own, and disabled components keep their color instead of going gray.
  - `useForm` is uncontrolled by default.
  - Drawers swipe to dismiss and snap to set heights, and there are new ImageCropper, Timer, Editable, and FileSize components.
  - Skills and an MCP server for coding agents, with plugins that install both.
  - It needs React 19.2.

The table counts what's released, so v10's data grid doesn't get a mark yet. It'll land in the edition after 10.0 ships.

### MUI

No new components this stretch either.

- **Material UI** [v9.6](https://github.com/mui/material-ui/releases/tag/v9.6.0) (November 23) adds an experimental [density enhancer](https://mui.com/material-ui/experimental-api/enhance-density/) that sizes components consistently and lets you tighten or loosen all of them at once, plus more control over [the focus ring](https://mui.com/material-ui/customization/focus-visible/). The rest is fixes, a lot of them to Autocomplete and Slider. v10 is still at `10.0.0-alpha.0` on the `next` tag, with no date I can find.
- **MUI X** shipped [v9.18](https://github.com/mui/mui-x/releases/tag/v9.18.0) (November 13), a [v9.18.1](https://github.com/mui/mui-x/releases/tag/v9.18.1) fix (November 16), and [v9.19](https://github.com/mui/mui-x/releases/tag/v9.19.0) (December 3). Data Grid Pro can move a single row or column from the keyboard. Data Grid Premium lets you build a formula by clicking cells, previews the computed column, and adds rows when you paste past the last one. Charts Premium can label range bars.
- The Scheduler, still in beta, reads the weekend from the locale, and its Event Calendar makes recurring events opt-in, which MUI says saves about 10 kB gzipped when you don't use them. Chat is still in alpha.

### Ant Design

No new components, and three fix releases: [6.7.1](https://github.com/ant-design/ant-design/releases/tag/6.7.1) (November 16), [6.7.2](https://github.com/ant-design/ant-design/releases/tag/6.7.2) (November 23), and [6.7.3](https://github.com/ant-design/ant-design/releases/tag/6.7.3) (December 7). A good share of them are keyboard and motion fixes:

- Table, Anchor, and BackTop respect reduced motion when they scroll.
- A clickable step in Steps no longer swallows Enter and Space from a control inside it.
- A Form.Item label points at its control even when the control sets its own `id`.

[Ant Design X](https://x.ant.design/), the AI companion, is still on 2.10.0 from October 29.

### Chakra UI

A quiet month: no release since [3.38.0](https://github.com/chakra-ui/chakra-ui/releases/tag/%40chakra-ui%2Freact%403.38.0) on November 3, the one with Command that I covered last time. A few fixes are waiting on the main branch, like branch rendering in TreeView and multi-line tokens in CodeBlock's highlight.js adapter, but none are published. The [v4 plan](https://github.com/chakra-ui/chakra-ui/discussions/10959) hasn't changed since October 31, and there's still no date or beta. [Ark UI](https://github.com/chakra-ui/ark/releases), which v4 waits on, shipped 5.40.1 (November 23) with fixes.

### shadcn/ui

No new components and no [changelog entry](https://ui.shadcn.com/docs/changelog) since October's AI Elements, but the CLI picked up something new.

- **[4.24.0](https://github.com/shadcn-ui/ui/releases/tag/shadcn%404.24.0)** (December 3) adds a fourth base. Until now, every component could be built on Base UI, Radix, or React Aria. Now it can be built on [UI SDK](https://ui-sdk.dev) too, a beta from Vercel Labs that breaks components into behaviors, like a popup, a selection, and type-to-find, that an agent can put back together. Every component ships in all eight styles on it, and it's tagged beta.
- The same day, Rhea became the default style when you create a project.
- [4.23.1](https://github.com/shadcn-ui/ui/releases/tag/shadcn%404.23.1) (November 25) and [4.24.1](https://github.com/shadcn-ui/ui/releases/tag/shadcn%404.24.1) (December 4) are fixes, the first for a security advisory in a dependency.

### React-Bootstrap

v3 is moving every month now. **[v3.0.0-beta.7](https://github.com/react-bootstrap/react-bootstrap/releases/tag/v3.0.0-beta.7)** (November 19) came a month after beta.6, and it has three breaking changes:

- Badge and Card drop their `text` prop.
- ProgressBar renders Bootstrap's own wrapper around stacked bars, the change I mentioned last month.

It also fixes a memory leak and a race on close in Modal, exports `InputGroupText`, and brings back the CDN build. The stable release is still 2.10.10 from May 2025.

### react-bulma-components

No change. The last release is still 4.1.0 from February 2022, built for Bulma 0.9, and the [last commit](https://github.com/couds/react-bulma-components/commits) is still from January 2024.

### bestax

This is the one I work on. November's edition ended with charts and a rich text editor still missing. Charts shipped, as a package of their own, and so did a second package I hadn't promised: an AI kit.

- **[bestax-charts](/docs/guides/library/charts)**, `@allxsmith/bestax-charts`, reached 1.0 on December 1 and is on 1.8 now. It draws the charts of Recharts 3 in Bulma's colors: bar, line, area, composed, scatter, radar, pie, funnel, radial bar, treemap, sunburst, Sankey, a heatmap, and candlesticks with an optional volume pane. Each one takes plain rows, follows the theme and dark mode, writes numbers in your locale, and carries a data table a screen reader can read. There's a [gallery](/docs/guides/library/charts/gallery) of worked examples too, from a household budget to an engineering team's DORA metrics.
- **The [AI kit](/docs/guides/library/ai)**, `@allxsmith/bestax-ai`, reached 1.0 on December 2 and is on 1.6 now. [Markdown](/docs/api/ai/markdown) renders a model's reply as it streams in, as React elements and never as HTML. [ChatEntry](/docs/api/ai/chatentry) draws each message, [ChatThread](/docs/api/ai/chatthread) lays them out as a log that follows a reply down as it streams, [Composer](/docs/api/ai/composer) is the box you write and send in, [FileCard](/docs/api/ai/filecard) shows a file in the chat, and [useChat](/docs/api/ai/usechat) and [useConvos](/docs/api/ai/useconvos) hold the conversation and the list of them. It's early. Reasoning and tool calls are next, and [the plan](https://github.com/allxsmith/bestax/issues/2459) is public.
- `@allxsmith/bestax-bulma` went from 5.67 to 5.87:
  - **[Calendar](/docs/api/form/datetime/calendar)**, months on the page that pick a day or a range.
  - **[Cascader](/docs/api/form/cascader)**, a select that works its way down through nested options.
  - **[FloatButton](/docs/api/components/floatbutton)**, with a speed dial and a back-to-top button.
  - **[Tour](/docs/api/components/tour)**, a guided product tour, with a beacon mode for tips people open in any order.
  - **[CodeBlock](/docs/api/components/codeblock)**, which highlights code with a tokenizer you pass it, marks diff lines, and folds long code behind a Show more button.
  - Smaller things: TextArea grows with what you type, Carousel can fade, DateRangeInput shows months side by side, and the components with words of their own, like Carousel's arrows and Rate's stars, take translations.
- A lot of this stretch was fixes, 313 commits of them in the library since the last edition, and a big share were accessibility. bestax has an [accessibility statement](/docs/guides/accessibility) now, with a [conformance report](/docs/guides/accessibility/conformance-report) that goes through WCAG 2.2, Section 508, and EN 301 549 criterion by criterion. It's candid about where it falls short. Bulma's stock colors, for one, miss WCAG's contrast minimum as text on white.
- The tools kept up. The MCP server and the skills' component catalog know the charts and the AI kit, there's a [security assurance case](/docs/guides/security-assurance) for anyone vetting the packages, and the `create-bestax` starters caught up to the latest create-vite and Vite.

Of last month's gaps, charts and the product tour are closed. A rich text editor, an event calendar, and a transfer list are still open, and so are most of Mantine's newer inputs, plus this month's QR code and compare slider. The [order I'm working through them in](https://github.com/allxsmith/bestax/issues/778) is public.

## What Changed in the Table

The table below shows only the rows that moved since November. Highlighted cells changed because something shipped: ten in bestax's column, and Mantine's Stat on a row that was already there. There are no corrected cells this time.

Eight rows are **new**:

- Six are from Mantine's 9.9.0: a download trigger, a color wheel, a persona, a compare slider, a QR code, and a tilt effect. Some marks on those rows were already there. Chakra's DownloadTrigger and QrCode and Ant Design's QRCode predate the release.
- Two shipped this month in bestax's AI kit: a streaming markdown renderer and a file card for chat. Ant Design X's XMarkdown and FileCard, shadcn/ui's Attachment, and the message content in MUI X's Chat, which renders markdown and files, were there before them.

A new row has nothing to compare with, so its cells aren't highlighted, just marked **new**. Hover any cell for the component name, or click it to open that component's docs.

<ComparisonChanges from={november2026} to={december2026} />

## What the Matrix Says

:::tip bestax is a superset of react-bulma-components
Within the Bulma world there isn't much of a contest. react-bulma-components covers Bulma core only and hasn't shipped since February 2022. bestax covers everything it does except Bulma's old `Tile` and an unstyled `Element` primitive, and adds 92 more rows of the full matrix: date, range, and time inputs, autocomplete, a data table, a tree view, a command palette, charts, a chat UI, a product tour, Carousel, Steps, Toast, Tooltip, Popover, Timeline, and AppFrame, among others.
:::

A few honest takeaways across the wider field:

- **Mantine** still has the widest first-party catalog, 170 of 188 rows, and it's still the one moving fastest. Six of this edition's eight new rows exist because of one Mantine release, and v10 brings a data grid, one of its few empty rows.
- **bestax** covers 152 rows now, 131 with a dedicated component. That's second by count, but I pick the rows, so take the count lightly. It now has companion packages the way Mantine and MUI do, for charts and for AI chat. What it adds that most libraries leave to composition are the Bulma layout pieces: Hero, Level, Media, Section, and Panel.
- **Ant Design** sits at 143 rows, with fewer components and more modes on each. No new components this month, just fixes, and it's still built for a back office full of tables, forms, and trees.
- **Chakra UI** is at 142 and had a quiet month. It's still the closest peer to bestax's prop-driven styling model, and v4 is still waiting on Ark UI.
- **MUI** is at 131, and its X packages still carry the heavy surfaces: Data Grid, Charts, Tree View, Date Pickers, the Scheduler beta, and the Chat alpha. Material UI itself got a density control and fixes, with v10 still an alpha.
- **React-Bootstrap** is still the smallest set, a faithful Bootstrap wrapper, but its v3 betas are on a monthly clip now.

:::note shadcn/ui plays by different rules
shadcn/ui looks broad because it's a **copy-paste registry**, not an npm dependency. Its behavior comes from Base UI, Radix, React Aria, or now the UI SDK beta, plus cmdk, TanStack Table, and react-day-picker. You own the code it drops into your project. That's powerful, and it's a different maintenance model from everything else here.
:::

## Corrections Welcome

I compile this by hand from each library's source and docs, and the eight new rows are the likeliest place for me to have missed a component somewhere. A fix lands on the [comparison page](/docs/guides/getting-started/compare) first, and the next edition marks it as a correction.

:::caution Spot something off?
Please [open an issue](https://github.com/allxsmith/bestax/issues). Corrections make the next edition better.
:::

## One Last Track

The series is named after [_A State of Trance_](https://www.astateoftrance.com/), Armin van Buuren's weekly radio show, so each edition ends with what Armin and Gryffin, my two favorite DJs, have been up to.

- **Armin van Buuren** is bringing back Armin Only, his five-hour solo show, for the first time since 2017. [He announced it](https://edmhousenetwork.com/armin-van-buuren-announces-armin-only-world-tour-awake-album/) on November 24: _Armin Only: AWAKE_ premieres on February 26, 2027 at Rotterdam Ahoy, where the first Armin Only played in 2005, and it opens a world tour. _AWAKE_ is also a new 36-track album, out the same day. Before that, he headlined A State of Trance's 25th-anniversary show at Drumsheds in London on November 14, and the next morning [set the date](https://weraveyou.com/2026/11/armin-van-buuren-a-state-of-trance-year-mix-2026-december-11/) for this year's _A State of Trance Year Mix_: December 11, with an intro from Pete Tong. And for his 50th birthday, he's [playing _Piano_ live](https://www.edmtunes.com/2026/11/18/armin-van-buuren-announces-intimate-piano-concerts-in-amsterdam-for-his-50th-birthday/) at SugarFactory in Amsterdam on December 11 and 12, with the Hydra Quartet.
- **Gryffin** closed his _Ten Years of Music_ run at Red Rocks on November 13, in the round, with Daya coming out for "Feel Good" at the end ([review](https://www.edmtunes.com/2026/11/17/review-gryffin-celebrates-ten-years-of-music-with-career-spanning-spectacle-at-red-rocks/)). _ELEMENTS I_ was due this fall, and I still can't find a date for it.

The cover stays on **LIVE SET**, one month again.

See you in the next one.
