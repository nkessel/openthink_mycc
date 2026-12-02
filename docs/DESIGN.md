# Design log

Nathan's design decisions and feedback, in his words, newest first. Add new entries at the top with the date.

## 2026-12-02: About page

> "the about page shouldn't have a different design language from the map. the color scheme is quite different. also the contact form should be centered, and let's make the "how to get involved" sections highlight on hover (instead of on scroll) for desktop interfaces. let's make that section, and the additional contributors (please call the section that instead of "key"), and any other relevant sections more centered instead of left-aligned. 100% should be "free and volunteer-run" / any other numbers or figures that can replace the "since 2021" number? / also, in my bio, please add "in 2021" after "created the first map""

What changed:
- About and Privacy use the map's colors from `src/styles.css` (dark only, sky-blue accent, pink and green as the second and third colors).
- Contact form, section heads, numbers, contributors, get-involved, how-we-work and partners are centered.
- "Key contributors" is now "Additional contributors".
- The 100% figure reads "free and volunteer-run".
- Nathan's bio says "co-created the first map in 2021".
- On desktop (a mouse or trackpad) the get-involved cards highlight on hover; on touch screens they still highlight as you scroll.

Still open: a figure to replace "2021 mapping since", and whether About keeps its own fonts or uses the map's.

## 2026-12-02: Legend hide button

> "the hide button on the legend should have a carat not an X."

The legend's hide button is now "▾ Hide", matching the other folds.

## 2026-12-02: Opening screen and sign-in (pending)

> "the loading screen text needs improvement - pls offer some ideas to make it better. The opening screen acknowledgement also needs work, and could use suggestions"

> "I signed in with google! it should have some kind of confirmation rather than a silent log in"

> (on the mockup) "no need to explain about the + button"

Options are in the Doorway mockup (Load 1–3, Ack 1, Sign 1). Picks not made yet.
