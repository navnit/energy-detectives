# Steps that look tappable, and a link to every step: design

## Why

A teacher at the projector wanted step 3 and pressed Next through steps 1 and 2 to reach it. Tapping a step at the top already opens it in all twelve activities (checked in Chrome), but the steps are drawn as flat outlined pills, which read as a progress bar, not as buttons. Every other button in the app has a raised edge.

Teachers also plan lessons around one part of an activity ("today: missing links"), so each part should be reachable directly.

## Approaches

1. Make the steps look like buttons. **Chosen.**
2. Give every step its own address, with a list of them for grown-ups. **Chosen, with 1.**
3. Have the guide say once that steps can be tapped. Not chosen: one more spoken line, easy to miss.
4. Split the activities into more library cards. Not chosen: most steps build on the one before, several would be one or two rounds, and it adds choice to the library without fixing the real problem.

## What changes

**Steps look like buttons** (`src/ui/StepPills.tsx`, `.pill` in `src/styles/activity.css`). White fill, ink border and the same 4 px bottom edge as the other chunky buttons; pressing sinks it 2 px. The current step stays filled ink. A step the child has not been to yet keeps its lighter text, so "been here" still reads at a glance. No layout change: the edge is a shadow, and the row must still fit the 1024 header in every activity (a play-through check).

**An address for every step.** `#/<activity>/<step>`, using each activity's step ids:

| Activity | Steps |
|---|---|
| evidence, kitchen | try, find, say |
| scan | scan, name, all |
| sort | release, sort |
| ramp | predict, test, lens, explain (`#/ramp/demo` stays as it is) |
| launcher | launch, lens, explain |
| windup | wind, lens, explain |
| torch | shine, lens, explain |
| fuel | fuel, lens, explain |
| follow | moving, heating, carried, new |
| shift | machine, main, which |
| chain | build, gap, fix, branch |

Opening a step address is the same as opening the activity and tapping that step: it opens on that step's first round not yet solved, and the guide says that step's first line (not "Welcome back"). Progress saves as usual. An unknown step opens the activity at its usual start; an unknown activity is still the library.

**Lesson links** (`#/lessons`): a page for grown-ups, opened from the Grown-ups panel. It lists every level, each activity under it, and each activity's steps as links, in the library's order. It has a back link to the library. It is not linked from anywhere a child taps.

## Calls I made

- Tapping a step inside an activity does not change the address. Changing it would reopen the activity on every tap; the lesson links page is where a teacher gets the address.
- Following a step link while already in that activity reopens the activity on that step.
- Lesson links open in normal mode and save to whoever is the current student, like the library does. The ramp's teacher demo stays in the Grown-ups panel.
- Rounds within a step still go in order.

## Checks

Unit tests for parsing step addresses (known, unknown, ramp demo) and for each activity opening on a given step. Play-through: every step of every activity opens from its address with the right line; the lesson links page fits, its links are 44 px targets and work from the keyboard; the header still fits in every activity.
