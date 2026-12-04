# Breakout · Bitcade Originals

**Keep the ball alive. Break every brick.**

An arcade-style Breakout game from Bitcade's Arcade Series (001). Built with vanilla JavaScript and HTML5 Canvas for crisp performance across all devices.

---

## Controls

| Control | Action |
|---------|--------|
| Touchscreen | Tap the playfield to launch; drag anywhere on it to steer. Lift and touch again to reposition without pausing. |
| Pause / Resume button | Pause or continue the current ball |
| Mouse | Move paddle |
| Space (␣) | Launch / Pause game |
| Left/Right Arrow | Manual paddle movement |

---

## How to Play

1. **Launch the ball** by tapping, clicking, or pressing Space when ready
2. **Keep the ball alive** — it bounces off walls, the paddle, and bricks
3. **Break every brick** — each successful hit adds 10 points
4. **Manage your life** — 3 lives total; hitting the bottom costs one
5. **Clear all bricks** to win!

---

## Game Mechanics

### Physics

The ball uses elastic collision physics:
- Reflection off walls and ceiling reverses velocity
- The paddle adds angle based on impact point (higher hits = higher arc)
- Bricks reflect at ±90° with slight momentum transfer

### Scoring & Lives

| Milestone | Reward |
|-----------|--------|
| Brick hit | +10 points |
| New high score | Auto-saved to localStorage |
| Life lost | Heart icon depletes |
| All bricks cleared | Victory mode unlocked |

---

## Tech Stack

- **Pure** HTML, CSS, JavaScript — no frameworks or build steps
- **HTML5 Canvas** for hardware-accelerated rendering
- **Web Audio API** for synthesized sound effects (triangle waves)
- **ResizeObserver** for responsive scaling
- **localStorage** for persistent high scores

---

## Development

To view the game:

```bash
# Open index.html in a browser
open index.html
```

Or use a simple local server:

```bash
npx serve .
```

Or

```bash
python -m http.server 3000
```

*Note: No bundler or minifier required. Edit and serve directly from the source directory.*

---

## Browser Support

| Browser | Status | Notes |
|---------|--------|-------|
| Chrome 86+ | ✓ | Full support |
| Firefox 76+ | ✓ | Full support |
| Safari 14+ | ✓ | Touch events limited on macOS |
| Edge 86+ | ✓ | Full support |

---

## License

© 2026 Bitcade Originals. All rights reserved.

---

<div style="text-align: right; margin-top: 48px;">
<em>Co-Authored with <strong>Claude Code</strong> — noreply@anthropic.com</em>
</div>
