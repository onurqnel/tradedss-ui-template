# sieve-template

The starting point of sieve's web application: its pages, the sign-in in front of the protected
ones, and the look they share.

## Language

### Pages

**Page**:
One screen of the application, reached by its own address.
_Avoid_: View, screen, route

**Public page**:
A page anyone can open without signing in.
_Avoid_: Open page

**Protected page**:
A page only a signed-in account sees; without one the Login page stands at its address.
_Avoid_: Private page, dashboard

**Mock page**:
A public page whose copy is a placeholder, there to be rewritten or deleted.
_Avoid_: Marketing page, demo page

### Accounts

**Account**:
One person's identity that the application can sign in.
_Avoid_: User, member

**Sign-in**:
A browser's proof that an account is signed in, held until Log out or until the API refuses it.
_Avoid_: Session (in sieve a session is a trading day), login state

**Sign-in guard**:
What stands before every protected page and shows, by the sign-in, that page, the Login page or
a failed request.
_Avoid_: Gate (in sieve a gate is a rule), auth guard

### Look

**Guide line**:
One of the two vertical lines a gutter in from either side of the window, along which the pages
are laid out.
_Avoid_: Gutter line, margin

**Grid line**:
A horizontal line ruled across the window or from one guide line to the other.
_Avoid_: Rule (in sieve a rule compares an indicator with a threshold)

**Square**:
The small square that marks where two lines meet.
_Avoid_: Plus, cross

### Data

**Served data**:
What the API answered; every number on screen is a piece of it.
_Avoid_: Response, payload
