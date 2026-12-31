# AI video production playbook

Apply this checklist to new AI-generated shots. Skip unnecessary steps when editing existing footage. CutFlow coordinates and edits media; generation can be performed by a user-selected, authorized local or hosted provider. Never assume a provider supports a control mode, a particular resolution, or free generation.

## Pre-production gates

- [ ] Approve the concept, audience, duration, aspect ratio, visual style, motion, audio, and budget.
- [ ] Assign stable IDs and approve reference cards for important characters, wardrobe, props, vehicles, and environments.
- [ ] Map the storyboard to shot timing, action, camera, continuity, and transitions.
- [ ] When motion or spatial relationships are complex, review a rough Blender previs.
- [ ] Confirm the generator's supported input types, output duration, native frame rate, resolution, access, cost and limits. Obtain permission for the chosen materials and provider.
- [ ] Approve a keyframe and test the hardest shot before generating the rest.

For ordinary media editing, use only the relevant gates. Never invent missing real-world views as facts.

## Reference bible

| Asset | Views to collect when changing camera angle | Continuity details |
| --- | --- | --- |
| Human | Front, profile, both three-quarter angles, full body and rear if needed | Identity, age, body shape, hair, expressions |
| Wardrobe | Front, back, sides, close-ups | Cut, pattern, fabric, colours, accessories, shoes |
| Animal | Front, back, sides, three-quarter, stance | Anatomy, fur, scale, eyes, paws, tail |
| Vehicle or prop | Front, rear, both sides, three-quarter, top if needed | Geometry, dimensions, materials, colours |
| Vehicle cabin or interior | Multiple viewpoints, details, diagram or cross-section when needed | Layout, seats, doors, controls, openings, lighting |
| Environment | Wide shot, panorama, reverse angle, key details | Landmarks, layout, horizon, weather, lighting and time |

Assign IDs like CHAR-01, COSTUME-01, PROP-01 and LOC-01. Use consistent filenames and versions; each shot refers to approved IDs. Obtain real reference views where fidelity matters. Generated unseen views are hypotheses; approve them separately or constrain the shot to known angles. Cross-sections are planning references, not necessarily final imagery. Do not mix identities or silently change clothing, object geometry or the environment. Keep personal media out of Git.

## Shot design and Blender previs

Map each shot's start/end, action order, framing, point of view, camera height, lens/FOV, trajectories, key poses, contact, gaze, weight transfer, inertia and reactions. Rough models and camera animation matter more than detailed textures at this stage. Check for accidental stops, abrupt turns, intersection with geometry, implausible contact and inconsistent scale at normal playback speed. Add eased acceleration and deceleration as appropriate. For a continuous route, preserve camera orientation, forward motion and physical doorways through transitions. Apply subtle shake only after the main path is sound.

### Colour-coded blocking for continuous routes

Use simple, distinct flat colours as identifiers for spatial zones and important objects, not as the final palette. Link each zone to an approved photo and a time/visibility interval.

| Zone | Proxy colour | Interval | Reference | Continuity |
| --- | --- | --- | --- | --- |
| LOC-01 | Yellow | 0–3s | LOC-01-front.png | Warm light, forward |
| LOC-02 | Blue | 3–6s | LOC-02-wide.png | Cool light, turning |
| LOC-03 | Green | 6–10s | LOC-03-exit.png | Daylight, exit |

This is a fictional example. Photographs supply visual appearance; proxy colours supply correspondence. Keep the geometry simple so the generator does not reproduce an unintended low-detail environment. At boundaries, reveal the next zone through a physical opening while part of the previous zone remains visible. Maintain camera motion, orientation, object positions, physical interactions and lighting continuity. Check frames before, during and after transitions. Test the hardest boundary separately.

Export motion guides, pose/depth controls or first/last frames only when the selected generator supports those inputs. Image-to-video alone does not guarantee that a Blender animation will be reproduced. A simple shot may only need a reference image and motion prompt.

## Shot contract (copy into each project)

- Shot ID, timing, duration, narrative purpose:
- Reference IDs and exact filenames (character, costume, prop, location):
- Start/end poses or reference frames, where supported:
- Camera, lens, composition, light, path:
- Ordered action, gestures, physics, contacts and reactions:
- What must remain consistent; undesirable changes:
- Provider and input mode, native FPS/resolution, budget and attempt limit:
- Transition to/from adjacent shots, sound and effects:
- Acceptance criteria:
- Result filename/version, actual native FPS/duration, observed action, status (draft/approved/rejected), notes:

## Generation

Test a short difficult shot first. Where available, review a draft before paying for finalization and inspect whether the upgraded clip retains the approved details. Use precise chronological actions instead of vague visual adjectives. Confirm filenames in the prompt match the attached files. Do not claim deterministic repeats unless the provider supports them.

If two attempts fail the same acceptance criterion, change the approach instead of retrying blindly: simplify blocking, split the shot, refine references, or choose another authorized provider. For complex contact, an establishing shot, action detail and reaction can work as a sequence when cuts are acceptable. A montage that implies a handoff is not a continuous physical handoff; report that distinction. Do not substitute animated stills for character motion.

## Edit, quality review and retrospective

Store generative clips separately from originals in `05-assets/generated/` and version the files. Record native metadata and actual motion before accepting a clip. Remotion/FFmpeg handle editorial timing and export; HyperFrames/GSAP handle optional graphics. Use permitted or original audio and synchronise sound effects to motion. Interpolation can improve perceived cadence but cannot repair identity, anatomy, physical contact or missing detail. Do not describe interpolated 60 FPS as native 60 FPS.

Inspect each shot at native speed; check identity, wardrobe, environment, action, camera movement, temporal artifacts and continuity. Watch the complete edited video, verify duration, geometry, codec, audio, captions, transitions and playback. Deliver the actual export and an editable source, not a proof of concept disguised as a final film.

After delivery, record what worked, what failed, observed cost/time, suspected cause, changed workflow, and its validation. Preserve accepted assets and reuse them. Update common rules only for repeatable lessons; keep private project-specific references and account data outside the public repository.
