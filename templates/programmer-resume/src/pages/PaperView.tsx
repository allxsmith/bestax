import { Link } from 'react-router';
import { FirstSheet, SecondSheet } from '../composites/Sheets';
import { useDesk, useTitle } from '../composites/hooks';
import { addressOf, leftOut } from '../data/pick';

/** The resume on its paper, as it will print. */
export function PaperView() {
  const { pick } = useDesk();
  useTitle();
  const left = leftOut(pick);
  return (
    <>
      <FirstSheet pick={pick} />
      {pick.pages === 2 && (
        <div className="tear" role="separator" aria-label="Page 2">
          <span>Page 2</span>
        </div>
      )}
      <SecondSheet pick={pick} />
      <p className="left-out">
        {left ? (
          <>
            {left} {left === 1 ? 'line' : 'lines'} left out.{' '}
            <Link
              to={addressOf({ who: 'everyone', pages: 2, as: 'paper' })}
              preventScrollReset
            >
              Show everything
            </Link>
          </>
        ) : (
          'That’s everything.'
        )}
      </p>
    </>
  );
}
