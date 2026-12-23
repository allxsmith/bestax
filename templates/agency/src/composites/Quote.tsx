import { Icon, Title } from '@allxsmith/bestax-bulma';
import { Person } from './Person';

/** A client's words under a quote mark, set as a title, with who said them. */
export function Quote({
  children,
  name,
  line,
  centered,
}: {
  children: string;
  name: string;
  line: string;
  centered?: boolean;
}) {
  return (
    <figure>
      <Icon
        name="quote-left"
        size="large"
        textSize="2"
        textColor="primary"
        colorShade="on-scheme"
      />
      <blockquote>
        <Title
          as="p"
          textSize="3"
          textSizeMobile="4"
          textWeight="semibold"
          mt="3"
          mb="5"
        >
          {children}
        </Title>
      </blockquote>
      <figcaption style={centered ? { display: 'inline-block' } : undefined}>
        <Person name={name} line={line} />
      </figcaption>
    </figure>
  );
}
