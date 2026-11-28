---
slug: bestax-mcp-best-new-mcp-servers
title: bestax-mcp Made the Best New MCP Servers List
description: "bestax-mcp is #25 on MCP Toplist's Best New MCP Servers list as of 28 Nov. 2026. Here is how the list ranks, and what we did that probably counts."
authors: [asmith]
tags: [news, mcp]
canonical_url: https://bestax.io/blog/bestax-mcp-best-new-mcp-servers
---

bestax-mcp, the MCP server for bestax-bulma, made MCP Toplist's Best New MCP Servers list, and as of 28 Nov. 2026 it's #25 of the top 50. Here's how the list ranks, and what we did that probably counts.

<!-- truncate -->

## How the List Ranks

[MCP Toplist](https://mcptoplist.com) scores every MCP server it tracks on four things: stars, version count, recent commits, and listing age. The [Best New MCP Servers](https://mcptoplist.com/best-new-mcp-servers) page applies that same score to servers it first listed in the last 90 days. Think of an arcade high score screen that only shows the newest cabinets.

It's automated, and it's a third party, so it's a score and not a review. When I read it on 28 Nov. 2026, Bestax was #25 with a score of 44.3. The list updates twice a day, so that number will move.

## What Probably Got Us There

MCP Toplist doesn't publish its weights, so I can't tell you which of the four moved us. Here's what bestax-mcp has behind each one, as of 28 Nov. 2026:

- **Listed where it counts.** The entry uses our official [MCP Registry](https://registry.modelcontextprotocol.io) name, `io.github.allxsmith/bestax-mcp`, so I'm guessing that's where they found us. We've been published there since 3 Oct. 2026.
- **Version count.** The registry has 125 versions of bestax-mcp since then. Part of that is just how we release: every release of bestax-bulma cuts a matching patch of the server, so its index always documents the library release it ships with.
- **Recent commits.** The repo has had commits on 27 of the last 30 days.
- **Stars.** 15 on the repo. It's a small number, and I'd rather say so.

## What bestax-mcp Does

bestax-bulma is a set of React components for Bulma v1, and bestax-mcp is its [Model Context Protocol](https://modelcontextprotocol.io) server. It gives a coding agent the library's component props, working examples, CSS variables, and helper props, so the agent looks things up instead of guessing. It runs offline, and it warns you when the version in your project doesn't match the one it documents. The [LLMs guide](/docs/guides/llms#mcp-server) has the setup.

The Best New page only keeps servers first listed in the last 90 days, so we'll drop off it, around 1 Jan. 2027 if it counts from our registry listing. I'll take the spot while it lasts.
