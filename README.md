# CalcXG

CalcXG is a small, client-side scientific calculator built with React and Math.js. It takes input from the keypad or keyboard and needs no account or API credentials.

[Open the Netlify site](https://calcxg.netlify.app/) (the public build may lag the source).

## Showcase

| Scientific console on desktop | Basic keypad and history on mobile |
| --- | --- |
| ![CalcXG’s desktop scientific keypad, degree mode, and history of three example calculations](docs/screenshots/desktop-scientific.webp) | ![CalcXG’s mobile basic keypad above the saved calculations list](docs/screenshots/mobile-history.webp) |

## Try it

- On the keypad, enter `12 + 3` and press **=**. Backspace edits the displayed answer; an operator continues from it, and a digit starts a new calculation.
- Switch between **Basic** and **Scientific**. Scientific adds parentheses, powers, roots, logarithms, constants, and a DEG/RAD angle switch for trigonometry. Try `√(81)` or `(2+3)^2`.
- **±** reverses the current operand’s sign. **%** divides that operand by 100. For example, `20 × 5%` is `1`; `50 + 10%` is `50.1`, not `55`.
- The physical keyboard accepts numbers, arithmetic, parentheses, and percent. Use **Enter** or **=** to solve, **Backspace** to edit, and **Esc** to clear. **Tab** moves between controls.
- **History** keeps the last 12 successful calculations on this device. Select an entry to recall its result, or clear the list. The angle preference also stays on this device; calculating still works if local storage is unavailable.
- Use **Copy result** to put a solved value on your clipboard as plain text.

CalcXG handles finite, real-valued results and displays ordinary results as plain decimal (including exact safe integers below 10¹⁵), reserving scientific notation for very large or tiny results. Fractional results retain up to 14 significant digits. It reports invalid expressions and undefined results (including invalid intermediate terms) inline without clearing the entry. A chained calculation displays **Ans** to distinguish the prior answer from new typed input: if the previous answer was −2, `Ans^2` is 4 while directly typing `-2^2` is −4. Chaining and recalling newer history entries retain the underlying double-precision answer; the visible answer and clipboard use the same readable decimal or scientific formatting. Existing history is reformatted without discarding valid stored full-precision answers; older entries without that value keep the precision of their saved result. CalcXG rejects plain integers beyond the safe integer range, unsafe integer exponents, and a nonzero value that underflows to zero in supported operations. Scientific notation is approximate. Only explicitly listed math operations and functions are evaluated.

## Work on it locally

```sh
npm ci
npm start
npm test
npm run build
```

Use Node 24 LTS. Vite writes the production app to `build/`, the Netlify publish directory. Run `npm run preview` after building to try the production app, including its offline cache.

Tests cover evaluator behavior, editing after a result, error recovery, keypad and keyboard interaction, history recall and clearing, persistence, and both angle modes.


On touch screens, swipe an unfinished expression left or right to remove its last entry. Taps, vertical page swipes, pinch zoom and finished-result selection/copy keep their native behavior. The regular Backspace key remains available.

Self-hosted OFL Saira Semi Condensed and JetBrains Mono give the console distinctive instrument typography. The discrete sun/moon theme control survives reload, and both WOFF2 families are precached for offline use.

### Safe offline updates

Open **Updates → Check for updates**. The first installation from the older Workbox release requires normal close-and-reopen once; it cannot safely keep older unguarded history writers active. After the compatible release is installed, a verified **Force update** can activate a compatible successor and reload just the chosen calculator window, preserving other open windows' exact older offline assets and current expressions. Finish or copy an unfinished expression and resolve saved-history warnings before proceeding. Older open windows remain usable for calculation, but are prevented from overwriting newer shared history; download their current tab history if needed. A retained previous cohort requires one normal close-and-reopen before another forced migration. No history is cleared by updates.

Input safeguards replace consecutive binary operators rather than accumulating invalid sequences. A single negative sign is allowed after a binary operator or opening parenthesis; close parentheses only after a value, and use one decimal point per number. On the physical keyboard, uppercase **E** enters a scientific exponent (e.g. `1.5E-2`), while the scientific keypad's Euler constant is distinct. Incomplete or malformed calculations remain editable and never enter history. Restored history accepts only the supported mathematical syntax.

Transit City uses two original cinematic WebP city scenes, with independently animated sky/parallax, electric hologram, transit vehicles, courier lights, foreground rain, and instrument readout scan in both daylight and night. The city is visible even with motion disabled. **Motion Auto** follows your device setting; **On** enables scene motion explicitly; **Still** keeps it static. The preference is saved on this device. The offline integrity cache includes both optimized local scenes; no external requests are needed.

A compact **Top** action appears only after meaningful scrolling. The single-page calculator does not present a misleading Back action at its root.
