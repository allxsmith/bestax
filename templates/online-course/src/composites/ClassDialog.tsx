import { Link as RouterLink } from 'react-router';
import {
  Button,
  Buttons,
  Icon,
  IconText,
  Modal,
  Paragraph,
  Tag,
} from '@allxsmith/bestax-bulma';
import { saveFile } from '../blocks/file-save';
import { SITE } from '../content';
import { setSeat, useStudent } from '../course';
import { icsFile } from '../ics';
import { mondayOf } from '../practice';
import { CLASS_KINDS, hasSeats, whenOf, type ClassEvent } from '../schedule';

/** What one thing on the calendar is, with a seat to save and a file to keep. */
export function ClassDialog({
  event,
  onClose,
}: {
  event?: ClassEvent;
  onClose: () => void;
}) {
  const { seats, plan } = useStudent();
  if (!event) return null;
  const kind = CLASS_KINDS[event.kind];
  const over = event.allDay ? false : event.end < new Date();
  const saved = seats.includes(event.id);
  const included = plan !== 'own';
  const isThisWeek =
    event.kind === 'sight' &&
    mondayOf(new Date()).getTime() === event.start.getTime();
  return (
    <Modal
      isActive
      type="card"
      className="noon-dialog"
      onClose={onClose}
      modalCardTitle={event.title}
      modalCardFoot={
        <Buttons>
          {hasSeats(event) && included && !over && (
            <Button
              color={saved ? undefined : 'primary'}
              onClick={() => setSeat(event.id, !saved)}
            >
              <Icon name={saved ? 'xmark' : 'chair'} />
              <span>{saved ? 'Give up my seat' : 'Save my seat'}</span>
            </Button>
          )}
          {isThisWeek && (
            <Button as={RouterLink} to="/practice/this-week" color="primary">
              <Icon name="pencil" />
              <span>Work it now</span>
            </Button>
          )}
          <Button
            onClick={() =>
              saveFile(`${event.id}.ics`, icsFile(event), 'text/calendar')
            }
          >
            <Icon name="calendar-plus" />
            <span>Add to calendar</span>
          </Button>
        </Buttons>
      }
    >
      <Tag mb="3">
        <Icon name={kind.icon} size="small" />
        <span>{kind.label}</span>
      </Tag>
      <Paragraph textWeight="semibold" mb="3">
        {whenOf(event)}
      </Paragraph>
      <Paragraph>{event.text}</Paragraph>
      {hasSeats(event) && (
        <Paragraph mt="3" role="status">
          {over ? (
            'This one’s over.'
          ) : !included ? (
            <>
              Live classes come with feedback. Write to {SITE.email} and we’ll
              add it to your course.
            </>
          ) : saved ? (
            <IconText
              iconProps={{ name: 'circle-check' }}
              textColor="success"
              colorShade="on-scheme"
            >
              You have a seat. The link opens ten minutes before.
            </IconText>
          ) : (
            'It’s online. Save a seat and the link shows here ten minutes before.'
          )}
        </Paragraph>
      )}
    </Modal>
  );
}
