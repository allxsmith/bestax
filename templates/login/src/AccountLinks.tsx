import { Block, Link, Paragraph, Select } from '@allxsmith/bestax-bulma';

function AccountLinks() {
  return (
    <>
      <Paragraph
        textSize="7"
        textAlign="centered"
        mt="4"
        mb="2"
        className="on-scene"
      >
        <Link href="#">Sign up</Link> · <Link href="#">Forgot password</Link> ·{' '}
        <Link href="#">Need help?</Link>
      </Paragraph>
      {/* As in the original, picking a language changes nothing yet. */}
      <Block textAlign="centered">
        <Select
          id="language-select"
          name="language"
          size="small"
          isRounded
          mt="2"
          label="Select language"
          labelProps={{ className: 'is-sr-only' }}
          defaultValue="English"
        >
          <option>English</option>
          <option>French</option>
          <option>German</option>
          <option>Italian</option>
        </Select>
      </Block>
    </>
  );
}

export default AccountLinks;
