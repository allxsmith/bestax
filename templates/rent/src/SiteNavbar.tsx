import { useState } from 'react';
import { Button, Container, Navbar, Tag } from '@allxsmith/bestax-bulma';

/** The top bar: the logo, the burger and the menu it opens on a phone. */
function SiteNavbar() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Navbar transparent isSpaced role="navigation" aria-label="main navigation">
      <Container>
        <Navbar.Brand>
          {/* The site's name in type. The original shows Bulma's logo, a
              trademark, which the port draws no copy of. */}
          <Navbar.Item
            href={import.meta.env.BASE_URL}
            textSize="5"
            textWeight="bold"
            className="rent-wordmark"
          >
            Bulma Rent
          </Navbar.Item>
          <Navbar.Burger
            active={open}
            onClick={() => setOpen(!open)}
            aria-controls="navbarTopMain"
          />
        </Navbar.Brand>
        <Navbar.Menu id="navbarTopMain" active={open}>
          <Navbar.End>
            {/* Give it an href once there is a blog. */}
            <Navbar.Item textWeight="semibold" className="rent-blog">
              <span>Blog</span>
              <Tag color="success">NEW</Tag>
            </Navbar.Item>
            <Navbar.Item href="#browse" textWeight="semibold" onClick={close}>
              Apartments
            </Navbar.Item>
            <Navbar.Item href="#browse" textWeight="semibold" onClick={close}>
              Houses
            </Navbar.Item>
            <Navbar.Item
              href="#landlords"
              textWeight="semibold"
              onClick={close}
            >
              Post a listing
            </Navbar.Item>
            <Navbar.Item as="div">
              {/* The original linked a login page its author has since
                  moved; this is where it lives now. */}
              <Button
                as="a"
                href="https://aldi.github.io/bulma-login-template/"
                color="primary"
              >
                Sign in
              </Button>
            </Navbar.Item>
          </Navbar.End>
        </Navbar.Menu>
      </Container>
    </Navbar>
  );
}

export default SiteNavbar;
