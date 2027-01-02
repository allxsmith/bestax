/** What the plan's signs mean. */
export const PlanKey = ({ example }: { example?: string }) => (
  <ul className="key" aria-label="What the plan’s signs mean">
    <li>
      <span className="key-room is-lit" />
      Reached
    </li>
    <li>
      <span className="key-room hatched" />
      Not reached
    </li>
    <li>
      <span className="key-tile is-read" />A page it read
    </li>
    <li>
      <span className="key-tile" />A page it didn’t
    </li>
    {example && (
      <li>
        <span className="key-tag">{example}?</span>
        Found before, not looked at
      </li>
    )}
  </ul>
);
