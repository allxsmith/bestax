import { useNavigate } from 'react-router';
import { JoinForm } from '../blocks/waitlist';
import { join } from '../line';

/** The join form. A new address goes on to its place in line. */
export function Join({ isCentered }: { isCentered?: boolean }) {
  const navigate = useNavigate();
  return (
    <JoinForm
      isCentered={isCentered}
      note="One email when your invite is ready. No newsletter."
      alreadyText={email =>
        `No need to join twice. We sent a link to your spot to ${email}.`
      }
      onJoin={async email => {
        const answer = await join(email);
        if (answer === 'joined') void navigate('/joined');
        return answer;
      }}
    />
  );
}
