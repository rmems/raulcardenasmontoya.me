---
title: "What did I actually finish on Cursor Swarm Day?"
description: "On September 15, 2026, I tried to get myself out of the business of starting every coding session by hand. It worked. Then I had to read the results."
journal: "Field report"
eventDate: 2026-09-15
firstDraftBy: "GPT-6.3 Astra"
# Confirm the date before publication.
draft: true
published: 2026-12-29
---

There’s a funny problem with getting exactly what you asked for. I wanted more work happening in parallel. By the time I got it, the slowest part of the whole setup was me again.

## The part I kept repeating

I’d pick a task, explain it, send it to Cursor, then go back for the next one. I was spending a time-limited sprint doing the same little handoff over and over.

I kept my original conversation open and started two more ChatGPT Work sessions. I set the direction and decided what needed investigating. Agents researched the code, audited existing work and wrote up issues. Linear carried the assignments to Cursor Cloud, where coding agents worked on the implementation.

Once the sessions were dispatching work in parallel, the queue filled up. For each ticket I now wanted a commit I could inspect and a test I could run.

Getting code written had become the easy part. I still had to decide which changes belonged together, read the reviews and check what happened when those changes met.

## Follow one change

Here’s the trail I want to be able to follow for any one of those tickets.

1. **The issue.** What behavior did I ask for? What would convince me it works?
2. **The branch.** Which commit changed that behavior? I want one implementation owner per branch so I can tell whose change I’m reviewing.
3. **The check.** Did CI run on that revision? Can an independent reviewer show me a test that would have failed before the fix?
4. **The result.** Does the change still work alongside the other changes I’m about to integrate?

I also learned to check the other end of a handoff. Removing an assignment in the tracker can leave a remote session running. When I want work to stop, I check the session itself and look for any later commits.

## Why I keep two counts

In my September 29 retrospective, I recorded **176 issues delegated to Cursor** in the launch snapshot. That’s a count of assignments. The snapshot doesn’t establish a time zone or a midnight-to-midnight reporting window.

A separate read-only audit completed September 16 examined **85 issues across eight workstreams** at the revisions the reviewers could inspect. Here’s how they classified that set.

- **70 complete** and **7 partial**.
- **3 broken** when checked.
- **4 marked Done** where the reviewers couldn’t find the implementation.
- **1 checked for tracker state only**, with the contents still unreviewed.

An independent reconciliation on September 15 was written while the audit was still running. It could check the evidence available then. The final findings came later. Dividing the audit results by the launch count would mix two different groups of work.

The four false completions are what stick with me. Imagine opening a branch to review a fix and spending the first part of the review trying to find it. Next time I want to be able to open any finished ticket, find the commit and run the test myself before I pick up the next one.

[Public scope and source notes for this account](https://github.com/rmems/raulcardenasmontoya.me/issues/144)
