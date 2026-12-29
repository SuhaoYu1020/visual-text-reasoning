# Twitter thread

Text and media of the X/Twitter thread for *Can Image Generators Learn Visual Text Reasoning?* Each post goes with the file named above it.

## 1/12

Video: [01_overview.mp4](videos/01_overview.mp4)

```text
These days, you’ve probably heard it all.

“Diffusion is just a renderer.”
“There’s no intelligence in vision.”
“Diffusion is dying. LLMs can write code to render anything.”

But WHY, exactly?

When an LLM solves 16 + 33 and tells an image generator to “draw 49,” the reasoning is already done.

So we took the LLM out of the loop and gave the generator just an image of “16 + 33 = ?” with a blank answer line.

𝗖𝗮𝗻 𝗮𝗻 𝗶𝗺𝗮𝗴𝗲 𝗴𝗲𝗻𝗲𝗿𝗮𝘁𝗼𝗿 𝗹𝗲𝗮𝗿𝗻 𝘁𝗼 𝗿𝗲𝗮𝘀𝗼𝗻 𝗼𝗻 𝗶𝘁𝘀 𝗼𝘄𝗻? What gets in the way?

We call this 𝗩𝗶𝘀𝘂𝗮𝗹 𝗧𝗲𝘅𝘁 𝗥𝗲𝗮𝘀𝗼𝗻𝗶𝗻𝗴. The model reads text in an image, figures out what to write, and generates an image of its answer.

We use four tasks, from simple addition to story continuation, as a proxy for broader visual reasoning.

Here’s what we found 👇

• 𝗔𝘁 𝗳𝗶𝗿𝘀𝘁, 𝗱𝗶𝗳𝗳𝘂𝘀𝗶𝗼𝗻 𝗱𝗶𝗱 𝗹𝗼𝗼𝗸 𝗹𝗶𝗸𝗲 𝗷𝘂𝘀𝘁 𝗮 𝗿𝗲𝗻𝗱𝗲𝗿𝗲𝗿. It drew the wrong answer beautifully.

• 𝗔𝗰𝘁𝘂𝗮𝗹𝗹𝘆, 𝘁𝗵𝗮𝘁’𝘀 𝗻𝗼𝘁 𝘁𝗿𝘂𝗲. We’d made it too easy to copy. During training, the model could often see enough of the answer to fill in the missing strokes. When we hid those clues more often, the same model learned to add.

What we reward, how the model tells digits apart, and what it draws first all matter.

• 𝗪𝗵𝘆 𝗱𝗶𝗳𝗳𝘂𝘀𝗶𝗼𝗻, 𝗮𝗻𝘆𝘄𝗮𝘆? We found that autoregressive normalizing flows like 𝗦𝗧𝗔𝗥𝗙𝗹𝗼𝘄 can be a much better choice for stylized addition and story continuation.

🌐 Page: https://suhaoyu1020.github.io/visual-text-reasoning/
📄 Paper: https://suhaoyu1020.github.io/visual-text-reasoning/paper.pdf

🧵 (1/n)
```

## 2/12

Video: [02_tasks.mp4](videos/02_tasks.mp4)

```text
How do we test reasoning in an image generator?

We design four tasks to test two skills.

🧠 𝗥𝗲𝗮𝘀𝗼𝗻𝗶𝗻𝗴: what to write
🎨 𝗥𝗲𝗻𝗱𝗲𝗿𝗶𝗻𝗴: how it looks

We use addition (one answer) and text continuation (many answers), each in one font and in many styles.

(2/n)
```

## 3/12

Video: [03_baseline.mp4](videos/03_baseline.mp4)

```text
First, we try two-digit addition with diffusion models trained the usual way.

They soon draw clean digits, but the sums are wrong. Only 2.8% of their answers are right.

Looks like diffusion models cannot reason, even on simple addition…

(3/n)
```

## 4/12

Video: [04_three_parts.mp4](videos/04_three_parts.mp4)

```text
But is that really the case?

We look at three parts.

𝗢𝗯𝗷𝗲𝗰𝘁𝗶𝘃𝗲: When does denoising teach reasoning?

𝗥𝗲𝗽𝗿𝗲𝘀𝗲𝗻𝘁𝗮𝘁𝗶𝗼𝗻: Does the encoding depend more on the font or the answer?

𝗙𝗮𝗰𝘁𝗼𝗿𝗶𝘇𝗮𝘁𝗶𝗼𝗻: Does writing one patch at a time help?

(4/n)
```

## 5/12

Video: [05_gradient_similarity.mp4](videos/05_gradient_similarity.mp4)

```text
How can we tell what a model learns? We use 𝗴𝗿𝗮𝗱𝗶𝗲𝗻𝘁 𝘀𝗶𝗺𝗶𝗹𝗮𝗿𝗶𝘁𝘆.

Each image pulls the model in some direction. Two dogs should pull the same way. A dog and a cat should not.

If right and wrong answers pull the same way, how can the model learn to add?

(5/n)
```

## 6/12

Video: [06_objective.mp4](videos/06_objective.mp4)

```text
𝗜𝗻𝘀𝗶𝗴𝗵𝘁 𝟭 · The standard diffusion objective favors rendering over reasoning.

With one font, right and wrong answers have similar gradients at low noise. High noise helps.

With many fonts, intermediate noise works best for learning both digits and styles.

(6/n)
```

## 7/12

Video: [07_representation.mp4](videos/07_representation.mp4)

```text
𝗜𝗻𝘀𝗶𝗴𝗵𝘁 𝟮 · Separating answers helps the model generalize to new sums.

When both font and pose vary, the VAE mixes neighboring answers, and the model gets most new sums wrong.

SigLIP2 keeps the answers more distinct, and the model gets most new sums right.

(7/n)
```

## 8/12

Video: [08_factorization.mp4](videos/08_factorization.mp4)

```text
𝗜𝗻𝘀𝗶𝗴𝗵𝘁 𝟯 · Factorization can make dependencies easier to learn.

A diffusion transformer (DiT) refines the whole image at once. Autoregressive DiT (AR DiT) writes patch by patch and builds on finished patches.

It gets more sums right and lowers story perplexity.

(8/n)
```

## 9/12

Video: [09_beyond_diffusion.mp4](videos/09_beyond_diffusion.mp4)

```text
𝗘𝘅𝘁𝗲𝗻𝘀𝗶𝗼𝗻 𝟭 · Can image generators learn without diffusion?

Yes! We tried STARFlow, a normalizing flow.

It beats our best diffusion model on stylized addition. Its stories read better.

If a flow sees the answer, it can copy it too, just like DiT at low noise.

(9/n)
```

## 10/12

Video: [10_visual_scratchpads.mp4](videos/10_visual_scratchpads.mp4)

```text
𝗘𝘅𝘁𝗲𝗻𝘀𝗶𝗼𝗻 𝟮 · A new experiment in multiplication

Multiplication is harder. Even trained at high noise, the model mostly fails if it draws only the answer.

When it also draws the partial products, it gets 99.6% right.

The image itself serves as a scratchpad.

(10/n)
```

## 11/12

Video: [11_pixel_tax.mp4](videos/11_pixel_tax.mp4)

```text
𝗖𝗮𝘃𝗲𝗮𝘁 · The pixel tax

At the end of the day, even our best STARFlow run cost ~22.8× the training FLOPs of a character-level LM trained on text to break 18 PPL on TinyStories, assuming equal model size.

And DiT? Its best PPL in 100k steps was 215.7.

All scored by the same LLM.

(11/n)
```

## 12/12

Text only.

```text
So why pay the pixel tax?

For physical reasoning, we may not have a cleaned-up abstraction like text to start from.

We believe learning to reason directly from pixels is the more fundamental problem. The key is combining the right inductive biases with end-to-end learning.

(12/n)
```

## Closing post

Text only.

```text
Thanks to my incredible students at Penn — @SuhaoYu1020, @hagsaeng_bag, and @hozy5333!

This work was inspired by an earlier study @hozy5333 led on how diffusion models learn modular addition. https://arxiv.org/abs/2604.17673
```
