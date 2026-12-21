export function ShareDialog({
  chatId,
  onClose,
}: {
  /** The chat to share, or null while the dialog is closed. */
  chatId: string | null;
  onClose: () => void;
}) {
  return chatId ? <button onClick={onClose}>{chatId}</button> : null;
}
