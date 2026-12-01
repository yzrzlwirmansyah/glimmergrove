[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/yzrzlwirmansyah/glimmergrove/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/yzrzlwirmansyah/glimmergrove/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Glimmergrove

A cozy garden score chase set in a clearing lit by amber lanterns and pale blue
flowers. Over three seasons of seven days, turn a patchwork of soil beds into a
productive, colorful garden: hoe a bed, plant a seed, water it, harvest when
ready, and choose when to start the next day.

Watered earth stays useful across days — soil moisture is stored, so beds can be
prepared ahead of planting and crops arranged around their different watering
schedules. Crops grow on watered nights; matching the season's family grows them
one extra point per night and sells them for 25% more. Each season offers an
optional harvest goal (a ribbon worth 50 points), and the final screen celebrates
the garden's bounty.

## Crops

- **Button Radish** (Root) — 2 watered nights, 1 water/night, shines in Dewwake
- **Lantern Tomato** (Vine) — 4 watered nights, 2 water/night, shines in Suncrest
- **Copper Pumpkin** (Vine) — 6 watered nights, 2 water/night, shines in Suncrest
- **Halo Sunflower** (Glow) — 4 watered nights, 1 water/night, shines in Lanternfall
- **Velvet Moonberry** (Glow) — 5 watered nights, 2 water/night, shines in Lanternfall

Nothing dies and nothing goes into debt: a dry crop simply waits for water.

## How to play

- **Tools (keys 1–4):** Hoe, Seeds, Watering Can, Basket.
- **Seeds (Q / E):** cycle the selected seed.
- **Garden:** click a bed to use the selected tool. Arrow keys move the focused
  bed; Space applies the tool. Holding the pointer while watering fills each
  newly entered bed once.
- **Next Day (N):** resolves one night — watered crops grow, moisture is spent,
  and a day summary appears. On day 21 the garden finishes and the final score
  is tallied (total harvest value + 50 per season ribbon).
- **Store:** buy seeds and sell harvests from the panel on the right. Selling
  earns coins but never changes your score.

## Run

```sh
node serve.ts
```

Then open http://localhost:8080.

No network requests: every script, style and image is a file under `game/`.
Deterministic screenshot presets: `?shot=start|play|end&seed=1` (see `shots.json`).

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=er9011hp&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
