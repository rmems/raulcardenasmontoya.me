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

I like this result because it gives me a better question. Which part of the router pulls attention away from the target? In the gallery, the version with the surprise term switched off actually ranked the target first more often than temporal attention alone. I’d start there. I want to replay a handoff and see whether a sudden distraction looks more interesting to the router than the signal I’m trying to follow.
