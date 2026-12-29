# Project page of "Can Image Generators Learn Visual Text Reasoning?"

The GitHub Pages site uses the `gh-pages` branch at https://suhaoyu1020.github.io/visual-text-reasoning/.

## Paper

[Read the PDF](paper.pdf) · [Browse the LaTeX source](paper/) · [Open the appendix source](paper/sec/X_suppl.tex)

To rebuild the paper, run these commands from the repository root with TeX Live installed. The source includes the bibliography in `refs.tex`, so you can skip BibTeX.

```sh
cd paper
pdflatex -no-shell-escape -halt-on-error main.tex
pdflatex -no-shell-escape -halt-on-error main.tex
pdflatex -no-shell-escape -halt-on-error main.tex
```

The build writes `paper/main.pdf`. The website links to [paper.pdf](paper.pdf) in the repository root.

## Project page

The three insights follow §§5.1–5.3. Static charts, test examples and tables work with or without WebGL. Extension 1 compares four normalizing flows with DiT on single-font sums, then shows stylized addition and TinyStories. The addition curves track 200 sums. The story comparisons use 200 openings. The full addition test has 1,000 sums. The 44.8k comparison in Appendix E uses a separate STARFlow run. Extension 2 introduces multiplication as a separate visual scratchpad experiment from §5.5. Check paper links in index.html when replacing the PDF.

## Reading the comparisons

The opening addition example loops in place, independently of scrolling. Select a card to flip it and check the correct answer. Scroll down or back up to move through the four-task staircase. Select a task card for another example. The overview has three insights and two extensions. Its animations loop while visible. People who prefer reduced motion can start each animation manually. Scrubbing pauses a demonstration. Key scores and takeaways stay visible. Training curves and supporting tests start collapsed. Select a heading with a chevron to open it. Section links also open the relevant experiment.

- **Objective** compares shifts 1 and 15 on three tasks. The overview uses a common noise axis for the sampling densities and gradient measurements. Section 1.3 compares the answer-only curves from Figs. 5 and 9b before introducing the handwriting test in Fig. 7. The single-font animation sweeps training quantiles. Stylized addition shows the original 22,400-step outputs of mm_om_s1_vae_const and mm_om_s15_vae_const for test cases 332, 587 and 593. The equal-size answer crops illustrate overlapping strokes. Each OCR value comes from that run’s saved evaluation. The curves use 200 sums, while the bars use 1,000. The eight-style gradient analysis holds the VAE fixed and compares changes to the answer and to the handwriting. Appendix C.1 reports three-seed averages at a fixed 20 epochs. Fig. A5a separately shows one seed on a test subset with two extra epochs. Both TinyStories images show test example 3 from the 100k-step runs. Table 3 reports perplexity across 200 openings.
- **Representation** first compares encoders at shift 15 with one rendering per question. Section 2.4 returns to eight renderings per question, compares the outputs for 68 + 6 and repeats the gradient analysis with SigLIP2 across shifts 1–15.
- **Factorization** compares whole-image and patchwise diffusion. The grids illustrate update order using a real target image. We compare stylized addition by accuracy and story continuation by perplexity (PPL, lower is better). At 100k steps the story comparison uses DiT at shift 15 and AR DiT with a noisy prefix.
- **Beyond diffusion** shows a two-row excerpt of the patch grid. STARFlow alternates forward and reverse scans across four inverse blocks. Coupling swaps the fixed and updated checkerboard halves across five. Select a block to pause on its update pattern. The separate training example shows only the blocks that read the question. The fixed-font and stylized story tables report final PPL at 100k steps, with sentence fluency as a secondary metric. Appendix E compares a separate pair of runs at 44.8k steps.

### Matching results to the paper

- **Single-font addition.** Table A2 compares training schedules at 4.2k steps. Insight 1 also shows a follow-up run at shift 1 that spans 46.2k steps. Extension 1 uses the run in Table 2 and Fig. 11a, which ends at 64.5% after 16.8k steps.
- **Stylized addition.** The shift sweep follows Fig. 9b for all 15 shifts. At shift 15 and K = 8, §5.2 and Fig. 9b report 57.1% for the VAE and 81.8% for SigLIP2. STARFlow scores 95.5% on the 200 sums tracked in Fig. 11b and 95.7% on all 1,000 sums in §5.4.
- **Fixed-font stories.** Column-order STARFlow reaches 14.4 PPL at 93.8k steps. Table 3 compares the final scores at 100k steps, including 15.2 for this run. Its batch size is 1,536, compared with 384 for the other image generators.
- **Visual scratchpads.** The three target layouts use shift 15. Table A6 also reports the same scratchpad layout at shift 1, with 5.9% accuracy compared with 99.6% at shift 15.

### Training noise plot

For shift $s$, the training noise level is $\sigma = \mathrm{sigmoid}(u+\log s)$ with $u$ standard normal. The top panel of [the chart](img/results/training-noise.svg) uses the density

$$p_s(\sigma) = \frac{\exp[-(\log(\sigma/(1-\sigma))-\log s)^2/2]}{\sqrt{2\pi}\,\sigma(1-\sigma)}.$$

Each filled curve integrates to one on the same linear density scale. The lower panels plot gradient cosine similarity. With one font we vary only the answer. With eight styles we change the answer or the handwriting separately. The shaded bands mark low similarity. For eight styles the band is centered where the higher of the two curves reaches its minimum. The accuracy rows use 4.2k steps for one font and 22.4k for eight styles.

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
| `page.js` | The opening comparison, three insight tabs, two extension tabs, draggable contents marker, keyboard controls and non-WebGL diagrams |
| `s3_data.js` | Model outputs, gradient similarities and embedding projections used in the examples |
| `gs3d.js`, `gs3d_img.js` | Interactive gradient illustration and its images |
| `tsmc.js`, `tsmc-data.js` | Stylized story gallery, transcripts and card layout |
| `s3.js` | Camera, light and input of all scenes |
| `style.css` | Colours, sizes and layout |
| `img/` | Training images and evaluation checkpoints in results/, an optional patch-order clip, and a multiplication fallback |

To look at it on your own computer: `python3 -m http.server`, then open http://localhost:8000.

## Stylized text continuation

The fourth task varies both the story and its lettering. [Beyond Diffusion](https://suhaoyu1020.github.io/visual-text-reasoning/#stylized-text) and Table 4 report the lowest PPL observed within 100k steps on 200 test openings. DiT (shift 3) reached 572.8 and AR DiT reached 201.3, both at 100k steps. STARFlow reached 110.6 at 95.2k steps with batch size 384 and 49.6 at 85.4k with batch size 1,536. DiT was evaluated at 10 checkpoints, the other runs at 72 each. Appendix F describes selection and evaluation.

The staircase shows short excerpts of an opening and reference continuation. The gallery displays the first 20 test openings in order, with four outputs per opening from the selected checkpoints. CSS crops the 80 original panels in `img/tsmc/`. The paper shows one of these comparisons in Appendix F.
