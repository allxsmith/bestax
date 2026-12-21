import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Flex,
  Icon,
  IconButton,
  Span,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { PROMPTS } from '../../site/content.ts';

/**
 * The home page's message box. It takes a question and hands the visitor to
 * the app, which is where the answer happens.
 */
export function PromptBox() {
  const [draft, setDraft] = useState('');
  const navigate = useNavigate();
  const open = (text: string) => navigate('/app', { state: { draft: text } });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    open(draft);
  };
  return (
    <>
      <form onSubmit={submit}>
        <Box className="is-outlined" p="3" mb="4" textAlign="left">
          <TextArea
            aria-label="Your question"
            placeholder="Ask anything, or drop in a file"
            rows={2}
            hasFixedSize
            value={draft}
            onChange={event => setDraft(event.target.value)}
            style={{ border: 0, boxShadow: 'none', background: 'transparent' }}
          />
          <Flex alignItems="center" justifyContent="space-between" mt="2">
            <Span textSize="7" textColor="grey">
              <Icon name="water" size="small" /> Current
            </Span>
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
