## Waitlist: waitlist

`src/blocks/waitlist/` holds what a page needs to take names before a launch.

- `JoinForm` takes an email. `onJoin(email)` adds it and answers `'joined'`, or `'already'` for an
  address in line, which shows `alreadyText` under the form. Go to a page of your own on
  `'joined'`. A throw says the address wasn't added.
- `InviteCard` has the visitor's invite link with a button that copies it, and a step for each
  friend. `friends` is how many have joined, and `steps` says what each one earns.
- `InviteLink` is the link alone, for a page that shows a place in line.
- An answer of `'already'` tells anyone who types an address that it's in line. Answer `'joined'`
  every time, and send an email either way, if that matters for your list.
