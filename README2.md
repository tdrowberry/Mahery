# Mahery Complete Animated Library v1

This package contains animated versions of every completed Mahery character and effect strip.

## Project layout

- `public/art/animations/`: optimized WebP clips, no longer loaded by the game.
- `reference-art/animation-library/`: the complete source library, including GIF previews and six individual PNG frames per animation. `npm run art` builds the battle poses in `public/art/fighters/` from these frames.
- `tools/art/roster.mjs`, `poses.mjs`: which frames each pose comes from.

Inside the source library:

- `hero-hybrids/`: all hero character attacks and character-only casting motions, plus shared magic overlays.
- `companion-animals/`: all natural companion attacks.
- `humanoid-enemies/`: all left-facing humanoid enemy attacks and character-only casting motions.
- `enemy-animals/`: all left-facing natural enemy attacks reserved for future natural-enemy encounters.

Each category contains:

- `animated-webp/`: recommended transparent animated previews with better color and edge quality.
- `animated-gif/`: convenient transparent previews with broad compatibility.
- `individual-frames/`: six transparent PNG frames per animation for game-engine import.

The source animations loop for previewing. In combat the stage (`src/stage/`) moves between poses itself, with anticipation, a fast strike, an impact hold, and recovery.
