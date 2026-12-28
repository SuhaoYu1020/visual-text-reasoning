# Twitter thread

Text and media of the X/Twitter thread for *Can Image Generators Learn Visual Text Reasoning?* Each post goes with the file named above it.

## 1/12

Video: [01_intro.mp4](videos/01_intro.mp4)

```text
People say image generators are just renderers.

Now GPT-Ada writes code and renders videos, games and 3D worlds. Who needs image generators? LLMs rule them all!

We wanna ask:

𝗖𝗮𝗻 𝗮𝗻 𝗶𝗺𝗮𝗴𝗲 𝗴𝗲𝗻𝗲𝗿𝗮𝘁𝗼𝗿 𝗿𝗲𝗮𝘀𝗼𝗻 𝗯𝘆 𝗶𝘁𝘀𝗲𝗹𝗳? (1/n)
```

## 2/12

Video: [02_tasks.mp4](videos/02_tasks.mp4)

```text
How do we test reasoning in an image generator?

Our testbed: 𝘃𝗶𝘀𝘂𝗮𝗹 𝘁𝗲𝘅𝘁 𝗿𝗲𝗮𝘀𝗼𝗻𝗶𝗻𝗴.

Text reasoning has long been the testbed for language models. Here the question and the answer are both images, and no language model helps. (2/n)
```

## 3/12

Video: [03_baseline.mp4](videos/03_baseline.mp4)

```text
What if we just train an image generator the usual way?

It soon draws clean digits, but the sums are wrong: only 2.8% of its answers to simple addition are right.

Looks like image generators cannot reason, even on simple addition... (3/n)
```

## 4/12

Video: [04_three_parts.mp4](videos/04_three_parts.mp4)

```text
But is that really the case?

In principle, we look at three parts:
1. Objective
2. Representation
3. Factorization (4/n)
```

## 5/12

Video: [05_gradient_similarity.mp4](videos/05_gradient_similarity.mp4)

```text
How can we tell what a model learns? Our tool: 𝗚𝗿𝗮𝗱𝗶𝗲𝗻𝘁 𝗦𝗶𝗺𝗶𝗹𝗮𝗿𝗶𝘁𝘆.

Each training image pulls the model in some direction. Two dogs should pull the same way, a dog and a cat different ways.

If right and wrong answers pull the same way, it learns slowly. (5/n)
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

With many fonts and poses, different answers overlap in the VAE latent. The model overfits and fails on new sums.

SigLIP2 keeps the answers apart. The model still gets most new sums right. (7/n)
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

Just like low noise: if a flow sees the answer in training, it copies and learns slowly. (9/n)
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

1. Objective: Train at noise levels where DiT can learn both the answer and how to draw it.
2. Representation: Keep different answers distinct as their appearance varies.
3. Factorization: Generate autoregressively (AR), so each patch can use what the model has already written.
4. Beyond diffusion: Normalizing flows can learn to reason, too. They learn faster when they cannot see the answer in training.
5. Visual scratchpads: Drawing the intermediate steps in the image helps the model solve harder problems. (11/n)
```

## 12/12

```text
Paper, project page and code:

📄 [paper link]
🌐 [project page link]
💻 [code link]

Thanks to my co-authors Yong-Hyun Park, Joon Hyeok Kim and Jiatao Gu, and to Yuchen Zhou and Jiayuan Mao for helpful discussions! (12/n)
```
