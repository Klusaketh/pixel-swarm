# Pixel Swarm

A small 2D browser game. Steer a glowing orb, collect sparks to grow the swarm that trails behind you, and keep your followers away from the red hunters. Every 20 seconds a new wave makes the hunters faster and more numerous.

**Play:** open `index.html` in a browser. No build step.

- **Steer:** mouse, touch (drag), arrow keys or WASD
- **Start / restart:** click, tap, Space or Enter
- **Mute:** M

A hunter that catches a follower eats it and runs off. If a hunter touches you, you lose a few followers. With no swarm left, the next hit ends the game.

Files: `game.js` (loop, swarm, hunters, waves), `fx.js` (particles, screen shake, Web Audio sounds, best score) and `ui.js` (HUD and screens). Everything is drawn in code with plain Canvas and JavaScript.
