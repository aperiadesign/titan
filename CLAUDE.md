<!-- aperia-ds5:start (written by `npx aperia-ds5 init`, which replaces this block) -->
## UI

Before building, changing or reviewing any UI, use the aperia-ds5:design skill and finish with its screenshot review.
The skill reads the design pages live from https://aperia-ds5.vercel.app/llms.txt.
If the skill is not loaded, read node_modules/aperia-ds5/plugins/aperia-ds5/skills/design/SKILL.md and follow it.
<!-- aperia-ds5:end -->

## Docs

Put every doc in docs/, in a folder named for its topic, with lowercase words joined by "-", such as docs/design-drafts/dialog.md.
Only README.md, CLAUDE.md and AGENTS.md stay at the root. scripts/docs-folder.test.mjs checks this before each push.
