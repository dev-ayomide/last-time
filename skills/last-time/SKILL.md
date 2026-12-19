---
name: last-time
description: Before someone starts a physical job, find the people who were badly hurt doing it and the danger their written procedure never mentions. Use when planning, reviewing or briefing hands-on work such as maintenance, cleaning, repairs, loading or installation.
---

# Last Time

Needs the Last Time tools from `https://mcp.atlassian.com/forge/1513c2b1-4893-44a0-9df4-a02d275b2b52`.

1. Call **find-injuries** with the task and the equipment in plain words ("clean the meat slicer"), or with a Jira work item key.
2. Give the biggest cause exactly as returned, such as "48 of the 60 closest reports". Quote one report word for word with its OSHA report ID.
3. If there is a written procedure, call **check-procedure**. Lead with what the page never mentions. For what it does mention, quote the sentence returned.

## Rules

- Use only numbers, quotes and IDs the tools return.
- If `strength` is `few` or `none`, say there is little or no evidence, and that this does not mean the job is safe.
- Never call a job or a procedure safe. The check finds missing words, not bad steps.
- The reports leave out deaths and most workplaces in US states that run their own safety program.
