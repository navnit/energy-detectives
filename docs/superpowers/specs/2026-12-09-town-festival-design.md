# Level 8, The Town Festival: design

## Why

The concept's final challenge: "The player must help prepare a town festival by providing lighting, music and moving equipment. The challenges require choosing suitable sources, arranging devices, identifying transformations and accounting for additional outputs." The festival is open like every other mission and recommended last. Completing it gives the title **Energy Detective** and a summary of the discoveries made.

## The activity

One activity, "The Town Festival" (route `#/festival`, saved under `festival`), after Spark Town in Level 8. An evening on the town green: the sun has set, the moon is up, the flags hang still, and the town hall stands at one side. Four steps:

1. **Lights**, a string of lights across the green, far from the hall.
2. **Music**, a little stage beside the hall, with a speaker.
3. **Ride**, a roundabout the detective pushes.
4. **Festival**, the whole green. Once all three are ready, Start the festival runs them all together for a few seconds, then the case closes with the title and the summary.

Each of the first three steps has the same three parts, always in this order, each appearing only once the one before is done:

- **Choose the energy source** (Level 8): three choices, then Try it. A wrong source does not run, and its reason is shown where it is and said by the guide. The right one runs for about two seconds.
- **What comes out? Pick every one** (Levels 5 and 7): four energy tiles to toggle, then Check. The wanted output and the additional ones are all needed, and each can be seen or heard in the picture (wavy warming lines are drawn while it runs). A wrong tile is marked where it is; a missing one gets a hint pointing at where to look. The right line names the job and acknowledges the extra output.
- **Which chain shows how?** (Level 6): three chains, tapped and checked at once: the right one, the same tiles in the wrong order, and one with a wrong tile. The order of the three changes from station to station.

| Station | Sources (right first) | Wrong source, why | Comes out | Chain |
|---|---|---|---|---|
| Lights | Battery | Wall socket: no wire reaches the green. Wind turbine: the flags hang still, no wind tonight. | Light, Thermal (not Sound, Kinetic) | Chemical, Electrical, Light |
| Music | Wall socket (the stage is beside the hall) | Solar panel: the sun has set. Stretched spring: it pushes for a moment, the music plays all evening. | Sound, Thermal (not Light, Kinetic) | Electrical, Sound |
| Ride | Your push (food you ate) | Battery: the roundabout has no motor. Solar panel: the sun has set. | Kinetic, Sound, Thermal (not Light) | Chemical, Kinetic |

A station is ready when its chain is right. The case closes when all three are ready and the festival has been started.

## The ending

The case-closed panel shows "Energy Detective" and "What you found out", one fixed finding per level (eight lines). A level where the child has closed at least one case gets a tick; ticks are visual only. The guide says one fixed line. The title never depends on other activities: a teacher can open `#/festival` alone.

## Calls made without asking

- Transfer or change is not asked again: Level 5 does that, and here the chain shows each change of form.
- "Arranging devices" is read as choosing a source and reading the chain from source to output. No dragging.
- Progress saved: stations ready, completed and clean. A station left half-way starts again from its source.
- Sounds: a click as the lights come on, music from the speaker, a creak as the roundabout turns; all three together at the start of the festival.
