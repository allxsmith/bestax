import {
  Box,
  Cell,
  Container,
  Flex,
  Grid,
  Paragraph,
  Section,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { CompanyLogo } from '../composites/CompanyLogo';
import { PageHead } from '../composites/PageHead';
import { PlainLink } from '../composites/PlainLink';
import { COMPANIES, jobsAt } from '../data/jobs';

/** Every company hiring on the board, with how many jobs each has open. */
export function Companies() {
  return (
    <>
      <PageHead
        title="Companies"
        text="Who is hiring in Sablewater, Brackenport and Fennick Hollow this week."
      />
      <Section>
        <Container>
          <Grid isFixed fixedCols={1} fixedColsTablet={2} fixedColsDesktop={3}>
            {COMPANIES.map(company => {
              const open = jobsAt(company.id).length;
              return (
                <Cell key={company.id}>
                  <Box mb="0" fullHeight className="is-outlined">
                    <Flex gap="1.5" mb="3">
                      <CompanyLogo company={company} />
                      <div>
                        <Title as="h2" textSize="5" mb="1">
                          <PlainLink to={`/companies/${company.id}`}>
                            {company.name}
                          </PlainLink>
                        </Title>
                        <Span textSize="7" textColor="grey">
                          {company.industry} · {company.town}
                        </Span>
                      </div>
                    </Flex>
                    <Paragraph mb="3">{company.line}</Paragraph>
                    <Tag
                      isRounded
                      backgroundColor="primary"
                      backgroundColorShade="soft"
                      textColor="primary"
                      colorShade="on-scheme"
                    >
                      {open} open {open === 1 ? 'job' : 'jobs'}
                    </Tag>
                  </Box>
                </Cell>
              );
            })}
          </Grid>
        </Container>
      </Section>
    </>
  );
}
