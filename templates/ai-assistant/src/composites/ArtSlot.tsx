import {
  Block,
  Box,
  Flex,
  Icon,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import {
  Field,
  SceneFrame,
  Sparkle,
  Stars,
  palettes,
  useSceneIds,
} from '../scenes/scene-kit';

const W = 800;
const H = 600;

/**
 * Where the site's scene goes, until the scene library has it: a lighthouse
 * on a headland, its beam sweeping over floating pages and chat bubbles. It
 * holds the panel's size and palette with the scene kit's own night field and
 * stars, and says what goes there. `compact` is the short panel the 404 page
 * takes.
 */
export function ArtSlot({ compact }: { compact?: boolean }) {
  const ids = useSceneIds('art-slot');
  const p = palettes.aurora;
  return (
    <Box
      p="0"
      mb="0"
      relative
      overflow="clipped"
      bgColor="black"
      style={{ minHeight: compact ? '14rem' : '21rem' }}
    >
      <Block overlay mb="0">
        <SceneFrame
          name="art-slot"
          width={W}
          height={H}
          still
          fit="cover"
          label="A night sky over low hills, where the lighthouse scene will go"
        >
          <Field ids={ids} palette={p} width={W} height={H} />
          <Stars
            seed={2733}
            count={110}
            box={{ x: 0, y: 0, width: W, height: H }}
            palette={p}
            twinkle={false}
            options={{ r: [0.6, 2.2] }}
          />
          <Sparkle x={140} y={120} size={9} color={p.glow} />
          <Sparkle x={660} y={90} size={7} color={p.warm} />
          <Sparkle x={700} y={470} size={8} color={p.pale} />
          <path
            d="M0 492 C 200 444, 400 540, 800 468 L 800 600 L 0 600 Z"
            fill={p.body[2]}
            opacity="0.9"
          />
          <path
            d="M0 540 C 240 504, 496 576, 800 528 L 800 600 L 0 600 Z"
            fill={p.ink}
          />
        </SceneFrame>
      </Block>
      <Flex
        relative
        justifyContent="center"
        alignItems="center"
        p="5"
        style={{ minHeight: compact ? '14rem' : '21rem' }}
      >
        <Flex
          flexDirection="column"
          alignItems="center"
          textAlign="centered"
          textColor="white"
          px="5"
          py="5"
          style={{
            maxWidth: '20rem',
            border:
              '2px dashed hsla(var(--bulma-white-h), var(--bulma-white-s), var(--bulma-white-l), 0.45)',
            borderRadius: 'var(--bulma-radius-large)',
          }}
        >
          <Icon
            name="tower-observation"
            size="large"
            textSize="4"
            radius="rounded"
            bgColor="primary"
            backgroundColorShade="25"
          />
          <Paragraph
            mt="3"
            textSize="7"
            textWeight="semibold"
            textTransform="uppercase"
            textColor="success"
          >
            Art slot
          </Paragraph>
          <Strong textColor="white">The lighthouse scene goes here</Strong>
          {!compact && (
            <Paragraph textSize="7" mt="1">
              A lighthouse on a headland, its beam sweeping over floating pages
              and chat bubbles.
            </Paragraph>
          )}
        </Flex>
      </Flex>
    </Box>
  );
}
