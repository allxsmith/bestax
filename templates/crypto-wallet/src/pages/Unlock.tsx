import { useLocation, useNavigate } from 'react-router';
import { Mark } from '../composites/marks.tsx';
import { ShutPurse } from '../composites/ShutPurse.tsx';
import { NAME } from '../site.ts';

/** The shut purse. Opening it goes back to the page that was asked for. */
export function Unlock() {
  const navigate = useNavigate();
  const { state } = useLocation() as { state?: { from?: string } | null };
  return (
    <main id="main" tabIndex={-1} className="unlock">
      <span className="brand">
        <Mark />
        {NAME}
      </span>
      <ShutPurse
        hasIcon
        onOpen={() => void navigate(state?.from ?? '/', { replace: true })}
      >
        This is a demo, so there’s no password to type and nothing to check. A
        real wallet would ask for yours here.
      </ShutPurse>
    </main>
  );
}
