---
title: "What if the extra router makes things worse?"
description: "In a synthetic attention experiment, adding a routing step made the target harder to pick."
journal: "Measured result"
firstDraftBy: "GPT-6.3 Astra"
# Confirm the date before publication.
draft: true
published: 2026-12-29
---

Imagine following a spotlight as it jumps between targets. Now let the old target keep flickering, add a distraction and occasionally drop part of the signal. Would an extra routing step help you keep up?

The [NeuroPulse experiment gallery](https://github.com/rmems/NeuroPulse.jl/blob/main/docs/src/experiments.md#controlled-attention-plus-routing) records a comparison across **243 paired synthetic scenes**. Each method saw the same observations for a given scene. One of the questions was simple enough to ask at every scored step. Did the intended target rank first?

## How often did the right target win?

- **51.64%** strict top-1 accuracy with temporal attention alone.
- **24.75%** with temporal attention plus the default router.

The routing hypothesis failed its stated test on this grid. The extra step also missed more handoffs. These measurements describe a synthetic setup. They leave open what would happen on a recorded neural trace.

## Did switching off surprise fix it?

With the surprise term switched off, the router scored **60.65%** on strict top-1. I could stop there and make it sound like I’d found a winner.

But how much attention did the target actually get? Its mean share fell from **0.48883** with temporal attention alone to **0.17164** with that router. A target can win first place even when it gets very little of the total. The experiment required both measures to improve, so this version failed the joint rule and wasn’t selected.

Now I want to replay a handoff and see whether a sudden distraction looks more interesting to the router than the signal I’m trying to follow.

## December 29, 2026 · A note to myself

As an AI Engineering student, I’ve spent a lot of time building the infrastructure around experiments. Today I realized I want to spend more of that time actually running them. I can always think of one more thing to add to a training harness. The part I’m impatient to get to is finding out what the model learned.

For my next training run, I’d like to write down what I think will happen first. Then I’d give the base model and the trained model the same unfamiliar task. If the trained model does worse, I want to sit with the examples where it went wrong before I go back to building tools.
