import type { Kind } from '../incidents.ts';

/** The mark on a bucket says what kind of moment it is, so color never has to. */
const MARKS: Record<Kind, string> = {
  began: 'M0 -8V3M0 8V8.1',
  learned: 'M-7 -2A6 6 0 1 1 5 -2A6 6 0 1 1 -7 -2M4 3L9 8',
  tried: 'M-6 -6L6 6M6 -6L-6 6',
  worked: 'M-8 0L-2 6L8 -6',
  told: 'M-8 -6H8V3H0L-5 8V3H-8Z',
};
const PAIL = 'M-25 25H25L19 66Q0 73 -19 66Z';

/** A fire bucket by its handle. An empty one is only an outline. */
export const Bucket = ({
  kind,
  isEmpty,
}: {
  kind: Kind;
  isEmpty?: boolean;
}) => (
  <svg
    className={isEmpty ? 'bucket is-empty' : 'bucket'}
    viewBox="-28 -2 56 74"
    aria-hidden="true"
  >
    <path className="bucket-handle" d="M-21 25Q-19 2 0 2Q19 2 21 25" />
    <path className="bucket-pail" d={PAIL} />
    {!isEmpty && (
      <>
        <ellipse className="bucket-water" cy="25" rx="25" ry="6.5" />
        <path
          className="bucket-mark"
          d={MARKS[kind]}
          transform="translate(0 50)"
        />
      </>
    )}
  </svg>
);

/** Bucketrow's mark: one bucket, full. */
export const Mark = () => (
  <svg
    className="bucket mark"
    width="34"
    height="38"
    viewBox="-27 0 54 72"
    aria-hidden="true"
  >
    <path className="bucket-handle" d="M-21 25Q-19 3 0 3Q19 3 21 25" />
    <path className="bucket-pail" d={PAIL} />
    <ellipse className="bucket-water" cy="25" rx="25" ry="6.5" />
  </svg>
);
