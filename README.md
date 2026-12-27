# Uri Katz — Games, Systems & 3D Art

Welcome to my game development portfolio. I’m Uri Katz, a CTO and Unity/backend developer who enjoys turning ideas into playable worlds and the systems that make them work.

My work spans Unity and C#, authoritative multiplayer, backend services, analytics, mobile releases, editor tools, and 3D art. I have worked on games at Lootheads and InnPlay Labs, and I also build independent experiments under the Uri Games name.

## Explore the portfolio

The portfolio has two connected experiences:

- **Classic portfolio — `index.html`** opens with an AI Projects section. It leads with [Game Software Factory](https://github.com/urikatzz/hermes-factory), an agent orchestration layer on Hermes that turns game ideas into playable Unity and web games. Select the factory floor screenshot to see the agents and their work orders at full size. Next come [Urca](https://github.com/urikatzz/urca), which runs the coding agents on a Mac from a phone, and two browser games: [Tanks Empires](https://urikatzz.github.io/TanksOfEmpiresWebOnline/) and [Magnet Tile Builder](https://urikatzz.github.io/Magnets/). The section ends with [AI Learning](https://urikatzz.github.io/ai-learning/), a free site that explains AI. The rest of the portfolio covers professional projects, personal games and 3D artwork. Five older personal games stay behind a button.
- **The Little Climb — `adventure.html`** follows a fox across 20 floating islands. Each stop has a different sky and a wooden sign with the project artwork. Select the sign to enlarge the image. Descriptions and available project links sit beside the island on desktop and below it on phones.

### Playing The Little Climb

Climb with **↑ / ↓**, **W / S**, the on-screen arrows, a mouse wheel or a trackpad. On a touchscreen, swipe up or down. Choose a trail dot to visit a project directly. Longer jumps use a short fade, and reduced motion skips the animations.

On each island, the fox turns its head to follow your mouse. It faces the ladder while climbing and looks back toward the cursor when it lands.

Collect three coins between each pair of islands. Each coin counts once, even if you backtrack. After all 57 are collected, use the replay button beside the score to start again. If 3D rendering is unavailable, the artwork, project links and navigation still work.

For a local preview, run `node server.cjs` and open the [classic portfolio](http://127.0.0.1:4173/) or [The Little Climb](http://127.0.0.1:4173/adventure.html). After changing the classic project list, run `node build-adventure-data.cjs` to refresh the climb and `node --test` to check it.

## Company projects and credits

`dist/CV/` contains the CV that visitors can download, without a phone number, and the supplied CV project notes and images for Blocky Block Worlds, Trailz, and Animals & Coins. Store links are retained where they were provided.

The original artwork and games belong to their respective owners. `assets.json` records the original Wix image identifiers used as provenance for the local gallery assets.
