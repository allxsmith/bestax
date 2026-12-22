import type { FormEvent, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Flex,
  Icon,
  IconButton,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../../blocks/auth-kit';
import { useChats } from '../../chat/store.tsx';
import { useSettings } from '../../settings.tsx';
import { PROMPTS } from '../../site/content.ts';
import { useVisitState } from '../../visit.tsx';
import { ModelPicker } from '../ModelPicker.tsx';

/** Where the question waits until the app's new chat page takes it. */
export const DRAFT_KEY = 'skimstone-draft';
/** And the model picked for it. */
export const DRAFT_MODEL_KEY = 'skimstone-draft-model';

/**
 * The home page's message box. It takes a question and a model and hands the
 * visitor to the app, which is where the answer happens.
 */
export function PromptBox() {
  // Kept for the visit, so a look at another page doesn't lose it.
  const [draft, setDraft] = useVisitState('home:draft', '');
  // The model picked here, or the one the app is on while none is.
  const { modelId } = useChats();
  const [picked, setPicked] = useVisitState<string | null>('home:model', null);
  const { settings } = useSettings();
  const navigate = useNavigate();
  const session = useSession();
  // Kept for the visit, since a signed-out visitor goes by the sign-in
  // page first and a link's state doesn't make that trip.
  const open = (text: string) => {
    if (text.trim()) sessionStorage.setItem(DRAFT_KEY, text);
    if (picked) sessionStorage.setItem(DRAFT_MODEL_KEY, picked);
    else sessionStorage.removeItem(DRAFT_MODEL_KEY);
    // Handed over, so the box goes back to the app's own model. A signed-out
    // visitor hasn't sent anything yet, and Back from the sign-in page still
    // has the question and the model.
    if (session) setPicked(null);
    navigate('/app');
  };
  const submit = (event: FormEvent | KeyboardEvent) => {
    event.preventDefault();
    if (session) setDraft('');
    open(draft);
  };
  // The same keys as the app's own message box, as Settings has them.
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const sends =
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.altKey &&
      // Enter that ends a word typed with an input method isn't a send.
      // Safari reports it late, by its key code.
      !event.nativeEvent.isComposing &&
      event.keyCode !== 229 &&
      (settings.sendWithEnter || event.ctrlKey || event.metaKey);
    if (sends && draft.trim()) submit(event);
  };
  return (
    <>
      <form onSubmit={submit}>
        <Box className="is-outlined prompt-box" p="3" mb="4" textAlign="left">
          <TextArea
            aria-label="Your question"
            placeholder="Ask anything"
            rows={2}
            hasFixedSize
            value={draft}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            style={{ border: 0, boxShadow: 'none', background: 'transparent' }}
          />
          <Flex alignItems="center" justifyContent="space-between" mt="2">
            <ModelPicker
              modelId={picked ?? modelId}
              onPick={setPicked}
              showsCaps={false}
            />
            <IconButton
              type="submit"
              icon="arrow-up"
              aria-label="Ask Skimstone"
              color="primary"
              isRounded
            />
          </Flex>
        </Box>
      </form>
      <Buttons isCentered mb="4">
        {PROMPTS.map(prompt => (
          <Button
            key={prompt.label}
            size="small"
            isRounded
            onClick={() => open(prompt.label)}
          >
            <Icon
              name={prompt.icon}
              textColor="primary"
              colorShade="on-scheme"
            />
            <span>{prompt.label}</span>
          </Button>
        ))}
      </Buttons>
    </>
  );
}
