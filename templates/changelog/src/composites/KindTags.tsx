import { Icon, Span, Tag, Tags } from '@allxsmith/bestax-bulma';
import { KINDS, kindsOf, type Release } from '../content';

/** What a release holds, as a tag for each kind of change. */
export function KindTags({ release }: { release: Release }) {
  return (
    <Tags mb="0">
      {kindsOf(release).map(kind => {
        const { label, icon, color } = KINDS[kind];
        return (
          <Tag key={kind} backgroundColor={color} backgroundColorShade="soft">
            <Icon
              name={icon}
              size="small"
              textColor={color}
              colorShade="on-scheme"
            />
            <Span textColor={color} colorShade="on-scheme">
              {label}
            </Span>
          </Tag>
        );
      })}
    </Tags>
  );
}
