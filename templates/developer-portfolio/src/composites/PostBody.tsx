import {
  Block,
  Box,
  CodeBlock,
  Content,
  Flex,
  Icon,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import type { Piece } from '../content';

/** Code in a dark window on a light page too, as the previews are. */
export const CodeWindow = ({
  title,
  language,
  code,
}: {
  title: string;
  language: string;
  code: string;
}) => (
  <Block data-theme="dark" mb="5">
    <CodeBlock
      title={title}
      language={language}
      showLanguage={false}
      code={code}
    />
  </Block>
);

/** A note set apart from the words around it. */
export function Tip({ title, text }: { title: string; text: string }) {
  return (
    <Box
      shadow="shadowless"
      bgColor="primary"
      backgroundColorShade="soft"
      mb="5"
    >
      <Flex gap="3">
        <Icon name="lightbulb" textColor="primary" colorShade="on-scheme" />
        <div>
          <Strong>{title}</Strong>
          <Paragraph>{text}</Paragraph>
        </div>
      </Flex>
    </Box>
  );
}

/** A post's pieces in order: headings, paragraphs, lists, code and tips. */
export function PostBody({ lead, body }: { lead: string; body: Piece[] }) {
  return (
    <>
      <Paragraph textSize="4" textSizeMobile="5" mb="5">
        {lead}
      </Paragraph>
      {body.map((piece, index) => {
        if ('code' in piece) return <CodeWindow key={index} {...piece} />;
        if ('tip' in piece)
          return <Tip key={index} title={piece.title} text={piece.tip} />;
        return (
          <Content key={index} size="medium">
            {'h' in piece && <h2 id={piece.id}>{piece.h}</h2>}
            {'p' in piece && <p>{piece.p}</p>}
            {'list' in piece && (
              <ol>
                {piece.list.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            )}
          </Content>
        );
      })}
    </>
  );
}
