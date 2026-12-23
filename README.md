# Ghost Dash

Boo is the little ghost that lives on the screen of my QuickPad, a small keypad I built. In this game Boo breaks out of it, and you help it float past surprise meetings, scope creep and Slack pings.

**Play it at [ghostdash.utkarshsingh.ai](https://ghostdash.utkarshsingh.ai)** (it works on a phone too)

[![Boo floating past the Kellogg building at Northwestern, with a meeting and a pile of scope creep ahead](docs/screenshot.jpg)](https://ghostdash.utkarshsingh.ai)

## How to play

Tap, click or press space to float up, and let go to come back down. Coffee keeps Boo going, so grab the cups on the way.

If you see a wall with a gold bolt on it, there's an espresso just before it. Grab that and Boo dashes straight through the wall (or you can skip it and squeeze through the gap).

Every chapter also has one stretch that works differently, like the power cut at IIT Bombay, or the balloons in Mumbai that make Boo float up while you push down.

There are five chapters, all places I've spent time in: IIT Bombay, Mumbai, San Francisco, Northwestern, and New Delhi with Gurgaon (where I used to live). You can play them in any order, and each one takes about 55 seconds if you make it to the end.

If your device is set to reduce motion, you get a version where nothing moves until you make a move.

## Running it yourself

You'll need Node 20 or newer.

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:8951/.

It's built with [three.js](https://threejs.org) and [Vite](https://vite.dev), and everything in the 3D world is made in code, so there are no model files to download. If you want to see how a chapter is put together, [LEVELS.md](LEVELS.md) explains it.

You can find the rest of my work at [utkarshsingh.ai](https://utkarshsingh.ai).
