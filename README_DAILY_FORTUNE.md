# Morning Dose — Daily Fortune

## Overview

Daily Fortune is an optional interactive topic that starts the morning with a short, uplifting or playful message. Users crack an animated egg to reveal their fortune. The egg represents nourishment for the body, while the message offers nourishment for the mind.

## Changes in this contribution

- Added Daily Fortune to the existing topic deck and Preferences.
- Implemented an egg-cracking interaction using React, TypeScript, SVG and CSS.
- Stored fortunes locally in `morning_dose/src/api/fortune.ts`.
- Selected one fortune per local calendar date using the day number modulo the length of the fortune array. With an unchanged list, the message stays the same on the same date and advances daily when the data is loaded.
- Made Daily Fortune the first card whenever enabled, preserving the relative order of the other topics.
- Retained the option to disable Daily Fortune in Preferences.
- No external API, database or additional dependencies are required for the feature.

## Run locally

From the repository root:

```sh
cd morning_dose
npm ci
npm run dev
```

On Windows PowerShell, use `npm.cmd ci` and `npm.cmd run dev` if script execution is restricted. If the project does not have a package lock, use `npm install` (or `npm.cmd install`) instead of `npm ci`.

## Verification checklist

Both feature patches applied without errors to the cloned repository on the `daily-fortune` branch. The following checks should be completed before merging:

- [ ] Production build succeeds (`npm run build`, or `npm.cmd run build`).
- [ ] Daily Fortune opens first when enabled.
- [ ] Clicking the egg reveals the fortune and animation.
- [ ] Reloading on the same date produces the same message.
- [ ] Disabling Daily Fortune removes it from the deck.
- [ ] Other topics remain accessible and retain their relative order.

The reveal state is temporary: refreshing can allow the user to crack the egg again. An app left open overnight may need to reload its data to show the next day's fortune.

## Scope

This contribution is limited to Daily Fortune. Proposed adaptive navigation, sidebar and Notes improvements are not included.

## AI usage disclosure

OpenAI ChatGPT was used as a generative AI coding assistant during development. I originated and directed the feature concept, egg-themed design, opening-card behavior and revision requirements. ChatGPT generated a substantial portion of the implementation code and initial fortune messages and assisted with technical explanations and preliminary checks. I am responsible for reviewing, understanding, testing and approving the code I submit. Full verification should be completed before merging.

Tool: OpenAI ChatGPT (https://chatgpt.com/), December 2026.
