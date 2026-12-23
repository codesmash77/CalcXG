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
- **History** keeps the last 12 successful calculations on this device. Search by expression or result, select an entry to recall its exact saved value, or clear the list. The angle preference also stays on this device; calculating still works if local storage is unavailable.
- **Memory** can add or subtract the current finite calculation (**M+**, **M−**), recall it as a result or after an operator (**MR**), and clear it independently (**MC**). The exact stored value survives reload and AC; errors leave existing memory untouched.
- **Currency** offers local conversion of a chosen amount into up to 12 target currencies. Search the provider's 144 supported currency codes/names, swap pairs and refresh the indicative quotes. Exchangerate.dev's keyless market data is delayed by 15 minutes; every displayed quote shows its own observation time, source and stale status. Unavailable pairs are never fabricated. Only the base currency is requested; amount and target list stay on this device.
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

Open **Updates → Check for updates**. The first installation from the older Workbox release requires normal close-and-reopen once; it cannot safely keep older unguarded history writers active. After the compatible release is installed, a verified **Force update** can activate a compatible successor and reload just the chosen calculator window, preserving other open windows' exact older offline assets and current expressions. Finish or copy an unfinished expression and resolve saved-history warnings before proceeding. Older open windows remain usable for calculation, but are prevented from overwriting newer shared history; download their current tab history if needed. Repeated compatible Force updates retain exact older offline generations, with a bounded chain of twelve. A legacy Workbox release or the safety limit requires one normal close-and-reopen; current dirty calculations remain protected. No history or memory is cleared by updates.

Input safeguards replace consecutive binary operators rather than accumulating invalid sequences. A single negative sign is allowed after a binary operator or opening parenthesis; close parentheses only after a value, and use one decimal point per number. On the physical keyboard, uppercase **E** enters a scientific exponent (e.g. `1.5E-2`), while the scientific keypad's Euler constant is distinct. Incomplete or malformed calculations remain editable and never enter history. Restored history accepts only the supported mathematical syntax.

### Thirteen visual worlds

Choose **Styles** to switch among Transit City, Tactical HUD, Street Hologram, Mechanical Core, Neon Arcade, Crystal Lab, Amber Signal, Runeglass, Infinity Field, Eclipse Ink, Ember Scroll, Crimson Storm and Crimson Iris. Every style has a separate dark/light palette, native controls, its own live scene motif, material treatment and responsive layout. The wide console places science and arithmetic together with history; the Crystal Lab reverses the history panel. Palette changes take effect immediately; only decorative scene artwork crossfades. The independent scene trees do not rebuild when you type or search history. Motion Auto follows your device; On explicitly enables animations; Still disables them. Your choices stay on this device.

Original theme background plates are downloaded only when that style/tone is selected and verified against the release's immutable manifest. The calculator shell and procedural scene layers work offline; a selected artwork is then cached for offline display. A not-yet-downloaded plate falls back to its original native vector environment when offline; the active scene and its decorative instrument remain available without the plate. Older open windows retain their own exact cached/deferred-signed artwork and calculations across compatible Force updates.

Visible, online calculator windows check periodically and on focus/reconnection. Clean windows automatically activate a compatible verified update and refresh only themselves, preserving saved history and memory, the current calculated result, style/tone/motion, scientific mode and scroll position. An unfinished or unsaved calculation is not a reason to discard work: automatic activation waits. If new input begins during an already accepted activation, its exact tab-local expression can be restored only when history/settings were safely saved. Older legacy workers need the one-time compatible migration described above.

The footer links to the public **codesmash77** GitHub profile and provides concise Privacy and Terms information, including local browser storage, the third-party exchange-rate request, and the limits of indicative rates.
