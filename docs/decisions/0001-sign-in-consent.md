# 1. Ask before guest progress joins an account

2026-12-28. Code: `src/features/account/auth-callback.tsx`, `src/sync/engine.ts` (`onSession`).

## The problem

Invite links from the Supabase dashboard carry a finished session in the address: `/#access_token=…`. Whoever opens one is signed in as
the account it was made for. Anyone with an account could copy their own tokens into such a link and send it to a guest. The app signed the
guest in without asking, then uploaded their habits, answers and journal notes to the sender's account.

This is called **login CSRF**. Most sign-in attacks try to get into *your* account. This one quietly puts you into *theirs*.

Links requested from the sign-in form were never affected. They use PKCE: the browser that asks keeps a secret, and the link is useless
without it.

## What we chose

Two independent checks:

1. **The link page asks "Is this your account?"** It shows the email the auth server returns for the token. It doesn't trust text in the link, which the
   sender controls. The tokens leave the address bar before the auth client starts, so nothing else acts on them.
2. **The sync engine holds any session while unowned guest progress exists.** `userId` stays null until the person agrees, and every upload
   path already requires `userId`. This covers any way a session could arrive, including ones we add later.

"Not my account" signs out this browser only and leaves the progress untouched.

## Turned down

- **Refusing token links.** Dashboard invites need them, and they're how testers join.
- **Only checking on the link page.** One missed path would bring the bug back.
- **A "sign in but leave my guest progress behind" button.** It would need somewhere to put that progress and a way to get it back. People can export
  first.

## The lesson

Put a security check where every path has to pass, not only at the door you happened to notice. And test the harm itself ("nothing was
uploaded"), not just the dialog.
