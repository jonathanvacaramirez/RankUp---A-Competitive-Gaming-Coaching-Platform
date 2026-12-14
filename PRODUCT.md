# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

RankUp serves competitive players who want to climb the ranks in their game. They need to decide which coach fits their goals and budget before paying for a session.

Coaches are a future audience for tools that help them build their personal brands on RankUp.

## Product Purpose

The first release succeeds when a player can compare coaches, choose the best fit, request a session time, and pay after the coach accepts. Payment confirms the booking.

## Positioning

RankUp aims to help players find a coach while giving coaches a place to grow their own professional identity. How coaches will build their brands on the platform is an open decision.

## Capabilities and Constraints

Players can compare coach specialties, teaching levels, reviews, region, local session times, and hourly rates. Discovery prioritizes the selected region and includes international coaches. The first release will also let coaches submit a listing for one game, subject to staff approval. Submission, review, session requests and checkout still need implementation.

Preserve strict TypeScript across the application. See the [TypeScript decision](documentation/decisions/0001-use-typescript.md).

## Evidence on Hand

The [sample listings](src/data/directory.ts) provide eight examples for development. Treat the names, ranks, and prices as sample data. The [current app](src/App.tsx) shows how players can compare them.

## Product Principles

- Help players judge whether a coach suits their competitive goals.
- Make the coach’s identity and cost clear from comparison through payment.
- Treat a paid booking as the outcome of the player’s first-release journey.
- Give coaches room to develop a recognizable identity as the platform grows.
