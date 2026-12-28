import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { Navbar } from '../components/Navbar';
import { Section } from '../layout/Section';
import { Block } from './Block';
import { Link } from './Link';
import { Paragraph } from './Paragraph';
import { SkipLink } from './SkipLink';
import { Title } from './Title';

const meta: Meta<typeof SkipLink> = {
  title: 'Elements/SkipLink',
  component: SkipLink,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      story: { inline: false, iframeHeight: 240 },
      description: {
        component:
          'A link to the page’s main content that shows only while it has focus, so a keyboard user can pass the navigation. Click in the story and press Tab to show it, then Enter to follow it.',
      },
    },
  },
  argTypes: {
    href: {
      control: 'text',
      description: '`#` and the id of the main content',
    },
    children: {
      control: 'text',
      description: 'The link’s text',
    },
    className: {
      control: 'text',
      description: 'Additional CSS classes to apply',
    },
  },
};

export default meta;
type Story = StoryObj<typeof SkipLink>;

export const Default: Story = {
  render: args => (
    <>
      <SkipLink {...args} />
      <Navbar aria-label="Site">
        <Navbar.Brand>
          <Navbar.Item href="#">Acme</Navbar.Item>
          <Navbar.Item href="#">Pricing</Navbar.Item>
        </Navbar.Brand>
      </Navbar>
      <main id="main-content" tabIndex={-1}>
        <Section>
          <Title>Orders</Title>
          <Paragraph>
            After the skip link, the next Tab reaches{' '}
            <Link href="#" textTransform="underlined">
              this link
            </Link>
            .
          </Paragraph>
        </Section>
      </main>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const skip = canvas.getByRole('link', { name: 'Skip to main content' });
    await userEvent.tab();
    await expect(skip).toHaveFocus();
    await expect(skip.getBoundingClientRect().width).toBeGreaterThan(24);
    await expect(skip).toHaveAttribute(
      'href',
      `#${canvas.getByRole('main').id}`
    );
  },
};

export const UnderAFixedNavbar: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'It shows above a fixed `Navbar`, which pads the page’s scroll by its height, so the content lands below it.',
      },
    },
  },
  render: args => (
    <>
      <SkipLink {...args} />
      <Navbar aria-label="Site" fixed="top" color="primary">
        <Navbar.Brand>
          <Navbar.Item href="#">Acme</Navbar.Item>
        </Navbar.Brand>
      </Navbar>
      <main id="main-content" tabIndex={-1}>
        <Section size="large">
          <Title>Orders</Title>
          {Array.from({ length: 12 }, (_, i) => (
            <Block key={i}>Order {i + 1}</Block>
          ))}
        </Section>
      </main>
    </>
  ),
};

export const AnotherLanguage: Story = {
  args: { href: '#inhalt', children: 'Zum Inhalt springen' },
  render: args => (
    <div lang="de">
      <SkipLink {...args} />
      <main id="inhalt" tabIndex={-1}>
        <Section>
          <Title>Bestellungen</Title>
          <Paragraph>Drei Bestellungen sind offen.</Paragraph>
        </Section>
      </main>
    </div>
  ),
};
