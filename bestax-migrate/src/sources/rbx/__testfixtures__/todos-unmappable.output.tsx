import React from "react";
import { Button, Buttons, Footer, Tag, Tags } from "@allxsmith/bestax-bulma";
// TODO(bestax-migrate): Generic, Highlight, List, Numeric, Tile are still imported for what the other TODOs in this file flag; resolve those, then remove this import
import { Tile, List, Generic, Numeric, Highlight } from "rbx";

// TODO(bestax-migrate): `Tile` — Bulma v1 replaced tiles with the Grid/Cell components — see https://bestax.io/docs/api/grid and the migration guide https://bestax.io/docs/guides/getting-started/migration/bulma-0-9-to-1
// TODO(bestax-migrate): `List` — rbx's `List` is the bulma-list extension, which Bulma v1 does not ship; use `<UnorderedList>` or `<Menu>` (https://bestax.io/docs/api/elements/unorderedlist)
// TODO(bestax-migrate): `List.Item` — rbx's `List.Item` is the bulma-list extension, which Bulma v1 does not ship; use `<UnorderedList.Item>` or `<Menu.Item>` (https://bestax.io/docs/api/elements/unorderedlist)
// TODO(bestax-migrate): `Generic` — `Generic` is rbx's untyped base element; render the underlying HTML tag directly, or use a bestax component (https://bestax.io/docs/api)
// TODO(bestax-migrate): `Numeric` — `Numeric` (locale number formatting) has no bestax equivalent; use Intl.NumberFormat directly
// TODO(bestax-migrate): `Highlight` — `Highlight` (syntax-highlighted <pre>) has no drop-in bestax equivalent; use `<CodeBlock code={…} language="…" />`, which colors code through a highlighter you pass it (https://bestax.io/docs/api/components/codeblock)
// TODO(bestax-migrate): `size="small"` on `<Tags>` is not a value bestax-bulma takes ('medium', 'large'); use one of those or drop it
// TODO(bestax-migrate): `size` on `<Buttons>` has a dynamic value, and bestax-bulma takes only 'small', 'medium', 'large'; make sure it can only be one of those
export const Unmappable = ({ size }: { size: "small" | "medium" }) => (
  <Footer>
    <Tile kind="ancestor">
      <Tile kind="parent" vertical>
        tile
      </Tile>
    </Tile>
    <List>
      <List.Item active>item</List.Item>
    </List>
    <Generic as="section">generic</Generic>
    <Numeric>{1000}</Numeric>
    <Highlight>{"const a = 1;"}</Highlight>
    <Tags size="small">
      <Tag>not a Tags size</Tag>
    </Tags>
    <Buttons size={size}>
      <Button>a size the codemod cannot read</Button>
    </Buttons>
  </Footer>
);
