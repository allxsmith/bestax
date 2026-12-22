import { Link as RouterLink } from 'react-router';
import { Icon, Link } from '@allxsmith/bestax-bulma';
import type { Article } from '../content';

/** One answer in a list of them. */
export function ArticleLink({ article }: { article: Article }) {
  return (
    <Link
      as={RouterLink}
      to={`/articles/${article.slug}`}
      display="flex"
      alignItems="center"
      textColor="text-strong"
      py="3"
      className="answer-row"
    >
      <Icon name="file-lines" textColor="grey" mr="2" />
      <span>{article.title}</span>
      <Icon name="chevron-right" size="small" textColor="grey" ml="auto" />
    </Link>
  );
}
