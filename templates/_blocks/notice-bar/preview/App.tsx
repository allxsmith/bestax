import { useState } from 'react';
import { BrowserRouter } from 'react-router';
import { Button, Container, Section, Title } from '@allxsmith/bestax-bulma';
import { NoticeBar } from './blocks/notice-bar';

// The block on its own, for an invented law firm, a play-money app and a
// school: a notice that stays, one with another tone and icon, and one a
// visitor can close.
export default function App() {
  const [closed, setClosed] = useState(false);
  return (
    <BrowserRouter>
      <NoticeBar
        lead="Demo site."
        short="Everyone here is invented, and nothing is legal advice."
        link={{ label: 'About this template', href: '#about' }}
      >
        Marlow &amp; Finch and everyone on this site are invented, and nothing
        here is legal advice.
      </NoticeBar>
      <Section>
        <Container>
          <Title as="h1" id="about">
            A notice over every page
          </Title>
        </Container>
      </Section>
      <NoticeBar lead="Demo." icon="flask" tone="info">
        No real money moves here.
      </NoticeBar>
      <Section>
        <Container>
          {closed ? (
            // The focus was on the button that closed the bar, so it moves here.
            <Button autoFocus onClick={() => setClosed(false)}>
              Show the notice
            </Button>
          ) : (
            <NoticeBar
              lead="Early closing."
              icon="bell"
              tone="primary"
              link={{ label: 'See the calendar', to: '/calendar' }}
              onDismiss={() => setClosed(true)}
            >
              School ends at noon on Friday for the winter fair.
            </NoticeBar>
          )}
        </Container>
      </Section>
    </BrowserRouter>
  );
}
