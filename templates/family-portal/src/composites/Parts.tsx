// The small pieces the pages repeat: a child as initials, a subject's tile,
// a mark, and the switch between the children.
import {
  Avatar,
  Block,
  Flex,
  Icon,
  SegmentedControl,
  Span,
  Tag,
} from '@allxsmith/bestax-bulma';
import {
  KIDS,
  KID_IDS,
  MARKS,
  SUBJECT,
  type Kid,
  type Mark,
  type Subject,
  type Tone,
} from '../data/seed';

export const KidAvatar = ({ kid, size = 32 }: { kid: Kid; size?: number }) => (
  <Avatar
    name={KIDS[kid].full}
    color={KIDS[kid].tone}
    size={size}
    aria-hidden
  />
);

/** Whose it is: the child's initials and name on a soft tag. */
export const KidTag = ({ kid }: { kid?: Kid }) => (
  <SoftTag tone={kid && KIDS[kid].tone}>
    {kid ? KIDS[kid].name : 'Both'}
  </SoftTag>
);

export function SoftTag({
  tone,
  icon,
  children,
}: {
  tone?: Tone;
  icon?: string;
  children: string;
}) {
  return (
    <Tag isRounded backgroundColor={tone} backgroundColorShade={tone && 'soft'}>
      {icon && (
        <Icon
          name={icon}
          size="small"
          textColor={tone}
          colorShade={tone && 'bold'}
        />
      )}
      <Span textColor={tone} colorShade={tone && 'bold'}>
        {children}
      </Span>
    </Tag>
  );
}

export const MarkTag = ({ mark }: { mark?: Mark }) =>
  mark ? (
    <SoftTag tone={MARKS[mark]}>{mark}</SoftTag>
  ) : (
    <Span textSize="7">Not yet</Span>
  );

/** An icon on a soft square of its color. */
export function Tile({
  icon,
  tone,
  size = 36,
}: {
  icon: string;
  tone?: Tone;
  size?: number;
}) {
  return (
    <Avatar
      icon={<Icon name={icon} />}
      color={tone}
      size={size}
      shape="rounded"
      aria-hidden
    />
  );
}

export const SubjectTile = ({
  subject,
  icon,
  size,
}: {
  subject: Subject;
  icon?: string;
  size?: number;
}) => (
  <Tile
    icon={icon ?? SUBJECT[subject].icon}
    tone={SUBJECT[subject].tone}
    size={size}
  />
);

export function ChildSwitch({
  kid,
  onChange,
}: {
  kid: Kid;
  onChange: (kid: Kid) => void;
}) {
  return (
    <Block mb="0">
      <SegmentedControl
        aria-label="Show"
        value={kid}
        onChange={value => onChange(value as Kid)}
        mb="0"
      >
        {KID_IDS.map(id => (
          <SegmentedControl.Segment key={id} value={id}>
            <Flex as="span" alignItems="center" gap="2">
              <KidAvatar kid={id} size={22} />
              {KIDS[id].name}
            </Flex>
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
    </Block>
  );
}
