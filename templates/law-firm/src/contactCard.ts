import { saveFile } from './blocks/file-save';
import { FIRM, OFFICES, emailOf, type Attorney } from './content';

/** A value as a vCard writes it: a comma, a semicolon, a backslash or a line break escaped. */
const plain = (text: string) =>
  text.replace(/[\\,;]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** An attorney's contact card, as the vCard a phone or a mail app adds. */
export function contactCard(person: Attorney): string {
  const [first, ...rest] = person.name.split(' ');
  const office = OFFICES.find(({ name }) => name === person.office)!;
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${plain(rest.join(' '))};${plain(first)};;;`,
    `FN:${plain(person.name)}`,
    `ORG:${plain(FIRM.name)}`,
    `TITLE:${plain(person.title)}`,
    `TEL;TYPE=WORK,VOICE:(555) 014-${person.line}`,
    `EMAIL;TYPE=WORK:${emailOf(person)}`,
    `ADR;TYPE=WORK:;;${plain(office.street)};${plain(office.city)};;;`,
    'END:VCARD',
    '',
  ].join('\r\n');
}

/** Hands the visitor the attorney's card as a file. */
export const saveContactCard = (person: Attorney) =>
  saveFile(`${person.slug}.vcf`, contactCard(person), 'text/vcard');
