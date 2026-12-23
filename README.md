# Project page of "More Than a Renderer"

Live at https://suhaoyu1020.github.io/visual-text-reasoning/ (this branch, `gh-pages`).

## Change the text

1. Open [index.html](https://github.com/SuhaoYu1020/visual-text-reasoning/edit/gh-pages/index.html) in the GitHub editor and search for the sentence.
2. Edit it and press **Commit changes**. The live page follows in about a minute.

Without write access, GitHub offers **Propose changes** instead. It opens a pull request, and one click merges it.

## What is where

| File | Content |
| --- | --- |
| `index.html` | All text of the page, and most captions of the 3D scenes (`gs3-h` is a headline, `gs3-s` the line below it) |
| `s3_scenes.js` | The 3D scenes, and captions that change with a slider or a click |
| `gs3d.js` | The gradient similarity scene |
| `s3.js` | Camera, light and input of all scenes |
| `style.css` | Colours, sizes and layout |
| `img/` | Clips shown when a browser has no WebGL |

To look at it on your own computer: `python3 -m http.server`, then open http://localhost:8000.
