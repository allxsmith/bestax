import {
  Block,
  Box,
  Flex,
  Icon,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { SITE } from '../content';
import { parseDay } from '../course';

/** The certificate, on white paper in both color schemes, as it prints. */
export function CertificateCard({
  name,
  on,
  sample,
}: {
  name: string;
  on: string;
  sample: boolean;
}) {
  return (
    <Box data-theme="light" p="3" className="noon-paper">
      <Block className="noon-certificate" textAlign="centered" mb="0">
        <svg viewBox="0 0 400 200" aria-hidden="true">
          {[70, 100, 130, 160, 190].map(r => (
            <circle key={r} cx="200" cy="205" r={r} />
          ))}
          {Array.from({ length: 19 }, (_, i) => {
            const turn = (i * Math.PI) / 18;
            const [x, y] = [Math.cos(turn), Math.sin(turn)];
            return (
              <path
                key={i}
                d={`M${200 + 70 * x} ${205 - 70 * y}L${200 + 190 * x} ${205 - 190 * y}`}
              />
            );
          })}
        </svg>
        <div>
          <Strong>
            <Icon name="sun" /> {SITE.name}
          </Strong>
          <Paragraph mt="5">
            {sample ? 'A sample. It will say that' : 'This says that'}
          </Paragraph>
          <Title
            as="h2"
            textSize="1"
            textSizeMobile="3"
            mb="3"
            className="noon-words"
          >
            {name}
          </Title>
          <Paragraph className="noon-says">
            can take a noon sight, work out a latitude and keep the log of a
            passage by the sun and stars.
          </Paragraph>
          <Flex justifyContent="space-between" gap="4" mt="6" textAlign="left">
            <div className="noon-signed">
              <Strong display="block">{SITE.teacher}</Strong>
              Teacher
            </div>
            <div className="noon-signed">
              <Strong display="block">
                {sample
                  ? 'The day you finish'
                  : parseDay(on).toLocaleDateString('en-US', {
                      dateStyle: 'long',
                    })}
              </Strong>
              Finished
            </div>
          </Flex>
        </div>
      </Block>
    </Box>
  );
}
