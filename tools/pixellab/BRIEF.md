# PixelLab production brief — 龍門雙奕・天機行 characters (generation only, no game code)

Source of truth: `tools/pixellab/spec.json` → `characters` (95: party 5, villain 8, grunt 11, beast 2, npc 69; entries with
`reuse_sprite_of` need no new character, only their extra anims on that sprite). Record every result in
`tools/pixellab/manifest.json` → `entries[<spec id>] = {character: <pixellab id>, anims{<spec anim>: <pixellab animation name>}}`.
Write the manifest after every few characters so work survives interruption. Backgrounds are NOT in scope.

## Create
`create_character(mode="v3", size=48, view="low top-down", outline="selective outline", detail="high detail", description=<spec description>,
name=<spec name>)`. Beasts: body type quadruped / template "dog" per the spec. Check the result looks like the description
(hair, headwear, colours, weapon); recreate once if clearly wrong.

## Animate — direction EAST only (the game mirrors for the other side)
- npc: `idle` and `walk` with templates (e.g. breathing-idle / walking-8-frames, or fight-stance-idle for fighters).
- fighters (party, villain, grunt): idle = fight-stance-idle-8-frames template, run = running template, then v3 custom
  (`animate_character(mode="v3", directions=["east"], animation_name=<spec anim>)`) for attack, defend, hurt, ko, cast (party),
  jump/climb if listed, and each `special_<n>` using its spec `action`.
  Prefix every v3 prompt: "side view, body stays turned to the right in profile the entire time: ".
  defend = braces with weapon raised to block; hurt = recoils from a hit; ko = staggers and collapses to the ground and lies still.
- beasts: idle, run, attack (bite lunge), hurt, ko.
- QC each character with `pixelart_workbench join character:<id>:east:<anim> ... --as rows`. Redo once (new name `<anim>x`, record the
  mapping) only if it turns to face the camera, loses the weapon/look, or melts.

## Rules
- At most 8 of your own jobs in flight (another agent shares the account's 20 slots). On "slots full", wait_for_jobs then retry.
- Never delete characters. Never touch game code or other folders.
- On a transient tool/classifier error retry once; if it persists, save the manifest and stop with a report.
- Order: party → villains → grunts → beasts → named NPCs → townsfolk.
- Final report (≤300 words): counts done per kind, anything missing or weak, gens used (get_balance before/after).
