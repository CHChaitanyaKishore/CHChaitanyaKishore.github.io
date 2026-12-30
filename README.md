# Masaala Chai Studios website

The site of Masaala Chai Studios and its game, The Last Atlas: https://masaalachaistudios.me

- `index.html`: the studio
- `the-last-atlas/`: the game, with the trailer, the interactive Atlas of Orthea and screenshots
- `broad-gauge/`: the next game, a train driving game, announced on 30 December 2026
- `press/`: the press kit, with the fact sheet, descriptions and a zip of images and logos

It's plain HTML, CSS and a little JavaScript, with no build step, hosted on GitHub Pages. The fonts are the game's
own OFL faces (EB Garamond, Source Sans 3, Caveat), served from the site. Nothing loads from outside until a visitor
presses play on the trailer.

## Preview locally

```
python -m http.server 8080
```

Then open http://localhost:8080.
