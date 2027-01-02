/** The paper's mark: the town's bell. It takes the color of the text round it. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M20 3a3 3 0 0 1 3 3.2C29.6 7.6 33 13 33 20v7l3.500 5H3.500L7 27v-7C7 13 10.400 7.600 17 6.200A3 3 0 0 1 20 3Zm-9.800 20.100 1.700 2c2-1.600 4.400-2.500 6.800-2.800V27h2.600v-4.700c2.500.300 4.900 1.200 6.900 2.800l1.700-2c-5.700-4.700-14-4.700-19.700 0Z"
      />
      <path d="M14.500 34.500h11a5.500 4 0 0 1-11 0Z" fill="currentColor" />
    </svg>
  );
}
