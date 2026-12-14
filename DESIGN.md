---
name: RankUp
description: An esports magazine for comparing coaches.
colors:
  ink: "#101114"
  paper: "#ffffff"
  blue: "#183dff"
  hover: "#0927c7"
  fit: "#1433c8"
  muted: "#4d505a"
  line: "#ccd0d8"
  field: "#abb0ba"
  tag: "#f0f1f4"
typography:
  headline: {fontFamily: "Anton, sans-serif", fontSize: "clamp(54px, 6.45vw, 96px)", fontWeight: 400, lineHeight: 1.05, letterSpacing: "-0.022em"}
  name: {fontFamily: "Anton, sans-serif", fontSize: "clamp(34px, 12cqw, 64px)", fontWeight: 400, lineHeight: 1.05, letterSpacing: "-0.022em"}
  section: {fontFamily: "Inter Variable, sans-serif", fontSize: "25px", fontWeight: 780, letterSpacing: "-0.04em"}
  body: {fontFamily: "Inter Variable, sans-serif", fontSize: "16px", fontWeight: 400}
  label: {fontFamily: "Inter Variable, sans-serif", fontSize: "14px", fontWeight: 650}
  action: {fontFamily: "Inter Variable, sans-serif", fontSize: "15px", fontWeight: 700}
rounded:
  tag: "4px"
  control: "5px"
  circle: "50%"
spacing:
  tags: "6px"
  icon: "9px"
  filters: "20px"
  columns: "24px"
  rows: "36px"
components:
  primary: {backgroundColor: "{colors.blue}", textColor: "{colors.paper}", typography: "{typography.action}", rounded: "{rounded.control}", height: "48px", width: "100%"}
  primary-hover: {backgroundColor: "{colors.hover}"}
  profile-link: {backgroundColor: "{colors.blue}", textColor: "{colors.paper}", typography: "{typography.action}", padding: "0 19px", rounded: "{rounded.control}"}
  select: {height: "48px", padding: "0 32px 0 42px", rounded: "{rounded.control}", textColor: "{colors.ink}"}
  specialty: {backgroundColor: "{colors.tag}", padding: "6px 10px", rounded: "{rounded.tag}"}
  bookmark: {size: "40px", rounded: "{rounded.circle}", textColor: "{colors.paper}"}
  bookmark-pressed: {backgroundColor: "{colors.blue}"}
  cover: {textColor: "{colors.paper}", typography: "{typography.name}", padding: "5%"}
  saved: {textColor: "{colors.ink}"}
  reset: {textColor: "{colors.ink}"}
---

# Design System: RankUp

## Overview

**Creative North Star: "Esports magazine"**

Each coach gets a monochrome cover portrait and a name in condensed capitals. The white space beneath each portrait gives players room to compare rates, specialties and session times alongside the shortlist.

**Key Characteristics:**

- Black type on white paper with cobalt accents.
- Faces on the right and names on the lower left.
- Aligned rates and profile links beneath thin rules.

## Colors

Ink carries the headline and facts. Muted gray identifies sample data and time zone context. Use cobalt for actions, selection, the match count and the selected coach. Deepen it on hover. The darker fit blue identifies how a coach matches the player’s goals.

## Typography

Anton sets the featured coach name with a −7° skew. Use upright Inter for shortlist names. Inter Variable handles the wordmark, labels and facts. Use tabular numerals for rates and times. Rates sit at 23px with −0.035em tracking. Card details use 14px type with 1.4 line height.

## Layout

Center the page at 92% width, capped at 1340px. Place the five filters and search action above the shortlist and featured profile. Reserve 37% of the width for the shortlist with a cobalt selection and white text.

- At 1200px and below, wrap filters into three columns and give the shortlist 40%.
- At 930px, hide thumbnails to keep rates readable.
- At 700px, collapse filters behind a summary and switch coaches with a horizontally scrollable row above the featured profile.
- Within a card 390px wide or narrower, stack rank and location and reduce the bookmark to 36px.

## Elevation & Depth

Use flat surfaces and 1px separators. A 40° dark gradient fades to transparent at 62% across the cover to protect white text. The profile dialog sits over a translucent ink backdrop. With motion enabled, the selected profile wipes into view over 320ms and hovering a profile link enlarges its portrait over 400ms.

## Shapes

Keep portrait corners square. Round fields and actions by 5px and specialty tags by 4px. The circular bookmark sits above the name.

## Components

- **Masthead.** Pair the tilted wordmark with a blue double chevron. The saved view turns the bookmark blue and fills it.
- **Filters.** Place a visible label above each native select. Darken the border on hover. At 700px, hide leading field icons. Underline Reset.
- **Actions.** The search button fills its column. The profile link pairs a diagonal arrow with a minimum height of 46px. Use a 3px cobalt focus outline with 4px clearance. Use white focus on the portrait bookmark, which turns cobalt on hover or press.
- **Coach listing.** Overlay reviews beneath the name. Follow with rank, location, specialty tags, fit and local time. Keep missing reviews distinct from zero reviews. A failed roster load shows an alert with a retry action.
- **Profile.** Reuse the cover and price in a native dialog up to 540px wide and 92dvh tall. Add the coaching approach, player ranks and time zone.

## Do's and Don'ts

### Do:

- **Do** keep the lower left of each 2:1 portrait dark enough to read the name.
- **Do** keep the hourly rate visible beside the profile action.

### Don't:

- **Don't** use condensed display type for comparison details.
- **Don't** add shadows or enclosing borders to roster cards.
