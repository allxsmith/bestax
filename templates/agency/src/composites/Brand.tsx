import { Span, Title } from '@allxsmith/bestax-bulma';

/** The studio's wordmark: its name in lower case, and a full stop in primary. */
export function Brand() {
  return (
    <Title as="p" textSize="4" textWeight="bold" mb="0">
      <span aria-hidden="true">
        owlpine
        <Span textColor="primary">.</Span>
      </span>
      <Span visibility="sr-only">Owlpine Studio</Span>
    </Title>
  );
}
