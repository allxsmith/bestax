import { Block, Link, Paragraph, Select } from '@allxsmith/bestax-bulma';

/** Under the form: the links, each to give an href once its page is there, and the language. */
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
        <Link>Sign up</Link> · <Link>Forgot password</Link> ·{' '}
        <Link>Need help?</Link>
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
