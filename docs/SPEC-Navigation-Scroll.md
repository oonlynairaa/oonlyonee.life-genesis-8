# SPEC — Navigation Scroll Feel

The module navigation selector is a single precision-engineered mechanical system with a
continuous physical state. The user directly manipulates a weighted selector in real time.
Scroll behaviour is a **named, versioned profile** (Settings → Navigation → Scroll feel), so
a tuned feel is preserved rather than lost to the next change. Implemented in `App.tsx` (the
nav wheel controller branches on the active feel); the setting lives in `src/lib/scrollFeel.ts`.

At every frame the selector, the floating card, the active module and the visual position are
derived from ONE source of truth (`scrollPos`, a fractional module index). No element is ever
ahead of or behind another.

---

## Version One — "coin flick" (target + √-deceleration)

A flick across a smooth table. A single notch commits exactly one module; scrolling more than
one module engages momentum that projects the target **further the faster you scroll**, and the
glide then decelerates — gently, deterministically — to rest on a module.

- Deceleration model: `speed ∝ √(distance-to-target)` → constant deceleration (a coin under
  friction). Fastest the instant the flick lands, easing to zero in finite time. Never speeds up.
- Momentum is gated by modules already moved in the gesture: the first module of any gesture is
  an exact `+1`; only a gesture that has moved more than one module projects further.
- Always lands exactly on a module. No rollback, no stopping between modules, no overshoot.
- Navigation Response Steepness is frozen (does not affect this profile).

---

## Version Two — "continuous momentum interruption" (velocity physics)  *(default)*

> Replace the opposite-direction behaviour with a true continuous motion model. The selector is
> never a sequence of separate animations — it is a single continuous physical system whose state
> (position, velocity, acceleration, momentum, direction) is constantly evolving.

### Model

The selector is one continuous body with a live `position` (`scrollPos`) and `velocity`
(`scrollVel`). A notch adds velocity in its direction (impulse), capped at `V2_VMAX`. While
driving, velocity decays under exponential friction (a flick coasts ≈ `vel / V2_FRICTION`
modules). When the drive is spent (and input has paused) it hands off to a **critically-damped
settle** that pulls to the nearest module and lands exactly on it (with a crossing guard so it
can never overshoot).

### Opposite-direction interruption

While the selector is moving / carrying momentum, a single scroll notch in the opposite direction
must, **on the exact frame it is received**:

- Cancel all momentum (`velocity → 0`) and freeze the selector at its exact visual position.
- Not overshoot, not roll back, not complete the previous motion, not continue to a previous
  target, not wait for any animation to finish.

Implemented as: an opposite notch (`dir ≠ active drive`) sets `scrollVel = 0` and `intent = 0`
immediately — the freeze is instantaneous; the settle phase then brings it to the nearest module.

### If no further opposite input

The selector settles deterministically from that exact interrupted position onto the **nearest
valid module** (critically-damped, physical rest). The card settles with it; the final selected
module always matches the final visual position.

### If additional opposite input before settling

Motion **resumes immediately from the exact interrupted-frame position** in the new direction —
never restarting from a previous module, target, or a new animation. Because the interrupt left
`intent = 0` (settling), the next opposite notch simply DRIVEs from the current point, applying
momentum/friction/damping for the new direction. It is treated as one continuous interaction.

### State (every frame)

`position`, `velocity`, `acceleration` (impulse + friction + settle spring), `momentum`,
`direction` (`intent`). Direction change **modifies** the existing motion; it never terminates
one animation and creates another.

### Acceptance criteria

- [x] A single opposite notch immediately interrupts all current motion, on the exact frame.
- [x] The selector freezes at its exact current visual position.
- [x] With no further input it settles onto the nearest valid module.
- [x] Additional opposite input before settling resumes from the exact frozen point in the new direction.
- [x] Never restarts from a previous module or target.
- [x] No rollback, no overshoot, no discontinuities, no visual jumping, no desynchronisation.

### Constants (`App.tsx`)

`V2_IMPULSE` 6.0 · `V2_VMAX` 34 · `V2_FRICTION` 6.0 · `V2_SPRING` 90 (critically damped) ·
`V2_SETTLE_VEL` 0.6.

### Verification

A deterministic simulation of the exact model confirms: single notch → 1 module; fast flick →
several, landing exactly; one opposite notch freezes (`vel 6.62 → 0`) and settles to the nearest
module; a second opposite notch drives reverse from the frozen point; rapid F/R hairpins always
land on a valid module.

---

*This is a living document — update it alongside any change to the scroll model.*
