import {
  Block,
  Divider,
  Paragraph,
  Reveal,
  SubTitle,
  Title,
  usePrefersReducedMotion,
} from '@allxsmith/bestax-bulma';
import SocialLinks from './SocialLinks.tsx';
import ThemeToggle from './ThemeToggle.tsx';

const about = [
  'As a passionate web designer and developer with over 5 years of experience, I specialize in creating beautiful, functional, and user-centered digital experiences. My approach combines clean code with innovative design solutions.',
  'I’ve successfully delivered projects for clients ranging from startups to established enterprises, focusing on responsive design, performance optimization, and accessibility. My expertise includes modern frontend frameworks, UI/UX best practices, and creative problem-solving.',
  'Currently based in San Francisco, I’m always excited to take on new challenges and collaborate on projects that push creative boundaries while delivering real business value.',
];

/** The buttons come in last, and faster than the words. */
const last = { transitionDelay: '900ms', transitionDuration: '500ms' };

/**
 * The words' half: the theme toggle, the name, the job, the description and
 * the profile links. They come in one after another, as the original's do.
 * One Reveal holds them all, so they start together when the page opens,
 * wherever each one sits on the screen.
 *
 * The heading is the page's `<h1>` at Bulma's size 2: `Title`'s `size` would
 * pick an `<h2>` too, so the size is the `textSize` helper. It has a Block of
 * its own so its color can fade with the scheme while the Block moves.
 */
function Intro() {
  // Reduced motion shows everything at once, so a timing here would only slow
  // the change between light and dark.
  const timing = usePrefersReducedMotion() ? undefined : last;

  return (
    <Reveal cascade cascadeInterval={100} duration={1000}>
      <Block className="cv-toggle" style={timing}>
        <ThemeToggle />
      </Block>
      <Block mb="0" className="cv-name">
        <Title textSize="2" textWeight="medium">
          Hi, I’m Kate Woodman
        </Title>
      </Block>
      <SubTitle as="p" textColor="grey">
        Web Designer &amp; Developer
      </SubTitle>
      <Divider className="cv-rule" />
      {about.map((text, index) => (
        <Paragraph
          key={text}
          textColor="grey"
          textAlign="justified"
          mb={index === about.length - 1 ? '5' : '4'}
        >
          {text}
        </Paragraph>
      ))}
      <Block className="cv-social" style={timing}>
        <SocialLinks />
      </Block>
    </Reveal>
  );
}

export default Intro;
