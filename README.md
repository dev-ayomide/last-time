# Last Time

**Before you start a job, see the people who got hurt doing it.**

Type a job, or open a Jira work item. Last Time searches 106,827 real severe injury reports, shows who was hurt doing that work, and tells you which danger your Confluence procedure never mentions. Then it writes the one-minute briefing to read to your crew.

Built for Codegeist 2026 on Atlassian Forge.

## Try it in two minutes

1. Open **Apps → Last Time** in Jira. Press **Clean the gutters**. Each black dot is one person. Use the arrows to read what happened to them.
2. Scroll down and press **Add the sample job**. It creates one Jira work item and one Confluence page, both marked as samples.
3. Last Time opens that job, finds the procedure and shows its gap: 48 of the 60 closest reports are people caught in or hit by a running machine, and the page never says to make sure the machine cannot start.
4. Press **Add this warning to the page**, then **Post briefing**. Both are real changes in Confluence and Jira, made as you.
5. If your site has Rovo, choose the **Last Time** agent and ask: *We're replacing the conveyor roller today. Who got hurt, and does our procedure cover it?*

You can also open any work item and expand **Last Time** under Apps in the right-hand panel.

Notes:
- On a site with no Confluence space, Last Time checks the sample steps without a page. Create a space and reload to try **Add this warning to the page**.
- Pressing **Add the sample job** again resets the sample page, so you can repeat the demo.
- The first search after a quiet period can take several seconds while Forge starts the app.
- Jira sometimes shows "Installation failed" after a successful install. Refresh the page and check the Apps menu.

## How it works

| What you see | How it is built | Code |
|---|---|---|
| The figure | One WebGL dot per report, placed by the injured body part | `ui/body.js` |
| The search | Keyword ranking plus a check that the words describe the *task*, not the surroundings. No AI | `shared/engine.js` |
| The first answer | A Forge function searches reports packed inside the app. The browser then loads its own copy | `src/index.js`, `ui/app.js` |
| The procedure gap | Compares the causes of these injuries with the wording of your page, and quotes the sentence when it is covered | `shared/hazards.js` |
| The warning and the briefing | Confluence and Jira REST calls made as the signed-in user | `src/index.js`, `shared/adf.js` |
| The Rovo agent | Three actions. It may use only the numbers and quotes they return | `manifest.yml`, `resource/prompts/agent.txt` |
| Other AI tools | Two read-only actions offered through `rovo:mcp` | `manifest.yml` |

Nothing is sent outside Atlassian. There is no server, no outside AI service and no tracking.

## Use it from other AI tools

Last Time also works from your own Rovo agents and from outside AI tools, through `rovo:mcp`. Both tools are read-only.

**In a Rovo Studio agent:** create or edit an agent, choose **Add tools**, then **Last Time** under Connected apps.

**In an outside AI tool:**
1. An admin opens Atlassian Administration, then **Apps → Sites → your site → Connected apps → Last Time → View app details → Tools**, and turns the tools on. Jira and Confluence each have their own switch. Turn on both.
2. Add this server to your tool: `https://mcp.atlassian.com/forge/1513c2b1-4893-44a0-9df4-a02d275b2b52`. In Claude Code: `claude mcp add --transport http last-time https://mcp.atlassian.com/forge/1513c2b1-4893-44a0-9df4-a02d275b2b52`
3. Sign in to Atlassian when asked.

[skills/last-time/SKILL.md](skills/last-time/SKILL.md) tells the AI tool how to use the results honestly.

## What it will not do

- **Pretend.** If nothing matches, it says so, and says that does not mean the job is safe. It never fills the list with unrelated reports.
- **Be fooled easily.** "Turn off the lights" is not locking out a machine. 53 tricky sentences are tested in `test/procedure.test.mjs`.
- **Approve a job.** It finds missing words. It cannot tell you that a step is good enough.
- **Name anyone.** Employer names, addresses and map locations were removed before the data went into the app.

## The data

US Occupational Safety and Health Administration (OSHA) [Severe Injury Reports](https://www.osha.gov/severe-injury-reports), January 2015 to December 2025. Employers must report work injuries that lead to a hospital stay, an amputation or the loss of an eye. The reports leave out deaths and most workplaces in states that run their own safety program. OSHA has not endorsed this app.

Before building, we tried 20 everyday job titles. With a plain word search, 16 returned clearly relevant injuries, judged by reading the top results. The four failures shaped the search in the app, and are why weak matches are labelled as weak.

## Run it

Needs Node 22 or later and the Forge CLI.

```
npm install
npm test          # 70 tests: search, procedure check and server
npm run build     # builds the interface into static/app
forge deploy
```

To rebuild the data, put the OSHA CSV in `data-src/` and run `npm run data`. `npm run preview` builds a version that opens in a normal browser.
