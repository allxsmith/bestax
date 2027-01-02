import { Link } from 'react-router';
import { useTitle } from '../composites/hooks';

export function NotFound() {
  useTitle('paper jam');
  return (
    <div className="jam">
      <h1>Paper jam</h1>
      <p>There’s no page at this address.</p>
      <p>
        <Link to="/">Back to the resume</Link>
      </p>
    </div>
  );
}
