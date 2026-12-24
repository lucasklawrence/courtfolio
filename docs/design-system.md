# Court Vision — Design System

The full design system (tokens, typography, color palette, iconography, voice, components) lives as a Claude Skill at:

[`.claude/skills/court-vision-design/`](../.claude/skills/court-vision-design/README.md)

When working on visual or copy-related changes, read that bundle first — it's the single source of truth for the brand.

## The pixel-art arena

Since December 2026 the court and its rooms (Locker Room, Rafters, Project Binder, Front Office and the training hall) are drawn as pixel art. The skill bundle predates that. For those surfaces, these rules win over it:

- **Artwork** comes from generated sprite sheets in `public/sprites`, not hand-drawn SVGs. See [`scripts/README.md`](../scripts/README.md#artwork-generators).
- **Lettering** on signs uses Jersey 10 (`components/court/type.ts`). Body text stays in Geist.
- **Motion** is a game loop and CSS sprite steps, not Framer springs. The rooms share a pause control and honor reduced motion.
- **Color** is wider than the brand palette. The night scenes use navy, purple and teal.

The skill bundle still applies to voice and copy, the core palette, and the illustrated Training Facility scenes.

## Quick reference

- **Voice:** first-person, casual, basketball metaphor stitched into engineering language ("Starting 5 Principles", "Tech Stack Lineup", "The Rafters")
- **Core palette:** black + charcoal arena, hardwood brown (`#42210b` / `#5a3015`), spotlight orange (`#ea580c` primary, `#f97316` hover, `#fdba74` soft), banner yellow (`#fde047` / `#facc15`)
- **Type:** Geist Sans (display + body), Geist Mono (eyebrows / taglines), Patrick Hand (hand-marked annotations)
- **Iconography:** hand-illustrated multi-color SVGs + on-brand emoji (🏀 🏟️ 🧳 🎨 📫 🕵️). No Lucide / Heroicons / FontAwesome.
- **Animation:** Framer Motion springs. Banners sway. No bounce, no parallax.

For more detail — content fundamentals, hover/press states, layout, transparency, imagery, cards, every token — see the skill README.

## Invoking the skill

If you're using Claude Code in this repo, run `/court-vision-design` to load the design context interactively.
