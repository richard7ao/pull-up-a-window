# Pull up a window

![Somebody in an orange beanie on a webcam, pinching the air to pull open a window with himself inside it](og.jpg)

**[Try it](https://previews-delta-indol.vercel.app/portfolio/showcase/worlds/windows/)**, with a camera or a mouse.

Touch finger and thumb together in front of your camera, pull, and let go: a window stays there with you inside it. Fill it with the same picture, manga, a woodblock print, letters, a moment ago, or more windows. Undo, stretch, film it.

- Run: `npx serve .` (any static server works), then open the address it prints. There is nothing to build. Browsers only open a camera on `https` or `localhost`.
- Without a camera a painted visitor does it for you, and you can pull windows with the mouse, a finger or the keyboard (N, arrows, Shift and arrows, Delete, U).
- The picture never leaves the device. The hand tracker and its model are files in `vendor/`, and the policy at the top of `index.html` stops the page talking to any other computer. Keep it.
- `vendor/` holds MediaPipe Tasks Vision **0.10.35 on purpose**: it is the last release without usage reporting to Google (from 1.0.0 the bundle posts to `odml.pa.googleapis.com` and has no switch for it). Check that before you update.
- `gesture.js` measures a pinch in palms, not pixels, and puts the corner back where the fingers last touched, because they part a moment before anyone can be sure. `take.js` is the painted visitor's script; its times and places are measured, so change them with care.
- `search.js` finds hands across the room and in poor light: the tracker shrinks every picture before it looks, so while it sees nothing it's shown closer views in turn, and a dark picture is brightened first.
- Tested on 520 photos of hands from [HaGRID](https://github.com/hukenovs/hagrid) (not included): it catches 9 in 10 pinches held still, most misses being hands a long way off, and 2 fists in 40 open a window by mistake.
- Filming needs MediaRecorder: MP4 in Safari and recent Chrome, WebM elsewhere.

The idea comes from a reel by [Eli Utley](https://www.instagram.com/p/DhKgG-4JSyk/). Hand tracking by [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0). Smoothing: the [One Euro filter](https://gery.casiez.net/1euro/) by Casiez, Roussel and Vogel. Pinch thresholds after [VYRA](https://github.com/MazenMohamed20/VYRA) (MIT). Type: Zen Maru Gothic and Shippori Mincho B1 (Open Font License).

The code is MIT (see LICENSE). The painted visitor and room were made with an image model for this page.
