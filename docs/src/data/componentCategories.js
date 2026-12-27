// Component catalog for the homepage's cards: the library's categories, under
// "Bulma Supported Components" (source: docs/docs/guides/intro.md), then the
// packages beside it, one card each, under their own heading.
const categories = [
  {
    heading: 'Elements',
    icon: 'elements',
    blurb:
      'Basic Bulma elements made available as React components for fast, consistent UIs.',
    items: [
      { name: 'Block', link: '/docs/api/elements/block' },
      { name: 'Box', link: '/docs/api/elements/box' },
      { name: 'Button', link: '/docs/api/elements/button' },
      { name: 'Buttons', link: '/docs/api/elements/buttons' },
      { name: 'Content', link: '/docs/api/elements/content' },
      { name: 'CopyButton', link: '/docs/api/elements/copybutton' },
      { name: 'Delete', link: '/docs/api/elements/delete' },
      { name: 'Icon', link: '/docs/api/elements/icon' },
      { name: 'IconText', link: '/docs/api/elements/icontext' },
      { name: 'Image', link: '/docs/api/elements/image' },
      { name: 'Loader', link: '/docs/api/elements/loader' },
      { name: 'Notification', link: '/docs/api/elements/notification' },
      { name: 'Progress', link: '/docs/api/elements/progress' },
      { name: 'Skeleton', link: '/docs/api/elements/skeleton' },
      { name: 'Table', link: '/docs/api/elements/table' },
      { name: 'Tag', link: '/docs/api/elements/tag' },
      { name: 'Tags', link: '/docs/api/elements/tags' },
      { name: 'Title', link: '/docs/api/elements/title' },
      { name: 'SubTitle', link: '/docs/api/elements/subtitle' },
      { name: 'ToggleButton', link: '/docs/api/elements/togglebutton' },
    ],
  },
  {
    heading: 'Components',
    icon: 'components',
    blurb:
      'Reusable UI widgets and navigation components for building interactive applications.',
    items: [
      { name: 'Breadcrumb', link: '/docs/api/components/breadcrumb' },
      { name: 'Card', link: '/docs/api/components/card' },
      { name: 'ColorModeSwitch', link: '/docs/api/components/colormodeswitch' },
      { name: 'ColorModeToggle', link: '/docs/api/components/colormodetoggle' },
      { name: 'Dropdown', link: '/docs/api/components/dropdown' },
      { name: 'Menu', link: '/docs/api/components/menu' },
      { name: 'Message', link: '/docs/api/components/message' },
      { name: 'Modal', link: '/docs/api/components/modal' },
      { name: 'Navbar', link: '/docs/api/components/navbar' },
      { name: 'Pagination', link: '/docs/api/components/pagination' },
      { name: 'Panel', link: '/docs/api/components/panel' },
      {
        name: 'SegmentedControl',
        link: '/docs/api/components/segmentedcontrol',
      },
      { name: 'Tabs/Tab', link: '/docs/api/components/tabs' },
    ],
  },
  {
    heading: 'Form',
    icon: 'form',
    blurb:
      'Accessible, fully styled form controls and layout, supporting all Bulma modifiers.',
    items: [
      { name: 'Field', link: '/docs/api/form/field' },
      { name: 'Control', link: '/docs/api/form/control' },
      { name: 'Input', link: '/docs/api/form/input' },
      { name: 'TextArea', link: '/docs/api/form/textarea' },
      { name: 'Select', link: '/docs/api/form/select' },
      { name: 'File', link: '/docs/api/form/file' },
      { name: 'Radio & Radios', link: '/docs/api/form/radio' },
      { name: 'Checkbox & Checkboxes', link: '/docs/api/form/checkbox' },
    ],
  },
  {
    heading: 'Layout',
    icon: 'layout',
    blurb: 'High-level layout primitives for structuring your app and pages.',
    items: [
      { name: 'Container', link: '/docs/api/layout/container' },
      { name: 'Section', link: '/docs/api/layout/section' },
      { name: 'Hero', link: '/docs/api/layout/hero' },
      { name: 'Level', link: '/docs/api/layout/level' },
      { name: 'Media', link: '/docs/api/layout/media' },
      { name: 'Footer', link: '/docs/api/layout/footer' },
    ],
  },
  {
    heading: 'Columns',
    icon: 'columns',
    blurb:
      'Responsive and flexible row-column layouts using Bulma’s columns system.',
    items: [
      { name: 'Columns', link: '/docs/api/columns' },
      { name: 'Column', link: '/docs/api/columns/column' },
    ],
  },
  {
    heading: 'Grid',
    icon: 'grid',
    blurb:
      'CSS Grid support, using Bulma’s new grid utilities for advanced layouts.',
    items: [
      { name: 'Grid', link: '/docs/api/grid' },
      { name: 'Cell', link: '/docs/api/grid/cell' },
    ],
  },
  {
    heading: 'Helpers',
    icon: 'helpers',
    blurb:
      'Little helpers for translating properties to Bulma classes, recommended for custom Bulma-powered components.',
    items: [
      { name: 'classNames', link: '/docs/api/helpers/classnames' },
      { name: 'ConfigProvider', link: '/docs/api/helpers/config' },
      { name: 'Theme', link: '/docs/api/helpers/theme' },
      { name: 'useBulmaClasses', link: '/docs/api/helpers/usebulmaclasses' },
    ],
  },
  // The packages beside the library, one card each, listing its API pages.
  // A card with a `package` shows that package's name, since it installs on
  // its own, and sits under the packages' heading, after the library's.
  {
    heading: 'Charts',
    icon: 'charts',
    package: '@allxsmith/bestax-charts',
    blurb:
      'Recharts’ charts drawn with Bulma’s colors, following dark mode, each with a data table a screen reader can read.',
    items: [
      { name: 'AreaChart', link: '/docs/api/charts/areachart' },
      { name: 'BarChart', link: '/docs/api/charts/barchart' },
      { name: 'CandlestickChart', link: '/docs/api/charts/candlestickchart' },
      { name: 'ChoroplethChart', link: '/docs/api/charts/choroplethchart' },
      { name: 'ComposedChart', link: '/docs/api/charts/composedchart' },
      { name: 'FunnelChart', link: '/docs/api/charts/funnelchart' },
      { name: 'Heatmap', link: '/docs/api/charts/heatmap' },
      { name: 'LineChart', link: '/docs/api/charts/linechart' },
      { name: 'PieChart', link: '/docs/api/charts/piechart' },
      { name: 'RadarChart', link: '/docs/api/charts/radarchart' },
      { name: 'RadialBarChart', link: '/docs/api/charts/radialbarchart' },
      { name: 'Sankey', link: '/docs/api/charts/sankey' },
      { name: 'ScatterChart', link: '/docs/api/charts/scatterchart' },
      { name: 'SunburstChart', link: '/docs/api/charts/sunburstchart' },
      { name: 'Treemap', link: '/docs/api/charts/treemap' },
    ],
  },
  {
    heading: 'AI kit',
    icon: 'ai',
    package: '@allxsmith/bestax-ai',
    blurb:
      'The interface of an AI app: a reply rendered as it streams, and the chat and conversations behind it, through your own server route.',
    items: [
      { name: 'ChatEntry', link: '/docs/api/ai/chatentry' },
      { name: 'ChatThread', link: '/docs/api/ai/chatthread' },
      { name: 'Composer', link: '/docs/api/ai/composer' },
      { name: 'FileCard', link: '/docs/api/ai/filecard' },
      { name: 'Markdown', link: '/docs/api/ai/markdown' },
      { name: 'ThinkingMark', link: '/docs/api/ai/thinkingmark' },
      { name: 'useChat', link: '/docs/api/ai/usechat' },
      { name: 'useConvos', link: '/docs/api/ai/useconvos' },
    ],
  },
  {
    heading: 'Forms',
    icon: 'forms',
    package: '@allxsmith/bestax-forms',
    blurb:
      'React Hook Form bound to the form controls, validated with zod or any Standard Schema validator, with each error shown on its field.',
    items: [
      { name: 'Form', link: '/docs/api/forms/form' },
      { name: 'FormField', link: '/docs/api/forms/formfield' },
      { name: 'FormSubmit', link: '/docs/api/forms/formsubmit' },
      { name: 'useForm', link: '/docs/api/forms/useform' },
      { name: 'useFormField', link: '/docs/api/forms/useformfield' },
      { name: 'FormInput', link: '/docs/api/forms/forminput' },
      { name: 'FormTextArea', link: '/docs/api/forms/formtextarea' },
      { name: 'FormPasswordInput', link: '/docs/api/forms/formpasswordinput' },
      { name: 'FormPinInput', link: '/docs/api/forms/formpininput' },
      { name: 'FormAutocomplete', link: '/docs/api/forms/formautocomplete' },
      { name: 'FormCheckbox', link: '/docs/api/forms/formcheckbox' },
      { name: 'FormCheckboxes', link: '/docs/api/forms/formcheckboxes' },
      { name: 'FormCheckboxCard', link: '/docs/api/forms/formcheckboxcard' },
      { name: 'FormSwitch', link: '/docs/api/forms/formswitch' },
      { name: 'FormRadios', link: '/docs/api/forms/formradios' },
      { name: 'FormSelect', link: '/docs/api/forms/formselect' },
      { name: 'FormCombobox', link: '/docs/api/forms/formcombobox' },
      { name: 'FormTreeSelect', link: '/docs/api/forms/formtreeselect' },
      { name: 'FormCascader', link: '/docs/api/forms/formcascader' },
      { name: 'FormNumberinput', link: '/docs/api/forms/formnumberinput' },
      { name: 'FormSlider', link: '/docs/api/forms/formslider' },
      { name: 'FormRate', link: '/docs/api/forms/formrate' },
      { name: 'FormDateInput', link: '/docs/api/forms/formdateinput' },
      {
        name: 'FormDateRangeInput',
        link: '/docs/api/forms/formdaterangeinput',
      },
      {
        name: 'FormMultiDateInput',
        link: '/docs/api/forms/formmultidateinput',
      },
      { name: 'FormTimeInput', link: '/docs/api/forms/formtimeinput' },
      {
        name: 'FormTimeRangeInput',
        link: '/docs/api/forms/formtimerangeinput',
      },
      { name: 'FormDateTimeInput', link: '/docs/api/forms/formdatetimeinput' },
      { name: 'FormTimeGrid', link: '/docs/api/forms/formtimegrid' },
      { name: 'FormColorInput', link: '/docs/api/forms/formcolorinput' },
      { name: 'FormColorPicker', link: '/docs/api/forms/formcolorpicker' },
      { name: 'FormTaginput', link: '/docs/api/forms/formtaginput' },
      { name: 'FormFile', link: '/docs/api/forms/formfile' },
      { name: 'FormDropzone', link: '/docs/api/forms/formdropzone' },
    ],
  },
];

// Semantic HTML elements Bulma never styled, wrapped as React components with
// the same Bulma helper props. Rendered as monospace <tag> chips on the
// homepage (see components/GapElements) — `tag` is the HTML element each one
// renders, verified against bulma-ui/src/elements/*.tsx.
export const gapElements = [
  { name: 'Paragraph', tag: '<p>', link: '/docs/api/elements/paragraph' },
  { name: 'Span', tag: '<span>', link: '/docs/api/elements/span' },
  { name: 'Strong', tag: '<strong>', link: '/docs/api/elements/strong' },
  { name: 'Emphasis', tag: '<em>', link: '/docs/api/elements/emphasis' },
  { name: 'Code', tag: '<code>', link: '/docs/api/elements/code' },
  { name: 'Pre', tag: '<pre>', link: '/docs/api/elements/pre' },
  {
    name: 'UnorderedList',
    tag: '<ul>',
    link: '/docs/api/elements/unorderedlist',
  },
  { name: 'OrderedList', tag: '<ol>', link: '/docs/api/elements/orderedlist' },
  { name: 'ListItem', tag: '<li>', link: '/docs/api/elements/listitem' },
  { name: 'Link', tag: '<a>', link: '/docs/api/elements/link' },
  { name: 'Divider', tag: '<hr>', link: '/docs/api/elements/divider' },
  { name: 'Figure', tag: '<figure>', link: '/docs/api/elements/figure' },
];

export default categories;
