// Tells the office a child will be away. It asks who and when, and leaves
// the reason to a phone call, so no health details sit in the portal.
import {
  Checkbox,
  Checkboxes,
  Column,
  Columns,
  Box,
  Select,
} from '@allxsmith/bestax-bulma';
import { portalApi } from '../api';
import { KIDS, KID_IDS, SCHOOL, TODAY, type Kid } from '../data/seed';
import { addDays } from '../dates';
import { DayInput } from './DayInput';
import { FormCard } from './FormCard';

export function ReportAbsence({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <FormCard
      id="report-absence"
      title="Report an absence"
      submitLabel="Send to the office"
      sent="Absence sent. The office knows."
      open={open}
      onClose={onClose}
      check={form => ({
        ...(!form.getAll('kids').length && { kids: 'Pick who’s away.' }),
        ...(!form.get('day') && { day: 'Pick the day.' }),
      })}
      send={form =>
        portalApi.reportAbsence({
          kids: form.getAll('kids') as Kid[],
          day: String(form.get('day') ?? ''),
          span: String(form.get('span') ?? ''),
        })
      }
    >
      {wrong => (
        <>
          <Checkboxes
            label="Who’s away"
            as="fieldset"
            name="kids"
            message={wrong.kids}
            messageColor="danger"
          >
            {KID_IDS.map(kid => (
              <Checkbox key={kid} value={kid}>
                {KIDS[kid].name}, {KIDS[kid].grade.toLowerCase()}
              </Checkbox>
            ))}
          </Checkboxes>
          <Columns mb="0">
            <Column>
              <DayInput
                label="Day"
                name="day"
                from={TODAY}
                start={addDays(TODAY, 1)}
                required
                color={wrong.day ? 'danger' : undefined}
                message={wrong.day}
              />
            </Column>
            <Column>
              <Select label="For" name="span" isFullwidth>
                <option>The whole day</option>
                <option>The morning</option>
                <option>The afternoon</option>
              </Select>
            </Column>
          </Columns>
          <Box
            shadow="shadowless"
            bgColor="info"
            backgroundColorShade="soft"
            textColor="info"
            colorShade="bold"
            mb="0"
          >
            Rather call? The attendance line is {SCHOOL.attendance}. If there’s
            more the school should know, tell the office on the phone.
          </Box>
        </>
      )}
    </FormCard>
  );
}
