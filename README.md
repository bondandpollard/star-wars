# Star Wars — BBC BASIC restoration

A browser recreation of Ian Bond's original Acorn Electron game, dated **25 June 1986**, written when he was 17. The original BBC BASIC listing is preserved byte-for-byte in `BASIC/starwars_iab.bas`.

**Dedicated to Alan and Pamela Bond**, who gave Ian an Acorn Electron for Christmas in 1983 and inspired a lifelong interest in programming.

## Licence

Copyright (c) 1986 Ian Bond — original BBC BASIC game.
Copyright (c) 2026 Bond & Pollard Ltd — modern browser implementation.

Released under the MIT Licence. See [LICENSE](LICENSE) for details.

The licence applies to the original software and its restoration,
not to any third-party Star Wars intellectual property.

## Credits

Original game: Ian Bond (1986). Browser restoration: Ian Bond, with AI-assisted software development (2026). Independent, unofficial retro programming project; not an official Star Wars product. The project does not include third-party film artwork or audio.

## Software recovery

The original BBC BASIC program was recovered from audio
cassette by converting the recording to WAV, converting
the WAV file to UEF and extracting the BASIC source code
using an emulator.

The original recordings, UEF files and recovered source
code are preserved in the
[BBC BASIC archive](https://github.com/bondandpollard/bbc-basic).

The recovery process is documented in
[Acorn Software Recovery and Preservation](https://github.com/bondandpollard/bbc-basic/blob/HEAD/RECOVERY.md).

## Play Online

**[Play Star Wars — Original Restoration](https://bondandpollard.github.io/star-wars/web/)**

Select **Start game** to begin. The game runs directly in your browser on a desktop computer or mobile device, with keyboard or on-screen touch controls. No installation or emulator is required. Sound starts after user interaction and can be muted using the **Sound: On/Off** button.

The online version uses GitHub Pages for this repository.

## Run locally

Clone the repository or download and extract the complete source archive using **Code → Download ZIP** on GitHub.

```sh
git clone https://github.com/bondandpollard/star-wars.git
cd star-wars
```

Open `web/index.html` in a modern browser (on Windows, double-click the file in File Explorer) and select **Start game**. Keep the repository directory structure intact so that the stylesheet in `web/css/` and all JavaScript modules in `web/js/` can be loaded. No web server, external libraries or emulator is required. Node.js is needed only to run the automated regression tests, not to play the game.

## Controls

| Action | Original keyboard | Alternative |
| --- | --- | --- |
| Move sight left | Z | Left arrow |
| Move sight right | X | Right arrow |
| Move sight down | ] | Down arrow |
| Move sight up | / | Up arrow |
| Fire | Space | Touch FIRE button |
| Pause / resume | — | P or Pause button |

Touch devices have an eight-direction pad and a separate FIRE button. Movement and firing can be held simultaneously. The game pauses if the browser loses focus. Restart starts a fresh mission. **Sound: On/Off** toggles the synthesised effects; sound is enabled by default after pressing Start game.

## Mission

1. Leave the launch bay and travel through hyperspace.
2. Align the sight with each of ten enemy spacecraft and fire.
3. Watch the approach, scripted trench run and explosion.
4. Return through hyperspace.
5. Align the sight with the final cyan object. Firing is not required for this interception.
6. Return to the bay.

## Restoration approach

The engine preserves the original BBC graphics units, 64-unit horizontal and 32-unit vertical movement, nine VDU bitmap characters, random starting positions, random movement, exact-coordinate hit detection and mission sequence. The renderer reconstructs the 160 × 256 MODE 2 indexed pixel display, drawing the cockpit, polygonal objects, stars, laser flashes and sprites with pixel operations and XOR compositing. It displays the result at a 4:3 aspect ratio.

This is a functional restoration, not an Acorn emulator or cycle-exact recreation. Browser animation timings are provisional (60 ms per game tick; the original used machine-dependent loops and palette switching). Polygon rasterisation, flashing timing and cockpit lettering are approximations. The launch and hyperspace sequences are shorter than the recorded emulator footage. The external status, pause, restart, arrow-key and touch controls are browser additions. The original message procedure is not invoked in the BASIC listing, so no messages are inserted into the original cockpit display.

As in the original, the L/S/E instruments are static, enemy fire is visual only, and there is no score or interactive trench run. The recovered BASIC listing contains no SOUND or ENVELOPE commands. The original unbounded enemy movement and off-grid sight limits have been corrected in v0.2. Both the enemy and the final interception object stay within X = 0–1216 and Y = 32–640 in BBC graphics units, and the sight uses the same 64 × 32 movement grid. A move beyond an edge is blocked. All targets remain within the viewing window and can be aligned with the sight; sight arms may be clipped at the edges. The original BASIC listing is unchanged.

Version 0.3 adds five original synthesised sound effects: separate player and enemy lasers, enemy destruction, hyperspace entry (outbound and return), and target destruction after the trench run. These are browser additions using the Web Audio API, not recovered audio or film sound effects. A mute control is available, repeated laser sounds are rate-limited, and pausing, restarting or losing focus cancels active sounds. Audio is optional and the game can run silently if unavailable. The original BASIC source, game graphics, mission timing and gameplay rules are unchanged.

The enhanced game is a separate future development; no enhancements to combat, graphics or mission rules beyond the boundary corrections are included here.

## Repository structure

```text
BASIC/starwars_iab.bas            Original recovered source
web/index.html                   Browser entry point
web/css/star-wars.css            Responsive layout
web/js/touch-controls.js         Reusable pointer-input module from Asteroid
web/js/star-wars-engine.js       Game state, movement and mission sequencing
web/js/star-wars-audio.js        Synthesised effects and mute handling
web/js/star-wars.js              MODE 2 rendering and browser input
test/test_star_wars.js          Game-engine and original sprite tests
test/test_touch_controls.js     Shared touch-control tests
test/test_star_wars_audio.js    Audio scheduling and mute tests
README.md                        Documentation
```

## Testing

From the repository root, using Node.js:

```sh
node --test test/test_star_wars.js test/test_touch_controls.js test/test_star_wars_audio.js
```

v0.3 regression results: **30/30 passed** (20 game tests, 6 reusable touch-control tests and 4 audio tests), also confirmed on Windows by Ian Bond. Audio event dispatch and scheduling are tested using a mock AudioContext; actual sound quality, volume and mobile audio behaviour require browser play testing. The suite checks the actual original sprite bytes, movement, target and sight bounds, corner reachability, hit rules, ten-enemy sequence, scripted stages, final interception and restart. Earlier Chromium smoke tests of an embedded copy confirmed launch into battle, pause/resume and mobile layout without runtime errors; direct local-file navigation was blocked in the test environment. Desktop play testing received positive feedback from the original author. Complete mission play-through, full emulator comparison and physical mobile acceptance have not been separately recorded.

