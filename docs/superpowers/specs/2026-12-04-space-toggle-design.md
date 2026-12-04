# Space toggle on every title, month total on Expenses: design (small change)

User-approved 2026-12-04 after trying spaces on the phones; the toggle replaced two intermediate ideas (a full-width
switch under each title, then a display-only label with the switch in Settings).

- The Family | Personal choice is an icon toggle at the top right of every tab's title: people icon = Family,
  person icon = Personal, one tap switches; screen readers hear "Space: Family. Switch to Personal". It is the only
  switch (none in Settings).
- The add form for a new expense says "Saving to Family" / "Saving to Personal", so a personal expense is not saved
  to the family by mistake.
- Expenses shows a big total for the current calendar month of the current space at the top, with the change from
  last month; computed by `spaceReport` so it always agrees with the Report tab.
