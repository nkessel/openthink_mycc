# Design log

Nathan's design decisions and feedback, in his words, newest first. Add new entries at the top with the date.

## 2026-12-22: Acknowledgement page sized for phone, tablet and desktop

> "can we optimize the font size and display for different screen sizes? iterating using real UX expert feedback here"

Two rounds of review (typography, mobile UX, accessibility) on real screenshots at 375, 768 and 1280 wide:
- Body text: regular weight (was light), 17 to 18px, line height 1.65, about 60 characters a line. Heading 28 to 40px on two balanced lines.
- Links: one row per label, names never split, no stray commas.
- Buttons: full width and stacked on phones, side by side from tablet up. Status line 14px, announced once.
- Content centred when it is short; room for the × and the phone's notch. Background: the lighter navy of the loading screen, #0f172a, and the paragraphs centred (Nathan, Dec 22: "I asked for the lighter background, and centered is better"). Title: "Land acknowledgement & dedication".
- No focus ring on the title; the map behind is out of reach for Tab while the page is open; the page is a page, not a dialog.
- Loading screen: the short version lines up with the bar (44 characters wide, 15px), and the tip no longer leaves one word on its own line.

## 2026-12-22: Ack 4B, the acknowledgement with its own address

> "ok sounds good" (to Ack 4B with its own address: the page shows as ma.climateorgmap.earth/acknowledgement, Back and shared links work like any page, and the map keeps loading underneath so "Go to the map" is instant)

The full acknowledgement opens at <site>/acknowledgement. Opening it from the loading screen or the menu changes the address, Back closes it, and a direct visit or shared link opens it with the map loading underneath. Old links ending in #acknowledgement move to the new address. The build writes acknowledgement.html (a copy of the map page) so GitHub Pages serves that address.

## 2026-12-22: Land acknowledgement, short version and full page

> "I really like Ack 2C"

> "with the shorter ack, we don't need the "keep this screen open" button"

> "we should start building the full ack page so we can share it at the meeting. making sure it's well integrated into the rest of the site, so that the map data keeps loading seamlessly in the background, and the user can click to go to the map or the about page from the end of the acknowledgement page."

What changed (on a branch for the team to look at, not live):
- Loading screen: the one-sentence Ack 2C ("This platform was designed on the ancestral homelands of the Massachusett, Nipmuc and Wampanoag peoples, and is dedicated to the welfare and benefit of all life on Earth.") with a "Read the full acknowledgement and dedication" link. Set in `map.config.ts` as `landShort`.
- The "Keep this screen open" button is gone.
- The full acknowledgement opens as a page over the map, in the map's colors, while the map keeps loading behind it. It ends with two buttons: "Go to the map" and "About this map". The menu's "Land acknowledgement & dedication" and links ending in `#acknowledgement` open the same page.

Still open: the full text. Nathan's other account is writing a new version in the shared doc; until then the page shows the Dec 7 text.

## 2026-12-22: Loading bar

> "the load bar should be less jumpy"

The loading bar now glides toward where loading really is and never steps back. While the loading lines play it fills steadily through each line instead of jumping once per line.

## 2026-12-18: "Add upcoming events" on the event form

XR Boston asked through the map's chat whether events should be upcoming only, because the event form didn't say. Nathan: "Yes let's make it say "add upcoming events" no need to explain about past events".

Live: under "Add an event" the map's form says "Add upcoming events", with nothing about past events. Editing an event and "copy as a new event" keep their own lines.

## 2026-12-06: Opening a group zooms in on its items

Nathan: "it seems it's because the org bubble itself starts out small on the zoomed in view, and then grows, so it zooms in more on the smaller bubble then zooms out as it grows.  I'd love to be a bit more zoomed in when clicked, so the orgs items are easily viewed".

Live: opening a group frames the group and its events, projects and actions with their names, so they're easy to read. Its coalitions and partner groups can run past the edges of the screen. A group with no items still frames its coalitions and partners.

Nathan, on the opened group growing: "I mean it waits until it's zoomed in for the bubble to grow, where the items grow as the view zooms in", then "Yes, fix it". Live: the group grows in step with the zoom from the start of the move.

## 2026-12-06: No "Connections" header in a group's details

Nathan: "you can take out the "connections" header in the org detail view-- it's unnecessary".

Live: a group's About tab goes straight from its details to "Coalitions" and "Works with", with no "Connections" heading above them.

## 2026-12-06: No 1-4 scores in a group's details

Nathan, about the EJ / frontline focus, Grassroots power, Policy writing and "In the building" scores: "let's not show these numbers".

Live: a group's About tab no longer shows the four scores. They are still in the data.

## 2026-12-06: No "Unknown" type

Nathan: "when hovering over a group, why does it say "unknown"?  this isn't very helpful information".

Live: when a group's type isn't set, the hover card, the group's details and the directory show nothing for it instead of "Unknown". The Organizations page's type filter calls that choice "Type not set".

## 2026-12-06: Group view and menu wording

Nathan: "no need to have a "don't zoom on click" button, and don't say that "public thinking will show here" line"; "it should say " back to full map" not "back to network""; "it should say "geographic map" on the menu".

Live: the bar over an opened group says "← Back to full map" (phones: "← Back"), with no "Don't zoom in on click" button and no "Public thinking ... will show here" line (zooming in on click can still be turned off in Map settings). The menu says "Geographic map".

## 2026-12-06: The Google Forms are no longer used by the site

Nathan, about the Google Forms: "are the forms needed at all?" Then: "if we can do it safely?" Then "yes" to putting it live.

Live: every edit and suggestion goes through the map's own forms. "Update this organization's info" opens the map's form, filled with the group's current answers; corrections to other maps and the "please let us know" note go to Contact us. The old Google Forms and their responses were left in place, not deleted.

## Rule: every mockup has a submit button (2026-12-06)

Nathan, after picking the Make mockup's defaults: "I didn't see a submit button to submit those options on the mockup". Then: "I don't care about that mockup, I just want it in future ones."

- Every new mockup gets a send/submit panel, so he can send his picks from the mockup itself.

## Rule: never remove an open mockup decision (2026-12-06)

Nathan, after the Menu and Tutorial decisions replaced the open Labels 1-4 decisions in the Improvements mockup: "why would you replace it when we hadn't resolved the decisions??  I need urgent universal instructions so this never happens again". Then: "please add back decisions that haven't been made yet (to my knowledge, just the label spacing".

- Never remove or replace a mockup decision that is still open. Add new decisions beside the ones already there.
- Take a decision out only after Nathan (or the team, in the meeting notes) has picked it, or he has said to drop it.
- Before publishing a new version of a mockup, check that every open decision's code and link from the last version is still there.
- Labels 1-4 were put back in the Improvements mockup on 2026-12-06, with the same options, picks and links.

## 2026-12-06: Contact us scrolls to its section

Nathan: "clicking contact us button should scroll to the section, not jump"

Built: the top bar's Contact us glides down to the About page's Contact us section (and closes the phone menu); arriving from the map, the About page glides there too. With Reduce motion on, it goes straight there.

## 2026-12-06: "Last updated" on groups

Nathan: "why are the groups and coalitions still showing such old update dates when we've refreshed the data since then?  I like how the coalitions show the number of member orgs in the hover-over, and like the more subtle last updated info foratting". Then: "Yes, write it".

Built (sheet script, live once pasted into the sheet): a group's "last updated" date now also moves when one of its events, projects or actions is added, changed or removed, including by the source check. A run-once menu item sets each group's date from the newest change in Change Log. Keep the coalition member count in the hover, and the subtler "last updated" line (Details mockup).

## 2026-12-06: Make your own guide (moved from /guide.html)

Nathan: "can you update the guide page to be at /make-your-own and also update the content?" Then: "just bring it up to date, make it clearer, and slightly improve the tone towards what we have in the review page"

Built: the guide is at /make-your-own, and the old /guide.html link forwards there.

Nathan picked the defaults in the Make mockup: "and I choose the default choices for the make your own map section". Built with Make 1C (the site's top bar and the map's dark colors, like the About page), Make 2B (title "Make your own map"), Make 3B (Sign in with Google as an optional last step) and Make 4B (a "Done when:" line at the end of each step).

Later on 12/6, Nathan: "for the guide, I thought I said that I wanted to have it say the climate specific title instead of the generic?" and "can you make the subtitle in the guide slightly more mission specific-- We believe in moving forward together, that's why we made it 100% open-source and free to copy and improve." and "instead of the "what you'll end up with" have it be a "What you'll be building" title, and have it be section 0. make sure to link github when you say you need an account, and in section 0, give a little more horizontal room to the name of what is being built."

Built: title "Start a Climate Organization Map for your region" (Make 2A's wording); his sentence in the opening paragraph in place of "It's free to copy."; "0. What you'll be building" as the first section, with the later steps renumbered 1 to 9; "GitHub account" links to GitHub's sign-up page; the first column of the section 0 table is wider.

## 2026-12-06: Sign-in panel

Nathan: "when logging into the site via email link, it should say that it takes time (using the wording we chose from the mockups), and when logging in with google, there should be some smooth indicator between when I click the button in the popup and when it is confirmed logged in ... there should be a little animation while loading and a little animation to confirm that I am signed in. no need to have the two buttons after, since it's just a little popup. instead we can have an 'x' in the top right corner of the popup and some small close button for closing it as well." Also: "when I click on the profile icon, there's a visual glitch after it loads."

Team picks in the 12/6 notes: Login 1C (heads-up line before, moving bar while it works), Login 2C ("Heads up: signing in can be slow, since the map runs on free tools."), Login 3B ("You'll stay signed in on this device for 30 more days."), Login 4B (30 days after last use; needs a sheet script change, not done yet).

Built: the panel fades and slides open and shut; Google's button fades in over a same-sized placeholder instead of redrawing in stages; "Signing you in…" with a moving bar after picking a Google account; a ✓ pop and a ring on the account button when signed in; × at the top right, a small Close button, and Sign out as a small red link. The Edit my profile button waits on its mockup.

## 2026-12-06: Map view dropdown, Tutorial, Add event form

Nathan: "can you also show me what it would be like to not have the explainers in the map view dropdown and to include the Tutorial after contact us?  I'd love to replace the static user guide with an interactive tutorial/walkthrough". Mocked up in the Improvements mockup, waiting on his picks.

Nathan's action items from the 12/06 notes: "add event/etc — doesn't let you put in coalitions in the group field, and it also opens up the old google form in addition to the in-app form (take out the google form links)"; "there should be an 'X' in the upper-right corner to exit the dialogue"; "there should be a way to save a draft of a partially-filled form"; "instead of "take action" it should say "action"". Live: coalitions in the Group field, no Google form links, × in the top right, drafts kept on this device with a small "Draft saved", and "Action" in the form's type choices.

## 2026-12-06: Legend, Map settings, Reset view, top menu, About header

Team picks in today's meeting notes: Turibius Login 1C, 2C, 3B, 4B, Legend 1B, 2C, Guide 2A; Aissata Login 1C, 2A, 3B, 4B, Legend 1B, 2A, Guide 2A; "Nathan tie-breaking votes: login legend 2C, 2A". Legend 1B is built (folded until opened). Legend 2 (left edge) is replaced by Nathan's newer ask below.

Nathan: "I like the blue legend button, that can turn grey when opened (since the open full settings is in blue there). let's have it hide downward and be draggable along the bottom, and have it say "map legend"". Live.

Nathan: "there should be smooth animations for opening/closing both the legend as well as the map settings". Live (off with Reduce motion).

Nathan: "let's have the reset view appear only when not in default view (after it's been clicked, the button should disappear), and have it appear in the upper right (instead of bottom middle)". Live. While a group is open, the group's own bar has the way back, so Reset view stays hidden then.

Nathan: "in mobile view, we can get rid of the map settings button, and have the user access this through the map legend. in desktop, the button can stay." Live: on phones, "More map settings ›" in the legend opens it.

Nathan: "let's take out the chat bubble for now, in favor of a contact us section to the right of the "about us" section (it can be at the bottom of the dropdown menu in mobile. the dropdown should show when there's not enough horizontal space for all the menu items, and there should be section headers for the three sections in the dropdown menu: maps, directories, and you can suggest the section header for the about, contact, and accessibility options. the profile icon should be to the right of the dropdown menu". Live. Offered Menu 1A "Info", 1B "More", 1C "Help & about"; Nathan: "1C." Third header is now "Help & about".

Nathan (bug): "the about section header in the mobile dropdown menu is centered, when it should be left-aligned". Fixed.

Nathan: "let's also make the about page have the same header as the rest of the site." The About page now uses the map's top bar, with About as the current page.

## 2026-12-06: Sign in: no example email providers

On the Sign in panel's line "Or get a login link by email (Yahoo, Hotmail, …)", Nathan: "don't give these outdated examples.  no need for example email providers". Live now: "Or get a login link by email".

## 2026-12-06: Aditya Prasad's contributor line shortened

Nathan: "For Aditya in additional contributors, can you take the part out about teaching me, and just say that he helped rebuild the map in 2026 using Claude code". Live note now: "Helped rebuild the map in 2026 using Claude Code."

## 2026-12-06: Bubbles 1G and 2C on the live map; 3C has nothing to show yet

Nathan, on building Bubbles 1G, 2C and 3C live: "Yea-- was there anything I didn't explicitly decide on without additional comments?" All three were his own picks (2C on the condition that the map is always dark, which it is).

Live now: Bubbles 1G (coalitions with no logo: a flat left-to-right gradient from a deeper to a lighter shade of their own color) and Bubbles 2C (groups with no logo: a white circle, letters in their coalition's color).

Bubbles 3C (a group's own website icon in place of a missing logo): tried for every group with no logo and a website of its own. None had a usable icon: SCJC's site icon is a photo, HERO's is Squarespace's default, Bodhisara's is Google Sites' default, and Mass Divest, No Sharon Gas Pipeline, 21st Century Schools Fund and HealthLink have none. Those groups keep the 1G or 2C look.

## 2026-12-04: About picks settled and built on the live site

Nathan: "let's do header 1D and Subtitltes 1C". With his earlier picks, the About page now has Hero 1B, Bios 1B, Bios 2B, Headers 1D (reversed order), Timeline 1B, Involve 1D, Values 1C and Subtitles 1C (intro lines stay plain gray).

On the How we work side lines: "the side lines should be the four solid colors: green, blue, purple, pink". Each value's side line is now one solid color, in that order; the titles keep the one gradient across all four.

On Aditya Prasad's contributor line: include "at the Monastic Academy for the Preservation of Life on Earth" before "in 2026". Done.

On the Our story years: "have the year gradients be vertical instead of horizontal". Each year now blends top to bottom into the next year's color.

## 2026-12-04: About mockup comments (open source link, Headers 1D order, Values bars, Subtitles 1)

On the "Our code is open source" link: "only "open source" should be hyperlinked". Live now: only "open source" opens the popup.

On Headers 1D: "please reverse the order of the gradient". Each section title now runs the other way (Meet the team purple to pink, and so on); 1E follows 1D.

On How we work: "the side bars still aren't showing the correct colors". Each bar now runs top to bottom through the same colors as its title's slice of the gradient. Mockup only.

On the How to get involved intro: "can you offer a couple view options for each of these subtitles to have a related gradient that is more subtle, but gives a nice visual flow from the title gradient to the section content?" Added Subtitles 1A (title colors, toned down), 1B (title color fading into gray) and 1C (plain gray, as now). Waiting on his pick.

## 2026-12-04: Bubbles 1G picked

Nathan picked Bubbles 1G (flat, one color: a deeper to a lighter shade of the coalition's own color, left to right): "yes to 1G but it shows up incorrectly for the CCCC bubble". Fixed in the mockup: the gradient now fills the whole bubble at any size. With "do 3C for sure", the Bubbles picks are 1G, 2C and 3C. Not built on the live site yet.

## 2026-12-04: Headers 1F, and the mockups trimmed

Nathan on Headers 1F: "for this option, it should show the section subtitle (we are grateful to the many...) in the full gradient". Headers 1F now puts each section's intro line in the full map gradient, with white titles.

Nathan on Headers 1D: "can we make the effect a little more subtle?" Each section's two colors are now softened a little toward white. On Headers 1E: "this option should be a subtler version of 1D, not gradient from one color to white". 1E now uses 1D's two colors, softer still. Still waiting on his pick of Headers 1D, 1E or 1F.

Nathan: "please simplify the mockup decisions to reflect the decisions made and modifications requested in the comments". Both mockups now show only the open choices, with his settled picks built in.

## 2026-12-04: Bubbles for groups with no logo (Bubbles mockup)

Coalitions (Bubbles 1): Nathan on Bubbles 1B: "this gradient makes it look 3D.  let's have a simpler gradient that looks 2D, and have options for bicolor and monocolor and in-between". Added flat left-to-right options: Bubbles 1E (two colors), 1F (in between) and 1G (one color). He picked 1G (see above).

Groups (Bubbles 2): Nathan picked Bubbles 2C (white circle, letters in its coalition's color): "does the map show in light mode at all, or is the background always dark?  if it's always dark we can chose this option." The map is always dark, so 2C stands.

More ideas: "do 3C for sure" (Bubbles 3C: fill missing logos with each group's own website icon, where it has one).

Not built on the live site yet.

## 2026-12-04: How we work value titles (Values 1C)

Nathan picked Values 1C (one gradient across the four titles), on the mockup: "1C, but the solid bas on the left should match and not contrast". Each value's left bar now takes the color where its title's slice of the gradient starts. Not built on the live site yet.
## 2026-12-04: Timeline line colors, and Nathan's picks from the mockup

Nathan: "the line from 2021 to 2022 shouldn't include the whole rainbow". Fixed live: the line between two years now runs only from one year's color to the next, and it reveals in place as you scroll instead of squeezing the whole rainbow into the first part.

His picks sent from the About page mockup: Hero 1B, Bios 1B, Bios 2B, Headers 1C, Timeline 1B, Involve 1B, Values 1C, with "I added comments to some of these". His comments win where they differ: Bios 1B horizontal on desktop and vertical on mobile, Involve 1D (his mix), Values 1C with matching bars, and Headers waits on 1D, 1E or 1F. Not built on the live site yet.

## 2026-12-04: How to get involved buttons (Involve 1D), contributors wording

Nathan on the mockup: "a mix of 1b and 1a" and "(1a is too soft and 1b is too loud)". Involve 1D: each button's color leans partway toward the next card's color, with a slight shine at the top left. Not built on the live site yet.

Wording, live: "say "friends" instead of hands" (contributors intro now "the many friends who helped make this map possible"), and "take out Kessel here" (Aditya Prasad's note now says "Taught Nathan how to use Claude Code").

Section titles: Nathan asked for "a mono-duo color gradient, that progresses through each section - pink gradient for meet the team, purple gradient for additional contributors, etc", with "one that is duo color" (Headers 1D), "one that's a little more mono-color" (Headers 1E) and "one more option to make the subtitles the gradient instead" (Headers 1F). Waiting on his pick.

## 2026-12-04: Core team box borders (Bios 1B)

Nathan picked Bios 1B (one gradient across the three team boxes, 2px border), on the mockup: "this one, but it should be a horizontal gradient on desktop displays, and a vertical one on mobile (so either way, the gradient shows once across the three bubbles)". Not built on the live site yet.

## 2026-12-04: Open source popup wording

Nathan picked Popup E: "put popup e live". The popup now reads "Our code is free for anyone to see, use, and improve, so the map can grow with the people who use it." with the GitHub link after it.

## 2026-12-04: About page wording, headers, numbers order

> "take out "change is in everyone's hands""

> "change "Anyone can explore the map, not just insiders, and new grassroots groups sit alongside long-standing organizations." into "Anyone can add to the map or suggest improvements."  and take out "on climate initiatives" and replace it with "together""

> "for the last part, have the title be "Free, public, and volunteer-run" "Our code is open source (have that text hyperlinked, so that when someone clicks it, there's a little popup that explains what this mean, along with the github link to see/access/edit the code) so we can develop the platform together.  We make it out of love for our communities and the living world.""

> "have the contact us header be our signature gradient"

> "have the send message button in the contact form be centered"

> "having the how to get involved header our core gradient"

> "make "our story" header centered"

> "for the numbers section, have the coalitions first, then the org number"

What changed: How we work wording as above ("Open and transparent" keeps its title; Nathan on the cut-off "make that section title" line: "you can ignore that"); "Our code is open source" opens a small popup explaining open source with a GitHub link; Contact us and How to get involved headers in the green-blue-purple-red gradient; Send message centered; Our story header centered; numbers read coalitions, organizations, items, 100%.

- Nathan picked Start 1A for the "Start a map" card: "See how to create a map like this for your state or region."

Mockup process:

> "I'm wondering if we can make it so that clicking the decisions can somehow be submitted through that page (instead of having to copy all the codes into here?) along with a textbox for more specific instructions before submitting?"

## 2026-12-03 (later): Settings picks, partner switch, accessibility link, About timeline and colors

Picks (from the Settings, Partners and Access mockups): Nathan took all my picks ("I like all your suggestions") with these changes:

> "Partners 1A - "Show partnership connections" the hint can be "Lines between groups that work directly with one another""

> "Access 1A- yes to capitalization, and please make the whole phrase into a link"

So: Settings 1B "Map settings", Settings 2A (labeled button, top left), Settings 3B "More map settings ›", Partners 1A as above, Access 1A capitalized with the whole phrase as the link, Access 2A (topic tag, empty box).

Mockup process (applies to every future mockup):

> "I'd like the mockup options to include the full thing I should refer to - so before each 1A 1B etc it should say "Access 1A" etc."

> "if I don't capitalize the start of a phrase, claude can auto-capitalize for me in mockups without asking"

About page:

> "can we reverse the order of the timeline, and also have the section highlights happen as the user scrolls through it?  and can we have more color variation through the dates?  (2021 and 2022 are the same color, and so are the 2023-2024 and 2024-2025 labels. can we also vary the color of the buttons and hilights for the how to get involved section?  it can hilight as you scroll, but prioritize the hover-over hilighting (for that section and the previous section) if the user hovers over a different bubble section"

What changed:
- Map: the settings panel starts hidden on every screen. "☰ Filters" is now a "Map settings" button with a sliders icon, top left. The legend ends with "More map settings ›", which opens the same panel.
- Map: the partner switch reads "Show partnership connections", with the hint "Lines between groups that work directly with one another". The legend key reads "Partnership connections".
- Map: the Accessibility panel ends with "Want to see more accessibility options here?  Let us know", all one link. It opens "Write to the map team" with an "About: Accessibility" tag and an empty box that asks "Which option would help you?".
- About: the timeline runs oldest first (2021 at the top). Each date has its own color along the map's gradient: 2021 green, 2022 blue, 2023–2024 purple, 2024–2025 pink, 2026 red. The card you've scrolled to lights up in its color.
- About: each How to get involved card has its own color (green, blue, purple, pink) for its button and highlight. On both the timeline and these cards, the card under the mouse lights up first; otherwise the one you've scrolled to. This replaces the Dec 2 hover-only rule on desktop.
- About: Aditya Prasad added at the end of Additional contributors, with the fitted line Nathan picked (option 2).

- Nathan, Dec 3: "in the about page numbers, can we get more specific on the events, actions, and projects number?  as well as the number of groups?  can't we just have it auto-update with the actual numbers?" The numbers now count what the map shows: organizations, coalitions, upcoming events, open actions and volunteer roles, and active projects, from the nightly copy and then the live sheet. A leftover last row is centered.
- Nathan, Dec 3: "and for the about page addtl contributors, can we center any boxes at the bottom that don't fit neatly into the 2-3 column grid?" The contributor boxes now wrap in centered rows, so a short last row sits in the middle.
- Nathan, Dec 3, on mockup About 3B (one gradient across the row of numbers): "yes, but the projects, actions, events, and volunteer opportunities should show up as one combined number". Live: About 3B, and one number labelled "events, projects, actions and volunteer roles" (upcoming events + open actions and volunteer roles + active projects). Five numbers in a row on desktop.
- Nathan, Dec 3, mockup picks: "let's combine About 1B + 1C" / "About 2C is best, but is missing a color of our gradient (purple)" / "about 3B" / "4C" / "Team 1A (with hover-over borders for the additional contributors section bubbles)". Live: the "About the map" label in the green-blue-purple-red gradient with a short gradient line under the title; the map sketch keeps its colors and adds purple; section titles stay white; team bio boxes have a thin still gradient border, and contributor boxes show the same border on hover.
- Nathan, Dec 3: "take off the 2021 on the numbers section, and change the 242 subtitle to "events, actions, projects, and volunteer roles"". Four numbers now.
- Nathan, Dec 3: "let's have the timeline colors be reversed in order, and have a plant emoji after "life" (instead of the period)". 2021 red through 2026 green; "The map comes back to life 🌱".
- Nathan, Dec 3: "for the "how to get involved" section, have the order be: Share the Map -> Add or update -> Start a map -> Help co-create".
- Nathan, Dec 3: "and in the about page, let's make sure to include the full map name in full gradient colors". The full name in the About top bar is now bold in the green-blue-purple-red gradient.

## 2026-12-03: Feedback button, settings headings, legend

> "on a smaller view, the feedback button covers up the main FAB-- can we make sure this doesn't happen? can we make the feedback button ~15% smaller? and can we make the feedback button start somewhere that's not directly next to the main FAB?"

> "when you open a group" settings section title is larger and bolder than the parent section title - the settings organization hierarchy should be clear from the font/visual layout.

> "for the legend, we should simplify it - don't need to explain the size on the legend, or explain what an organization. let's hide the gorups that work together from the legend by default (until we have better data on this), and have it show if the user clicks the toggle in the main view settings. speaking of which, the option to show this should have a normal toggle (not checkbox) and doesn't need to say how many lines there are"

> "I think it makes more sense if the legend hide carat points to the left. I'm not sure why, but this seems like better UI style"

What changed:
- Feedback bubble is 48px (was 56px). It starts on the right edge, well above the + button, moves beside the details panel while that is open, steps out of the way of the + wherever it is dragged, and hides while the + menu is open.
- Settings section titles are now the strongest heading (12px bold caps); sub-headings like "When you open a group" are smaller and lighter, in sentence case.
- Legend: no size note, no "what a coalition is" note. The partner-line keys show only while the switch is on (off by default).
- The partner-lines option is a switch with no count. Its name stays "Show groups that work together" until Partners 1 is picked.
- Legend hide button reads "◂ Hide".

- Nathan's About bio now reads exactly as he wrote it on Dec 3: > "Nathan co-created the first version of the map in 2021 while studying at UMass Amherst.  After funding disappeared and the map went offline in 2024, his training at the Monastic Academy for the Preservation of Life on Earth deepened his appreciation of the existential risks we face as a species, and inspired him to help relaunch the map in 2026.  He hopes this website can support our collective efforts to restore balance to our biosphere, and to our culture as a whole."

Waiting on Nathan (mockups: Settings, Partners, Access):
- Settings 1-3: hide the settings panel by default, rename "☰ Filters", and a link at the bottom of the legend ("view more map settings").
- Partners 1: a clearer name for the partner-lines switch ("'show groups that work together' is super unclear, since all the groups already on the map work together already").
- Access 1-2: > "at the bottom of the accessibility settings button, have a clear link for "want to see more accessibility options here?  Let us know" - which will auto-fill a feedback form related to this."

## 2026-12-02: Refresh card (Load 4B)

> "Also, this is used as the default loading screen when loading updates, yes?  So unless it's just shown on the welcome screen, there should be more clear indication of what is loading"

> "Let's push the load 4 lines.  The 1D lines still need revision/review"

When the map reloads itself for newer data, the small card now says what's new ("Adding 2 new events and 1 new group…", or "Updating details for 5 groups…") instead of the welcome line, and skips the counts. If nothing countable changed it says "Updating the map with the latest groups and events…".

Still open: the ten 1D welcome lines need revision and Nathan's review before going live.

## 2026-12-02: Sign-in confirmation (Sign 1A)

> "This is good, but sign out should be just a small text link (maybe even red) and the default colored button should be the button to continue to the map"

After signing in, the panel stays open and says "You're signed in" with a green check, the email and how long it lasts. The main button is "Continue to the map"; Sign out is a small red text link. It no longer explains the + forms ("no need to explain about the + button").

## 2026-12-02: Loading lines and acknowledgement opening

> "2a and 3a are good.  load 1 needs work.  the main thing is that it repeats the same thing on every load, which makes it seem dumb and repetetive.  let's workshop the land acknowledgement later.  elements of 1A are good, but I want it to start with "This map was made in..." (you can update that sentence now)"

What changed:
- Load 2A: counting lines read "Meeting 150 groups…", "Finding 5 events this week…", with the number counting up.
- Load 3A: slow-connection lines are "Getting the latest events and actions…", "Almost there…", "Thanks for waiting. It's worth it."
- The land acknowledgement now opens "This map was made in Natick, Cambridge, and Boston, MA…". The rest is to be workshopped later.

Still open: the first loading line should change from visit to visit (new options in the Doorway mockup).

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

Options are in the Doorway mockup. Load 2A, 3A and Sign 1A are picked; Load 1 and the acknowledgement are still open.

## 2026-12-06: Item detail views

> "let's mock up better detail views for items too-- hover over should show basic info, and clicking it should show detail view (in the pane?  elsewhere?).  clicking it repeatedly shouldn't keep zooming in"

> "and in the item detail pane, when it's an external site, it should say "website" not page (which implies it's a page on the map"

- Item links now say "Event website", "Project website" and "Volunteer website".
- Clicking an item again (or another item) while the map is still at the zoom the last item click chose pans to it without zooming further in.
> "and let's make sure we have more animated transitions when clicking buttons-- esp within the detail pane"

> "esp navigation buttons"

- Hover info, where the detail view opens, and transitions for navigation buttons are in the Itemview mockup (pending).

## 2026-12-06: No more Google Forms for new maps

Asked whether form-building should come out of the sheet script and the forms out of the guide, Nathan said:

> "unless there's a reason to keep them?"

No reason turned up: the map no longer links any Google Form. So "Set up sheet (run once)" no longer builds Google Forms, and the guide doesn't mention them. A sheet that already has them (the MA sheet) keeps them working, and its form menu items stay.

## 2026-12-06: Names on the map (Labels picks)

Nathan's picks in the Improvements mockup:

> "Labels 1A, 2B, 3B (but the full name shows when there's room from zooming in enough), 4C"

- Labels 1A: names sit straight on the map, with no backing pill.
- Labels 2B: where two names would overlap, the bigger group keeps its name (coalitions first). The other name shows as you zoom in.
- Labels 3B: on phones, names are two short lines of about 14 letters, the rest trimmed with "…". The full name shows when there's room from zooming in enough.
- Labels 4C: on phones, groups get a little more room than before (about half of Labels 4B's spread).

Before the picks, on Labels 1B he wrote: "The labels are behind some logos", and then that "the fix on the distancing and other view settings should fix this so the labels don't really overlap on the icons".

## 2026-12-06: Where a group is (Details picks)

Nathan's picks in the Details mockup:

> "let's choose 1A for town groups or groups with specific locations.  regional, statewide, and coalition groups without a specific headquarters or address named should not have a locate on map button"

> "yes to statewide 1C"

- Where 1A: the group's place goes on its own line under the name, then a small "Show on geographic map" link at the end of the line. Only town groups or groups with a specific location get the link. Regional, statewide and coalition groups with no headquarters or address named get none.
- The map has no address field yet, so in the mockup "a specific location" means the group's area names one town, one Boston neighborhood or one campus.
- Statewide 1C: statewide groups show a tiny outline of Massachusetts with the words "All of Massachusetts".

## 2026-12-06: Warning colour

On the "⚠ Needs more information" warning in the Details mockup, Nathan wrote:

> "keep these warnings orange"

- "Needs more information" warnings were pinkish red. In the mockup they're now orange, like the "May be inaccurate or out of date" warnings.

## 2026-12-06: "Website", never "page", for outside links (rule)

On "✓ Listed on the group's own page." in the Details mockup, Nathan wrote:

> "per my previous request, we should use the term website when referring to any external site or link"

- Rule: any text about a site outside the map says "website", never "page", since "page" sounds like a page on the map. This covers labels, buttons, notes and warnings, in mockups and on the live map.
- The mockups now say "✓ Listed on the group's own website." and "Gathered from public websites".

## 2026-12-06: Hover card (Hover 1A)

On Hover 1 in the Details mockup, Nathan wrote:

> "I prefer 1a, but want the last updated to be more subtle like in the coalition hover-over.  we can make the numbers colored according to their type, and also include the item type icon next to the item type.  we should replace the coalition count for reg groups with a more relevant piece of info"

> "let's also include the description"

- Hover 1A: the hover card keeps initials, name, type and place, then shows the group's description (two lines at most).
- "Last updated" moves out of the boxes to a quiet line at the bottom, as on coalition cards.
- The Projects, Events and Actions numbers are in their item type's colour, with the type's icon next to the word.
- Groups no longer show a Coalitions count; volunteer roles take its place (Hover 3B, below). Coalition cards keep their Member groups count.

## 2026-12-06: Group details, no tabs (feedback)

Nathan, on the Details mockup layouts:

> "we need more layout ideas.  clearly the group's website should show up higher in the view priority, as well as the description and even the topics.  I'm wondering if we can try condensing this info in the top part above the item list.  I really don't like breaking the info down into tabs, since the tabs are not at all self-explanatory.  so let's find other ways to display all the info in a way that is truncated enough so it all can fit, and the user can click to see more"

- The website, description and topics go near the top of a group's details, above the item list.
- No tabs: they aren't self-explanatory.
- Info at the top is cut short so it all fits, and tapping shows the rest.
- Which layout is still open (Layout 1 in the Details mockup, now with 1E to 1H; see the next section).

## 2026-12-06: Group details, the top info (feedback)

Nathan, on Layouts 1E, 1F and 1G:

> "we can really condense a lot of info. the social links can be the platform icons instead of full names next to the website (which should be near the top of the detail card, either next to their acronym, location, or between the two)
> the about should definitely be the first thing beneath the basic info at the top... it should be in that basic info section, but be truncated at 3 lines with a see more button. experiment with ways of showing some of the topics and coalition info without adding clutter. this could be condensed/collapsed sections, one line of pills with a +x more button, or other ideas.
> the ideas for those on 1F cut off too much and display too little info. the 1G layout makes it so you can't click into the coalitions or topics, which is bad UX"

- Social media links show as platform icons, next to the website, not as full names.
- The website sits near the top: next to the acronym, next to the location, or between the two (Links 1 in the Details mockup, still open).
- The About is the first thing in the basic info section, cut to 3 lines with a "See more" button.
- Topics and coalitions show without clutter, and every one stays clickable (Pills 1 in the Details mockup, still open).
- Don't cut info so short that it shows too little (Layout 1F).
- Never show topics or coalitions in a way you can't click into (Layout 1G).

## 2026-12-06: Event details (feedback)

Nathan, on an event's details:

> "the event website button should be smaller.  the register on zoom link should take precedence in visual hierarchy, and is currently a pretty good size (you can experiment with making it a pill button or some slightly more prominent design).  for repeating events, let's brainstorm other ways of communicating repeating events, from no repeating indicator (it's implied by the timing wording), to the event icon being the repeating event icon (looks like we need to work on this on the map-- it shows the repeating event icon in addition to the circle, so it obscures the icon), to just a subtle grey word saying repeating event"

- An event's website button is smaller than the "Register on Zoom" link, which comes first in the visual hierarchy.
- How a repeating event shows is still open (Repeat 1 in the Details mockup), and so is how the join link and website look (Event 1).
- On the map, the repeating event arrow is drawn on top of the event bubble and hides the event icon: to be fixed with the Repeat 1 pick.

## 2026-12-06: Hover card, volunteer roles (Hover 3B)

On Hover 3 in the Details mockup (what replaces the Coalitions count on a group's hover card), Nathan wrote:

> "hover 3b"

- Hover 3B: a group's hover card shows how many volunteer roles they list, in the volunteer colour with its icon, where the Coalitions count was. It's left out when they list none.

## 2026-12-07: Pages hint belongs to the tutorial (feedback)

Nathan, on the hint by the pages (navigation) button:

> "the tooltip by the navigation button should be part of the tutorial and not show up automatically. We can mock up simple ways to show the tutorial later."

- The one-time hint by the pages button doesn't show by itself; it's part of the tutorial.
- Ways to show the tutorial are for a later mockup. In the Details mockup the hint is off; the live map still shows it.

## 2026-12-07: Legend opening animation (feedback)

> "In the animation of the legend opening up, it's really good, but the subheader title dots around the groups. Starts off on 2 lines and then goes to 1 line when the box gets wide enough. It should always start on 1 line and just reveal more of itself when the box gets wider."

- While the legend opens or folds, its text stays on one line and the box's edge reveals it.

## 2026-12-07: Group details, topics only at the top (feedback)

> "I don't think it's super relevant to see which coalitions the org is in via detail view, since users can easily see this by hovering over the group, so let's keep that info from the detail pane for now, and just have the topics showing with a topics header and a +n more pill at the end of one line, where the n show on additional lined when clicked"

- Mocked up as Pills 1E in the Details mockup: a "Topics" header over one line of topic pills, ending in "+N more", which opens the rest on more lines. No coalitions in the group details for now.

## 2026-12-09: Faint gray text is #7f8796 (TP-3B)

> "3. Ok" (Nathan, picking TP-3B for Turibius's accessibility fixes, #248)

- `--text-faint` is #7f8796: softer than Turibius's #8b93a1, still 4.5:1 or better on the page, cards and panels (WCAG AA). The old #6b7280 was too faint (3.4–3.8:1).

## 2026-12-09: New groups by email only (TP-2B)

> "I want it to work the very best, so doesn't it make sense to allow ppl to sign up with just email and no Google?"

- Someone not yet on file can add a new group with just a typed email. It waits in Needs Review, and once the team approves it, the group goes on the map and they get a link to confirm their email.

## 2026-12-14: Tutorial mockup feedback (open)

> "the can org zoomed in too much and had too big a border-- the proportions and spacing felt off for the org and planets"

> "tutorial 1a and 1b are showing up the same. we should edit what get's highlighted, since some is definitely self-explanatory-- we should come up with ideas-- like giving the user a list of menu options /tasks for interaction, or going item by item. there should be a skip option for each step"

- When the tutorial opens a group, zoom in less and use a smaller border around it, so the group and its planets keep the map's usual proportions and spacing.
- Tutorial 1A and 1B must look different.
- Skip what's self-explanatory. Ideas to mock up: a list of menu options / tasks the person picks from, or going item by item.
- Every step has a Skip.

> "we should make a simple version and one that's really top-notch quality"

- Next round: two versions of the tutorial, a simple one and a top-notch one.

## Rule: every mockup's source lives in the repo (2026-12-14)

Nathan, after another account couldn't edit the Tutorial mockup: "I thought we were saving these so any account could access and edit?"

- An artifact can only be changed by the account that published it, so the repo is the shared copy. Every mockup's files go in `mockups/<name>/` on a branch with a PR, in the same session it's published, with the artifact link in that folder's README.
- Any account can then republish it from the repo after an edit (as a new artifact if it isn't theirs) and add the new link to the README.
