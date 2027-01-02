/**
 * The parts of a call between drawn people: its head with the time it has
 * used, the tiles with who is speaking, captions, a shared screen and hands,
 * the row of controls, the lobby before it, the backdrops, and a knock on
 * someone's door with its three answers. None of them holds a call or opens a
 * camera or a microphone: hand them plain data and a way to draw a person,
 * and take what they give back.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './live-call.css';

export { CallHead, type CallHeadProps } from './CallHead';
export { CallStage, type CallStageProps } from './CallStage';
export { ReadOut, type ReadOutProps } from './ReadOut';
export { CallControls, type CallControlsProps } from './CallControls';
export { CallLobby, type CallLobbyProps } from './CallLobby';
export {
  BACKDROPS,
  BackdropPicker,
  type BackdropPickerProps,
} from './BackdropPicker';
export {
  KNOCK_ANSWERS,
  KnockCard,
  KnockSlip,
  type KnockAnswer,
  type KnockCardProps,
  type KnockSlipProps,
} from './Knock';
export type { Call, CallPerson, Doing, Part } from './types';
