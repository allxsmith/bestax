// The answer a page's own action gave, kept until the page is done with it. The
// router drops it as the page loads again, which an order that fills makes any
// page do, and a dialog drawn from it would go with it.
import { useState } from 'react';
import { useActionData } from 'react-router';

export function useAnswer<Action>() {
  const latest = useActionData<Action>();
  const [heard, setHeard] = useState(latest);
  const [answer, setAnswer] = useState(latest);
  if (latest !== heard) {
    setHeard(latest);
    if (latest) setAnswer(latest);
  }
  return { answer, drop: () => setAnswer(undefined) };
}
