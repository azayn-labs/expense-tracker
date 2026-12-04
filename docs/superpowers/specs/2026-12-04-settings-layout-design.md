# Settings as grouped lists: design (small change)

User-approved 2026-12-04 ("Settings looks cluttered … proper sections or sub-lists"), after a sketch.

- Settings is a short page of grouped rows in Azayn Health's style (`list-row.tsx` + its grouped card), each row
  with an icon, a title, a short summary on the right and a chevron when it opens a sub-page:
  - Family space: **Family** (member names → members, invite, remove) and **Family categories** (count → show/hide,
    add). Personal space: **Personal categories** only.
  - **App**: Appearance (colour theme · appearance → the theme picker).
  - **Data**: Export family/personal CSV (an action, no sub-page).
  - **Account**: the signed-in address, and Sign out (red).
  - The privacy note stays at the bottom.
- **Recently deleted moves to the Expenses tab** (user's choice), as a row under the list.
- Sub-pages use the in-screen title with a back button, like Recently deleted.
- Rejected: one long page (the clutter that prompted this).
