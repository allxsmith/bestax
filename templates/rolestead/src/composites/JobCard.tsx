import {
  Box,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Span,
  Strong,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { SaveToggle, useSaved } from '../blocks/saved-items';
import {
  PLACE_ICON,
  companyById,
  payText,
  postedText,
  type Job,
} from '../data/jobs';
import { savedJobs } from '../stores';
import { CompanyLogo } from './CompanyLogo';
import { PlainLink } from './PlainLink';

/**
 * One job in a list: the company's mark, the title and where it is, its
 * tags, the pay and a save button. `compact` drops the level and steps the
 * title down, for a narrow column.
 */
export function JobCard({
  job,
  compact,
  applied,
  featured = job.featured,
  headingLevel = 'h3',
}: {
  job: Job;
  compact?: boolean;
  applied?: boolean;
  featured?: boolean;
  headingLevel?: 'h2' | 'h3' | 'h4';
}) {
  const saved = useSaved(savedJobs);
  const company = companyById(job.company);
  if (!company) return null;
  return (
    <Box mb="0" fullHeight className="is-outlined">
      <Flex gap="1.5">
        <CompanyLogo company={company} size={compact ? 'medium' : 'large'} />
        <Flex flexDirection="column" flexGrow="1" gap="1" overflow="hidden">
          <Flex alignItems="flex-start" gap="1">
            <Flex flexDirection="column" flexGrow="1">
              <Title
                as={headingLevel}
                textSize={compact ? '6' : '5'}
                textWeight="semibold"
                mb="1"
              >
                <PlainLink to={`/jobs/${job.id}`}>{job.title}</PlainLink>
              </Title>
              <Paragraph textSize="6" textColor="grey">
                <Strong textWeight="medium">{company.name}</Strong> ·{' '}
                {job.where}
              </Paragraph>
            </Flex>
            <SaveToggle
              icon="bookmark"
              name={job.title}
              saved={saved.has(job.id)}
              onToggle={() => saved.toggle(job.id)}
            />
          </Flex>
          <Tags mb="0">
            {featured && (
              <Tag
                isRounded
                backgroundColor="link"
                backgroundColorShade="soft"
                textColor="link"
                colorShade="on-scheme"
              >
                <Icon name="star" size="small" />
                <span>Featured</span>
              </Tag>
            )}
            {job.posted === 0 && !featured && (
              <Tag
                isRounded
                backgroundColor="success"
                backgroundColorShade="soft"
                textColor="success"
                colorShade="on-scheme"
              >
                <Icon name="bolt" size="small" />
                <span>New</span>
              </Tag>
            )}
            {job.closes !== undefined && (
              <Tag
                isRounded
                backgroundColor="warning"
                backgroundColorShade="soft"
                textColor="warning"
                colorShade="on-scheme"
              >
                <Icon name="clock" size="small" />
                <span>Closes in {job.closes} days</span>
              </Tag>
            )}
            {applied && (
              <Tag
                isRounded
                backgroundColor="info"
                backgroundColorShade="soft"
                textColor="info"
                colorShade="on-scheme"
              >
                <Icon name="paper-plane" size="small" />
                <span>Applied</span>
              </Tag>
            )}
            <Tag>
              <Icon name={PLACE_ICON[job.place]} size="small" />
              <span>{job.place}</span>
            </Tag>
            <Tag>{job.type}</Tag>
            {job.level && !compact && <Tag>{job.level}</Tag>}
          </Tags>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap="1"
          >
            <IconText
              iconProps={{ name: 'money-bill-wave' }}
              textColor="success"
              colorShade="on-scheme"
              textWeight="semibold"
            >
              {payText(job)}
            </IconText>
            <Span textSize="7" textColor="grey">
              {featured ? 'Just now' : postedText(job.posted)}
            </Span>
          </Flex>
        </Flex>
      </Flex>
    </Box>
  );
}
