# Project page of "Can Image Generators Learn Visual Text Reasoning?"

The GitHub Pages site uses the `gh-pages` branch at https://suhaoyu1020.github.io/visual-text-reasoning/.

The three insights follow §§5.1–5.3. Static charts, test examples and tables work with or without WebGL. Bonus 1 compares four normalizing flows with DiT on single-font sums, then shows stylized addition and TinyStories. The curves track 200 examples per task. The full addition test has 1,000 sums. The 44.8k comparison in Appendix E uses a separate STARFlow run. Bonus 2 covers visual scratchpads from §5.5. Check paper links in index.html when replacing the PDF.

## Change the text

1. Open [index.html](https://github.com/SuhaoYu1020/visual-text-reasoning/edit/gh-pages/index.html) in the GitHub editor and search for the sentence.
2. Edit it and press **Commit changes**. The live page follows in about a minute.

Without write access, GitHub offers **Propose changes** instead. It opens a pull request, and one click merges it.

## What is where

| File | Content |
| --- | --- |
| `paper.pdf` | Paper linked from the homepage |
| `index.html` | All text of the page, and most captions of the 3D scenes (`gs3-h` is a headline, `gs3-s` the line below it) |
| `s3_scenes.js` | The 3D scenes, and captions that change with a slider or a click |
| `page.js` | The opening comparison, three insight tabs, two bonus tabs, draggable contents marker, keyboard controls and non-WebGL diagrams |
| `s3_data.js` | Model outputs, gradient similarities and embedding projections used in the examples |
| `s3.js` | Camera, light and input of all scenes |
| `style.css` | Colours, sizes and layout |
| `img/` | Original evaluation images in results/, an optional patch-order clip, and a multiplication fallback |

To look at it on your own computer: `python3 -m http.server`, then open http://localhost:8000.
