// Tells the office a child will be away. It asks who and when, and leaves
// the reason to a phone call, so no health details sit in the portal.
import {
  Checkbox,
  Checkboxes,
  Column,
  Columns,
  Input,
  Box,
  Select,
} from '@allxsmith/bestax-bulma';
import { portalApi } from '../api';
import { KIDS, KID_IDS, SCHOOL, TODAY, type Kid } from '../data/seed';
import { addDays } from '../dates';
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
      open={open}
      onClose={onClose}
      send={form =>
        portalApi.reportAbsence({
          kids: form.getAll('kids') as Kid[],
          day: String(form.get('day') ?? ''),
          span: String(form.get('span') ?? ''),
        })
      }
    >
      <Checkboxes label="Who’s away" as="fieldset" name="kids">
        {KID_IDS.map(kid => (
          <Checkbox key={kid} value={kid}>
            {KIDS[kid].name}, {KIDS[kid].grade.toLowerCase()}
          </Checkbox>
        ))}
      </Checkboxes>
      <Columns mb="0">
        <Column>
          <Input
            label="Day"
            name="day"
            type="date"
            min={TODAY}
            defaultValue={addDays(TODAY, 1)}
            required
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
        colorShade="on-scheme"
        mb="0"
      >
        Rather call? The attendance line is {SCHOOL.attendance}. If there’s more
        the school should know, tell the office on the phone.
      </Box>
    </FormCard>
  );
}
