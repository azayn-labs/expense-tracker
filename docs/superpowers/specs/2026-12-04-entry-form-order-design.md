# Expense form order: design (small change)

User-approved 2026-12-04, after on-device testing showed Note and Refund were always one scroll away while the
keypad is open (the layout itself works: Save sits above the keypad and the form scrolls).

- Intent: amount → note → Save without scrolling, and a refund impossible to miss.
- Order: amount (with a Refund chip beside it), Note directly under the amount, then Category, Who can see it,
  Paid by, Date, Delete. Save stays in the footer above the keypad.
- Refund is a chip with icon `remove-circle-outline` and label "Refund", replacing the switch at the bottom. When
  on, a "−" appears before the amount and the amount, minus and € turn the theme's `error` colour.
- Approaches: refund as a chip beside the amount (chosen) or a "−" toggle inside the amount (less discoverable);
  category before note (rejected by the user in favour of note first).
- Unchanged: amount parsing, the stored data, read-only behaviour (the chip is disabled when read-only).
- Verification: tests for the render order, the chip negating the amount and showing "−" in `error`, read-only
  chip disabled; device screenshot with the keypad open showing Note and Refund without scrolling.
