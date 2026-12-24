import { useRef, useState, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Icon,
  Paragraph,
  Rate,
  SubTitle,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { SoftTag } from '../blocks/marketing-kit';
import { CertificateCard } from '../composites/CertificateCard';
import { dayKey, nextLesson, setReview, useStudent } from '../course';
import { LESSONS, pageOf } from '../lessons';
import { Page } from '../composites/Page';

function Review() {
  const { review } = useStudent();
  const [stars, setStars] = useState(review?.stars ?? 0);
  const [text, setText] = useState(review?.text ?? '');
  const [wrong, setWrong] = useState(false);
  const saidRef = useRef<HTMLDivElement>(null);
  // What came of it takes the focus, and so comes into view.
  const showSaid = () => requestAnimationFrame(() => saidRef.current?.focus());
  if (review)
    return (
      <div ref={saidRef} tabIndex={-1}>
        <Paragraph mb="3">
          Thank you. You gave it {review.stars} out of 5.
          {review.text && <> You wrote: “{review.text}”</>}
        </Paragraph>
        <Button size="small" onClick={() => setReview(undefined)}>
          Change it
        </Button>
      </div>
    );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!stars) setWrong(true);
    else setReview({ stars, text: text.trim() });
    showSaid();
  };
  return (
    <form noValidate onSubmit={submit}>
      <Rate
        label="Your rating"
        value={stars}
        onChange={value => {
          setStars(value);
          setWrong(false);
        }}
      />
      {wrong && (
        <div ref={saidRef} tabIndex={-1} role="alert">
          <Paragraph
            textColor="danger"
            colorShade="on-scheme"
            textSize="7"
            mb="3"
          >
            Pick a number of stars first.
          </Paragraph>
        </div>
      )}
      <TextArea
        label="A line or two for the next person"
        rows={3}
        value={text}
        onChange={event => setText(event.target.value)}
      />
      <Button type="submit" mt="3">
        Send it
      </Button>
    </form>
  );
}

/** The certificate: a sample until every lesson is done, then the student's own. */
export function Certificate() {
  const student = useStudent();
  const finished = student.done.length === LESSONS.length;
  const left = LESSONS.length - student.done.length;
  return (
    <Page
      title={finished ? 'You found the Corvane Islands' : 'Your certificate'}
      text={
        finished
          ? 'Three days on paper, and you came in 2 miles from the harbor light.'
          : `This is how it will look. ${left === 1 ? 'One lesson' : `${left} lessons`} to go.`
      }
      aside={
        finished && (
          <SoftTag color="success" icon="check" size="medium">
            All {LESSONS.length} lessons done
          </SoftTag>
        )
      }
    >
      <CertificateCard
        name={student.name}
        on={student.finished ?? dayKey(new Date())}
        sample={!finished}
      />
      <Buttons isCentered mt="5" className="noon-no-print">
        {finished ? (
          <Button color="primary" onClick={() => window.print()}>
            <Icon name="print" />
            <span>Print or save</span>
          </Button>
        ) : (
          <Button
            as={RouterLink}
            to={pageOf(nextLesson(student))}
            color="primary"
          >
            Continue the course
          </Button>
        )}
      </Buttons>
      {finished && (
        <Columns mt="5" className="noon-no-print">
          <Column>
            <Box fullHeight>
              <Title as="h2" textSize="5">
                How was it?
              </Title>
              <Review />
            </Box>
          </Column>
          <Column>
            <Box fullHeight>
              <Title as="h2" textSize="5">
                Keep your hand in
              </Title>
              <SubTitle as="p" textSize="6">
                There’s a new noon to work every Monday, and your course stays
                open.
              </SubTitle>
              <Block mb="0">
                <Button as={RouterLink} to="/practice/this-week">
                  This week’s sight
                </Button>
              </Block>
            </Box>
          </Column>
        </Columns>
      )}
    </Page>
  );
}
