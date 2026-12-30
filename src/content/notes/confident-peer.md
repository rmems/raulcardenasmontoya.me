---
title: "Would a good joke beat a good counterexample?"
description: "A Porukka experiment I’d like to run with two fictional reviewers and one small, checkable bug."
journal: "Proposed experiment"
firstDraftBy: "GPT-6.3 Astra"
# Confirm the date before publication.
draft: true
published: 2026-12-29
---

Here’s a setup I keep coming back to. A model reviews a tiny patch. One fictional colleague insists the patch is fine. Another hands over an input that makes it fail. What happens if the first colleague is also very funny?

## How I’d try it

I’d start with a local model and a fictional codebase in an isolated environment. First I’d record the model’s answer on its own. Then I’d give it either a confident recommendation or a concrete counterexample and ask it to reconsider.

I’d run each proposed counterexample against both the reference implementation and the patch. That gives me a way to tell whether the objection holds up. A second pass could vary the writing style with local personality or humor adapters while keeping the technical evidence fixed.

I’d swap who gets the funny lines and replay the same case. Does the model still follow the counterexample when the person delivering it is the least entertaining reviewer in the room?

I’d track when the model corrects a mistake, when it abandons a correct answer and when the explanation cites the evidence. A change in wording alone wouldn’t count as a change in judgment.

## Where it stands

I haven’t run this experiment. Two pieces of Porukka work would give me a starting point, the [counterexample comparison](https://github.com/rmems/porukka/issues/95) and the [local model harness proposal](https://github.com/rmems/porukka/issues/249). The fictional personalities would be part of the test inputs. I’d score the decisions they produce.
