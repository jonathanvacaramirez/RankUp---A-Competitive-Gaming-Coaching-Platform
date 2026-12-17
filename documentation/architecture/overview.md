# RankUp architecture

[Project home](../../README.md) · [TypeScript guide](../development/typescript.md)

RankUp loads published coach listings from Supabase REST. See the [local setup](../../supabase/README.md).

## How a listing reaches the page

1. [index.html](../../index.html) provides the root element and loads [main.tsx](../../src/main.tsx), which checks for that element and mounts the app in React Strict Mode.
2. [App.tsx](../../src/App.tsx) loads the [validated directory](../../src/data/loadDirectory.ts) from PostgreSQL. The [matching logic](../../src/data/coaches.ts) selects the game, prioritizes the player’s region and then scores goal and rank fit equally. Saved coach IDs persist in local storage. Opening a profile keeps the results mounted so Back restores the player’s place. React uses the coach ID as the list key.
3. [CoachListingCard.tsx](../../src/components/CoachListingCard.tsx) receives one coach through its required prop and formats the numeric rate with a dollar sign and an hourly suffix. [App.css](../../src/App.css) controls the layout and card styling.

## Changing a listing

Edit a local listing in PostgreSQL and reload to see the change. Edit the card to change how every listing appears. If you add a visible field, update the shared interface, sample records, card, and [rendering tests](../../src/coaches.test.tsx) together.

The tests check ID uniqueness and the text of each rendered card. For layout changes, also inspect the grid in a browser.
