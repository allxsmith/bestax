// What the page viewer knows about the template it sits in. The gallery
// writes it into each project, as template.ts beside this file, from the
// template's manifest.
export interface TemplateInfo {
  title: string;
  // Its page in the template gallery on bestax.io, which the viewer's
  // "Built with bestax" links open; the gallery's Blocks page in a project
  // of the viewer's own.
  gallery: string;
  // The template's folder as StackBlitz opens it, which takes `?file=` for
  // one file; null in a project of the viewer's own, which no mirror holds.
  stackblitz: string | null;
  // The color schemes the template shows. The viewer offers a switch only
  // for `both`.
  scheme: 'light' | 'dark' | 'both';
  // Its pages, for a template without a router. One with a router lists
  // its routes instead, and these are the addresses it lists a route whose
  // path takes a parameter at.
  pages: { path: string; title: string }[];
  // Whether its mock API answers the demo paths (/api/demo/*), with the
  // demo accounts and the messages it would have sent. Without one the
  // viewer asks for none of them.
  demo: boolean;
  // Whether the viewer may switch the scheme: the template shows both and
  // keeps its scheme in the color-scheme block's store, which the switch
  // sets. A template with a switch of its own keeps it to itself.
  schemeSwitch: boolean;
}
