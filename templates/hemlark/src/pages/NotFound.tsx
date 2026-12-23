import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Container,
  Icon,
  Input,
  Paragraph,
  Section,
} from '@allxsmith/bestax-bulma';
import { DisplayTitle } from '../composites/DisplayTitle';
import { PieceGrid } from '../composites/PieceGrid';
import { pieces } from '../data/products';

export function NotFound() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  return (
    <Section>
      <Container>
        <Container breakpoint="tablet" isMax>
          <Block textAlign="centered" mb="6">
            <Paragraph
              textWeight="semibold"
              textColor="primary"
              colorShade="on-scheme"
            >
              404
            </Paragraph>
            <DisplayTitle as="h1" textSize="1" mt="2" mb="3">
              This page has gone to the mender
            </DisplayTitle>
            <Paragraph mb="5">
              The link may be old, or the piece sold out for good. Try a search,
              or start from one of these.
            </Paragraph>
            <form
              role="search"
              onSubmit={event => {
                event.preventDefault();
                void navigate(
                  query.trim()
                    ? `/shop?q=${encodeURIComponent(query.trim())}`
                    : '/shop'
                );
              }}
            >
              <Block display="flex" gap="2" mb="4">
                <Block mb="0" flexGrow="1">
                  <Input
                    type="search"
                    aria-label="Search Hemlark"
                    placeholder="Search Hemlark"
                    iconLeftName="magnifying-glass"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                  />
                </Block>
                <Button type="submit" color="primary">
                  Search
                </Button>
              </Block>
            </form>
            <Buttons isCentered>
              <Button as={Link} to="/">
                <Icon name="house" />
                <span>Home</span>
              </Button>
              <Button as={Link} to="/help">
                <Icon name="circle-question" />
                <span>Help</span>
              </Button>
            </Buttons>
          </Block>
        </Container>
        <PieceGrid
          headingAs="h2"
          pieces={pieces([
            'fieldwork-overshirt',
            'everyday-heavy-tee',
            'linen-day-dress',
            'fisherman-beanie',
          ])}
        />
      </Container>
    </Section>
  );
}
