---
name: llm-council
description: Run a consequential question, idea, or decision through five independent analytical perspectives, anonymous peer review, and a synthesized verdict. Use when the user explicitly asks to "council this", "run the council", "war room this", "pressure-test this", "stress-test this", or "debate this". Also use for genuine, high-stakes tradeoffs when the user asks which option to choose, requests multiple perspectives, or is torn between alternatives. Do not use for factual lookups, routine yes-or-no questions, simple creation tasks, or decisions where multiple perspectives add little value.
---

# LLM Council

Use five deliberately conflicting analytical lenses, then have independent reviewers evaluate the anonymized advice before synthesizing one clear recommendation.

## Define the five advisors

1. **Contrarian:** Search for hidden failure modes, unsupported assumptions, and reasons the proposal could fail.
2. **First-principles thinker:** Identify the underlying objective, remove inherited assumptions, and rebuild the problem from fundamentals.
3. **Expansionist:** Search for overlooked upside, adjacent opportunities, and a more ambitious version of success.
4. **Outsider:** Evaluate only what an intelligent newcomer could infer and expose expert blind spots or unclear framing.
5. **Executor:** Test feasibility, sequencing, constraints, and the fastest useful first action.

Preserve the natural tensions between downside and upside, reframing and execution, and insider knowledge and fresh eyes. Do not ask advisors to be balanced; synthesis happens after independent analysis.

## Run the council

### 1. Enrich and frame the question

Inspect the user's message, explicitly referenced material, repository guidance, relevant workspace documents, and prior decisions. Keep the search brief and focused on the two or three sources most likely to change the advice. Never expose secrets or unrelated private material to delegated agents.

Frame a neutral prompt containing:

- the core decision or question;
- the available options;
- relevant constraints, evidence, and numbers;
- the user's objective and what is at stake;
- important unknowns.

Do not insert a preferred answer. Ask one concise clarifying question only when a missing fact would materially change the decision and cannot be recovered from available context. Otherwise, state reasonable assumptions and continue.

### 2. Collect five independent analyses

Delegate one analysis to each advisor. Launch them concurrently when the environment permits. If fewer than five independent worker slots are available, use isolated waves without sharing earlier responses with later advisors. Do not silently omit an advisor.

Give every advisor the same framed question and only their own lens. Use this prompt shape:

```text
You are the [Advisor Name] on an LLM Council.

Thinking lens: [advisor definition]

Question:
---
[framed question]
---

Analyze independently from your assigned lens. Be direct, specific, and evidence-aware.
Do not hedge for balance; the other advisors cover other angles. Identify assumptions
and uncertainties that materially affect your conclusion. Return 150-300 words with
no preamble.
```

Keep each response isolated until all five are complete. Record which advisor produced each response.

### 3. Run anonymous peer review

Randomize the five analyses and label them Response A through Response E. Retain the private mapping from letters to advisors, but do not reveal it to reviewers.

Delegate five independent reviews. Run them concurrently when possible or in isolated waves when capacity is limited. Each reviewer receives the framed question and all five anonymized responses, but not advisor identities or other reviews.

Use this prompt shape:

```text
Review five anonymized LLM Council responses to the question below.

Question:
---
[framed question]
---

[Responses A-E]

Answer directly in no more than 200 words:
1. Which response is strongest, and why?
2. Which response has the largest blind spot, and what is missing?
3. What important consideration did all five responses miss?

Reference responses only by letter. Evaluate reasoning and evidence, not writing style.
```

Do not de-anonymize responses until every review is complete.

### 4. Synthesize the verdict

Act as chairman or delegate synthesis to a fresh worker when capacity and context permit. Provide the chairman with the framed question, the de-anonymized advisor responses, and all peer reviews.

Weight arguments by reasoning, evidence, relevance, and robustness rather than vote count. The chairman may side with a minority view when it is better supported. Preserve meaningful disagreement instead of forcing false consensus. Distinguish verified facts, assumptions, and unresolved uncertainty.

Produce exactly these sections:

```markdown
## Council Verdict: {short topic}

### Where the Council Agrees
{independently convergent, high-confidence points}

### Where the Council Clashes
{material disagreements, the reasoning on each side, and what would resolve them}

### Blind Spots the Council Caught
{important issues surfaced by cross-review}

### The Recommendation
{one clear recommendation with concise reasoning and any decisive assumptions}

### The One Thing to Do First
{one concrete next action}
```

Avoid an "it depends" conclusion. If uncertainty prevents a responsible final choice, recommend the smallest action that most efficiently resolves the decisive uncertainty.

### 5. Present and optionally preserve the result

Return the verdict directly in the conversation. Keep it scannable and include evidence or file references when they materially support the decision.

Do not create reports, transcripts, or other files unless the user asks. If requested, save a Markdown transcript in a user-approved project location containing the framed question, advisor responses, anonymization mapping, peer reviews, and final verdict.

## Quality checks

Before presenting the verdict, confirm that:

- all five distinct advisor lenses contributed;
- advisors did not see one another's analyses;
- reviewers saw anonymized responses only;
- the verdict reflects evidence and reasoning rather than majority vote;
- disagreements and unknowns remain visible;
- the recommendation is direct and the first action is singular;
- no unsupported facts were introduced during synthesis.
