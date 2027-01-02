/**
 * A board of widgets. A page holds its state with `useWidgetBoard` and draws
 * it with `WidgetBoard`. A widget is one file with `defineWidget`, and one line
 * in the list the page hands the hook.
 */
export {
  choice,
  defineWidget,
  number,
  text,
  toggle,
  type Field,
  type Option,
  type Widget,
  type WidgetProps,
  type WidgetSize,
} from './widget';
export type { StartTile, Tile } from './saved';
export {
  useWidgetBoard,
  type WidgetBoardOptions,
  type WidgetBoardState,
} from './useWidgetBoard';
export { WidgetBoard, type WidgetBoardProps } from './WidgetBoard';
export { WidgetCorner } from './WidgetBody';
export {
  ArrangeBar,
  ArrangeButton,
  WidgetPicker,
  WidgetPickerButton,
} from './arrange';
