# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),  
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Ideas that aren't scheduled:

- **Film Room** – Project deep dives (#364)
- **Hall of Strategy** – Architecture write-ups
- **Press Room** – Blog and media entries

From April 2026 the site ships continuously, without version numbers. Entries after 0.2.9 are grouped by month and list what changed for a visitor or for the owner, not every pull request.

## December 2026

### Added
- **Playable home court.** Walk, dribble, cross over and shoot with keyboard, mouse or touch, with rebounds and a saved score. Enter through a new tunnel, and take a guided tour (#557–#563).
- **Pixel-art rooms.** The Front Office, Project Binder, Rafters and Locker Room were redrawn as rooms to walk through, with shared captions, pause and keyboard controls. Zoë has her own animations (#548–#556).
- **Training hall.** New workout stations, plus a refreshed Gym, Weight Room, Combine and settings (#565–#577).
- **Wrapped.** An owner-only year in review at `/wrapped/[year]` with Court Vision, Keynote and Open World skins (#542–#545).
- Correct a logged set in place instead of deleting it (#579).
- See a drop set's plan beside what each session actually ran (#580).
- Snoozed GitHub issues wake themselves up (#539).

### Changed
- A set can record that its reps weren't counted, and the drops of one set count as a single working set in every total (#581, #582).

### Fixed
- Trophy Room tiers keep the measure you picked (#578).

## November 2026

### Added
- **Private events ledger** built from ticket emails (#504, #514).
- Failed scheduled jobs file a GitHub issue and close it on recovery, and successful ones leave a heartbeat (#520).
- A monthly-focus editor in Weight Room settings (#516).
- Import for the Wrapped numbers file (#535).
- Phone-width checks for every public route and for the admin logging flow (#498, #525).

### Changed
- Heatmap details can be reached by touch and keyboard (#495, #515).
- The Today board is readable on a phone and no longer shows expired goals (#494, #517).

### Fixed
- Hydration errors on the contact and Gym pages (#497).
- Input zoom and small tap targets on phones (#496).
- Set-based focuses are scored in sets, and future targets no longer hide the current one (#519).
- Staging failures name the host that didn't answer (#518).

### Security
- Upgraded Next.js to 16.4 and cleared the high-severity dependency alerts (#492, #499, #509).

## August 2026

### Added
- **Workouts.** Build templates, record a live workout, swap movements, and review every session with stats (#402, #406, #411, #419).
- **History from before the app.** Strength sessions from Apple Health (#415) and two years of workouts from Apple Notes (#431, #439).
- **Then and now.** Per-exercise progress with estimated maxes, per-template trends, and a comparison of two training eras (#424, #449, #450).
- Goals can be scheduled to change on a future date (#399).
- All-time range for the History heatmaps (#444) and a view of the training rotation (#442).
- OrangeTheory class formats read from the booking calendar (#458).

### Changed
- The repo is formatted with Prettier and checked in CI (#403).
- Training logic no longer depends on UI components, and its timezone is a parameter (#426, #428, #430).

## July 2026

### Added
- **Weight Room and Gym published** behind their own flags, with no database key in public pages (#346, #347).
- **Trophy Room** achievements (#337), exercise variants (#278), a movement catalog (#382) and workout sessions (#391).
- Two monthly focuses at once, their history, and goal targets that remember when they changed (#287, #363, #365).
- Training-load panel that warns when tendon load ramps too fast (#318).
- **OrangeTheory:** combined charts, trend lines, class types, monthly mileage badges and grade-adjusted pace (#270, #277, #275, #322, #387).
- Heart-rate zones compared between Apple Watch and OrangeTheory (#269).
- Daily Apple Health sync from an iPhone Shortcut (#279).
- **Draft Room live mode,** behind a flag, with spend limits (#300).
- A staging database with a weekly copy of production (#343), and a check that migrations and the database agree (#338).
- Architecture documentation (#281).

### Changed
- Every day boundary is Pacific, from one shared toolkit (#379).
- Upgraded to Next.js 16, TypeScript 6 and Node 24 (#247, #246, #295).

### Fixed
- OrangeTheory classes without a type are no longer hidden (#334).
- A full health import can't overwrite manual weigh-ins (#288).
- The center-court logo and OrangeTheory charts display correctly on phones (#353, #355, #356).

### Security
- Bodyweight and sleep are readable only by the owner (#346).

## June 2026

### Added
- **OrangeTheory import** from class emails, with its own detail view (#252, #263).
- **Draft Room.** A panel of AI judges reviews this site (#240, #253).
- Rotating monthly focus and weights on strength sets (#258, #265).
- Weekly volume and pull-ups-versus-bodyweight charts (#222, #224).
- Backdate sets in Quick Log (#228).
- App-health telemetry (#226, #233).
- A Snap Ads newsletter banner in the Rafters (#237).

### Changed
- Smoother intro, project cards that morph into their detail view, and a smaller animation bundle (#213, #217, #219).

## May 2026

### Added
- **Weight Room.** Daily goals, activity rings, quick logging and history heatmaps (#180, #182, #183, #186).
- **Cardio moved to Supabase** (#157), with per-session pages and heart-rate zones (#166, #169, #170).
- Lifestyle trends such as resting heart rate, sleep and steps (#175, #177).
- Combine results saved behind admin sign-in (#144).
- Illustrated Training Facility scenes, and a stop on the court tour (#194, #198).
- Agent skills for logging workouts and bodyweight in plain language (#204, #205).

### Changed
- SVG artwork is much smaller after optimization (#200).

## April 2026 (after 0.2.9)

### Added
- **Training Facility.** The first Gym and Combine: stair, treadmill and track views, a trading card, sprint races, jump tracking and training load (from #108 to #150).
- Hand-drawn chart kit (#88).
- A basketball 404 page (#97), links between rooms (#116), and richer search and sharing previews (#110).
- The first unit and browser tests (#107, #117), with a coverage gate (#118).

### Changed
- Better accessibility: one heading per page, a skip link, labels and visible focus (#100, #103, #114).
- Reduced-motion preferences are respected (#50).

### Fixed
- Safari hydration mismatch and squeezed scenes on portrait phones (#37, #49).

### Security
- Baseline response headers and dependency fixes (#113, #87).

## [0.2.9] - 2026-04-12

### Changed
- Refactored movement system with a unified `requestAnimationFrame` game loop using delta time for frame-rate-independent movement.
- Springs (`springX`/`springY`) now properly drive the DOM via `style` instead of unused `animate` prop.
- Normalized diagonal keyboard movement so it matches cardinal speed.
- `useCourtResizeClamp` now types `x`/`y` as `MotionValue<number>` instead of `any`.

### Fixed
- Player spawn position was outside court bounds.
- Movement speed varied across different refresh rates (60Hz vs 120Hz).

### Removed
- Unused duplicate `getScaledFloorBounds` function.

## [0.2.8] - 2026-01-18

### Fixed
- Forced tar dependency to >=7.5.3 to address linkpath sanitization issues with hardlinks and symlinks.

## [0.2.7] - 2026-01-12

### Changed
- Refactored static SVG components (logo + contact frames) to external symbol assets rendered via `SvgUse`.

### Fixed
- Forwarded SVG props to locker room SVG wrappers using `SvgUse`.

## [0.2.6] - 2025-12-31

### Added
- React/Next principles guide docs.

### Fixed
- Locker Room: restored jersey tooltip, typed zone IDs, cleaned stray mojibake, and removed debug logs.
- Accessibility: locker zones now support keyboard activation and aria-labels from tooltips.
- Banners/Projects pages: fixed dynamic import/serialization issues and cleaned banner copy.

### Changed
- Converted shared layout wrappers to server components where possible; dynamic imports for heavy client bundles (binder, banners).

## [0.2.5] - 2025-12-30

### Fixed
- Fixed security vulnerability.

### Changed
- Updated fifth locker room to represent Snapchat.

## [0.2.3] - 2025-07-19

### Added
- More Banners to rafters
- OCR and R-Learning Snake Projects

### Fixed
- Fixed blur on project cards on hover due to gpu acceleration with motion div
- Words around court logo overlapped to look like there was a typo
- Laptop and Canoga clickable areas in locker room

### Changed
- Updated resume, lead engineer instead of acting lead
- Updated contact page to match /in/ for LinkedIn links

## [0.2.2] - 2025-07-13

### Fixed
- Fixed pinch to zoom on mobile for locker room and contact page

## [0.2.1] - 2025-07-12

### Fixed
- Fixed pinch to zoom on mobile for home page during tutorial and during free roam

## [0.2.0] - 2025-07-07

### Changed
- Project page is now binder with trading cards for high level overview
- Update tour and entry point button to reflect change

## [0.1.3] – 2025-07-07

### Changed
- Changed button layout for navigating to new zones based on feedback
- Changed location of contact me section, make navigating to front office stand out more
- Updated tour to match changed layout

## [0.1.2] – 2025-07-06
### Fixed
- Readme cleanup

---

## [0.1.1] – 2025-07-06
### Fixed
- Restored correct layout sizing and `className` syntax in `CourtContainer.tsx`
- Ensured correct mobile scaling using `svh` and working `isLandscape` fallback

---

## [0.1.0] – 2025-07-06

### Added
- Full-court SVG layout with interactive zone navigation
- Mobile + desktop layout, orientation-aware with zoom/pan support

#### Intro Experience
- `TunnelHero` animated intro with CTA
- `CourtTutorialSprite`: guided tour with highlights and speech bubbles

#### Locker Room
- Stylized SVG locker wall with themed categories:
  - Hoops
  - Personal
  - Wildcard
  - Canoga
  - Next Team

#### Front Office (Contact Page)
- Scouting-room metaphor with:
  - Scouting report and "shot range" skills list
  - Resume download clipboard
  - Email and LinkedIn contact
  - Framed jersey and LA skyline artwork

#### Banner Wall ("The Rafters")
- Achievement zones for:
  - Tech
  - Personal
  - Basketball
