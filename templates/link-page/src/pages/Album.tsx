import { useState } from 'react';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Icon,
  Paragraph,
  Span,
  SubTitle,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { saveFile } from '../blocks/file-save';
import { Cover } from '../composites/Cover';
import { HoldDialog } from '../composites/HoldDialog';
import { useTitle } from '../composites/useTitle';
import { ALBUM, BAND, lengthLine, part, releaseDate } from '../content';

/** The release day as an all-day event, for the visitor's own calendar. */
const releaseDay = () => {
  const day = ALBUM.day.replaceAll('-', '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Moth and Meridian//Paper Moons//EN',
    'BEGIN:VEVENT',
    `UID:paper-moons-${day}@mothandmeridian.example`,
    `DTSTAMP:${day}T000000Z`,
    `DTSTART;VALUE=DATE:${day}`,
    `SUMMARY:${ALBUM.title} by ${BAND.name} is out`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
};

export function Album() {
  useTitle(ALBUM.title);
  const [isBuying, setBuying] = useState(false);
  const { vinyl } = ALBUM;
  return (
    <>
      <Box p="5">
        <Columns isVCentered>
          <Column isNarrow>
            <Flex justifyContent="center">
              <Cover size="large" />
            </Flex>
          </Column>
          <Column>
            <Tag color="primary" isRounded>
              Album, {part(ALBUM.day, { year: 'numeric' })}
            </Tag>
            <Title as="h1" textSize="2" textWeight="bold" mt="2" mb="2">
              {ALBUM.title}
            </Title>
            <SubTitle as="p" textSize="6" mb="4">
              Out {releaseDate}. {lengthLine}.
            </SubTitle>
            <Buttons>
              <Button color="primary" isRounded onClick={() => setBuying(true)}>
                <Icon name="record-vinyl" />
                <span>Hold the vinyl, ${vinyl.price}</span>
              </Button>
              <Button
                isRounded
                onClick={() =>
                  saveFile('paper-moons.ics', releaseDay(), 'text/calendar')
                }
              >
                <Icon name="calendar-plus" />
                <span>Add to calendar</span>
              </Button>
            </Buttons>
          </Column>
        </Columns>
        <Table isFullwidth aria-label="The songs" mb="0">
          <thead className="is-sr-only">
            <tr>
              <th scope="col">Number</th>
              <th scope="col">Song</th>
              <th scope="col">Length</th>
            </tr>
          </thead>
          <tbody>
            {ALBUM.tracks.map(({ title, time, tag }, index) => (
              <tr key={title}>
                <td>{index + 1}</td>
                <td>
                  <Flex alignItems="center" flexWrap="wrap" columnGap="3">
                    <Span textWeight="semibold">{title}</Span>
                    {tag && (
                      <Tag color="primary" isRounded>
                        {tag}
                      </Tag>
                    )}
                  </Flex>
                </td>
                <td>{time}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Box>
      <Columns>
        <Column>
          <Box fullHeight>
            <Title as="h2" textSize="5">
              Credits
            </Title>
            <DescriptionList>
              {ALBUM.credits.map(({ label, value }) => (
                <DescriptionList.Item key={label} label={label} value={value} />
              ))}
            </DescriptionList>
          </Box>
        </Column>
        <Column>
          <Box fullHeight>
            <Title as="h2" textSize="5" mb="2">
              {vinyl.title}
            </Title>
            <Paragraph mb="4">
              With a lyric sheet and a signed print. Ships in the US the week of
              release.
            </Paragraph>
            <Flex justifyContent="space-between" alignItems="center">
              <Span textSize="4" textWeight="semibold">
                ${vinyl.price}
              </Span>
              <Button color="primary" isRounded onClick={() => setBuying(true)}>
                <Icon name="bag-shopping" />
                <span>Hold one</span>
              </Button>
            </Flex>
          </Box>
        </Column>
      </Columns>
      {isBuying && (
        <HoldDialog
          title={`${ALBUM.title}, the vinyl`}
          line="The first pressing, on moon-white vinyl. Nothing to pay until it ships."
          price={vinyl.price}
          unit="record"
          held="We’ll write the week it ships."
          asksEmail
          onClose={() => setBuying(false)}
        />
      )}
    </>
  );
}
