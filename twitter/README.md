# Twitter thread

Text and media of the X/Twitter thread for *Can Image Generators Learn Visual Text Reasoning?* Each post goes with the file named above it.

## 1/12

Video: [01_overview.mp4](videos/01_overview.mp4)

```text
People say image generators are just renderers. After all, GPT-Ada can now write code to render videos, games and 3D worlds. So LLMs rule them all!

But we wanna ask: 𝗖𝗮𝗻 𝗮𝗻 𝗶𝗺𝗮𝗴𝗲 𝗴𝗲𝗻𝗲𝗿𝗮𝘁𝗼𝗿 𝗿𝗲𝗮𝘀𝗼𝗻 𝗯𝘆 𝗶𝘁𝘀𝗲𝗹𝗳?

To find out, we take the LLM away and move text reasoning into images. We call it 𝘃𝗶𝘀𝘂𝗮𝗹 𝘁𝗲𝘅𝘁 𝗿𝗲𝗮𝘀𝗼𝗻𝗶𝗻𝗴: the generator sees only an image of the question, and it has to work out the answer and draw it.

🌐 https://suhaoyu1020.github.io/visual-text-reasoning/

We look at reasoning and rendering, both deterministic and stochastic. This gives four tasks: (1) simple addition, (2) stylized addition, (3) text continuation, and (4) stylized text continuation.

We start from standard diffusion and ask why it fails. In principle, we analyze three aspects:

1. 𝗢𝗯𝗷𝗲𝗰𝘁𝗶𝘃𝗲: What does denoising teach the model?
2. 𝗥𝗲𝗽𝗿𝗲𝘀𝗲𝗻𝘁𝗮𝘁𝗶𝗼𝗻: How should images be encoded?
3. 𝗙𝗮𝗰𝘁𝗼𝗿𝗶𝘇𝗮𝘁𝗶𝗼𝗻: Should images be generated all at once, or patch by patch (autoregressively)?

Beyond diffusion, we also try normalizing flows. And we let the model work step by step, with the steps drawn in the image.

Here is what we learned 🧵 (1/n)
```

## 2/12

Video: [02_tasks.mp4](videos/02_tasks.mp4)

```text
How do we test reasoning in an image generator?

Our testbed: 𝘃𝗶𝘀𝘂𝗮𝗹 𝘁𝗲𝘅𝘁 𝗿𝗲𝗮𝘀𝗼𝗻𝗶𝗻𝗴.

Text reasoning has long been a testbed for language models. We turn it into images and use it as a proxy for broader visual reasoning tasks.

In text, an answer is just symbols. An image can draw it in many ways. So we test two skills:

🧠 𝗥𝗲𝗮𝘀𝗼𝗻𝗶𝗻𝗴: what to write
🎨 𝗥𝗲𝗻𝗱𝗲𝗿𝗶𝗻𝗴: how it looks (2/n)
```

## 3/12

Video: [03_baseline.mp4](videos/03_baseline.mp4)

```text
First, we try a simple task: two-digit addition. We start from diffusion models, trained the usual way.

They soon draw clean digits, but the sums are wrong: only 2.8% of their answers are right.

Looks like diffusion models cannot reason, even on simple addition... (3/n)
```

## 4/12

Video: [04_three_parts.mp4](videos/04_three_parts.mp4)

```text
But is that really the case?

In principle, we look at three parts:

𝗢𝗯𝗷𝗲𝗰𝘁𝗶𝘃𝗲: When does denoising teach the model to draw, and when does it teach the model to reason?

𝗥𝗲𝗽𝗿𝗲𝘀𝗲𝗻𝘁𝗮𝘁𝗶𝗼𝗻: Does changing the font affect the image encoding more than changing the answer?

𝗙𝗮𝗰𝘁𝗼𝗿𝗶𝘇𝗮𝘁𝗶𝗼𝗻: Does autoregressive (AR) generation, one patch at a time, help the model reason? (4/n)
```

## 5/12

Video: [05_gradient_similarity.mp4](videos/05_gradient_similarity.mp4)

```text
How can we tell what a model learns? Our tool: 𝗚𝗿𝗮𝗱𝗶𝗲𝗻𝘁 𝗦𝗶𝗺𝗶𝗹𝗮𝗿𝗶𝘁𝘆.

Each image pulls the model in some direction. Two dogs should pull the same way. A dog and an apple should not.

If right and wrong answers pull the same way, the model confuses them. (5/n)
```

## 6/12

Video: [06_objective.mp4](videos/06_objective.mp4)

```text
𝗜𝗻𝘀𝗶𝗴𝗵𝘁 𝟭: The standard diffusion objective favors rendering over reasoning.

One font: at low noise, right and wrong answers have similar gradients. High noise fixes it.

Many fonts: the middle works best, where gradient similarity is low for both digits and fonts. (6/n)
```

## 7/12

Video: [07_representation.mp4](videos/07_representation.mp4)

```text
𝗜𝗻𝘀𝗶𝗴𝗵𝘁 𝟮: Separating answers helps the model generalize to new sums.

When both font and pose vary, the VAE mixes neighboring answers, and the model gets most new sums wrong.

SigLIP2 keeps the answers more distinct, and the model gets most new sums right. (7/n)
```

## 8/12

Video: [08_factorization.mp4](videos/08_factorization.mp4)

```text
𝗜𝗻𝘀𝗶𝗴𝗵𝘁 𝟯: Generation order shapes the available context.

A diffusion transformer (DiT) refines the whole image at once. AR DiT writes patch by patch and can look back at finished patches.

It gets more sums right, and its stories are more fluent. (8/n)
```

## 9/12

Video: [09_beyond_diffusion.mp4](videos/09_beyond_diffusion.mp4)

```text
𝗘𝘅𝘁𝗲𝗻𝘀𝗶𝗼𝗻 𝟭: Can image generators learn without diffusion?

Yes! We tried STARFlow, a normalizing flow.

It adds as well as our best diffusion model. Its stories read better.

Heads up: just like low noise, if a flow sees the answer, it copies and learns slowly. (9/n)
```

## 10/12

Video: [10_visual_scratchpads.mp4](videos/10_visual_scratchpads.mp4)

```text
𝗘𝘅𝘁𝗲𝗻𝘀𝗶𝗼𝗻 𝟮: A new experiment in multiplication

Multiplication is harder. Even trained at high noise, the model mostly fails if it draws only the answer.

When it also draws the partial products, the task is solved.

The image itself serves as a scratchpad. (10/n)
```

## 11/12

Image: [11_takeaways.jpg](images/11_takeaways.jpg)

```text
Can the generator compute what it draws? Yes!

Three insights:

1. 𝗢𝗯𝗷𝗲𝗰𝘁𝗶𝘃𝗲: Train at noise levels where DiT can learn both the answer and how to draw it.

2. 𝗥𝗲𝗽𝗿𝗲𝘀𝗲𝗻𝘁𝗮𝘁𝗶𝗼𝗻: Keep different answers distinct as their appearance varies.

3. 𝗙𝗮𝗰𝘁𝗼𝗿𝗶𝘇𝗮𝘁𝗶𝗼𝗻: Generate autoregressively (AR), so each patch can use what the model has already written.

Two extensions:

1. 𝗕𝗲𝘆𝗼𝗻𝗱 𝗱𝗶𝗳𝗳𝘂𝘀𝗶𝗼𝗻: Normalizing flows can learn to reason, too. They learn faster when they cannot see the answer in training.

2. 𝗩𝗶𝘀𝘂𝗮𝗹 𝘀𝗰𝗿𝗮𝘁𝗰𝗵𝗽𝗮𝗱𝘀: Drawing the intermediate steps in the image helps the model solve harder problems. (11/n)
```

## 12/12

```text
Paper, project page and code:

📄 [paper link]
🌐 https://suhaoyu1020.github.io/visual-text-reasoning/
💻 [code link]

Thanks to my co-authors Yong-Hyun Park, Joon Hyeok Kim and Jiatao Gu, and to Yuchen Zhou and Jiayuan Mao for helpful discussions! (12/n)
```
