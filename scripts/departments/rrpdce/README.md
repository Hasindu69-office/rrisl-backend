# RRPD&CE — content update scripts

These scripts update the English Strapi single type  
`api::raw-rubber-process-development-and-chemical-engineering-department.raw-rubber-process-development-and-chemical-engineering-department`.

They use whatever database the current Strapi `.env` points to (localhost or Coolify).

## Preconditions

1. Create the EN **Raw Rubber Process Development & Chemical Engineering Department** entry once in Strapi Admin (hero stub is enough) if it does not exist. Prefer slug `raw-rubber-process-development-and-chemical-engineering-department` (or `raw-rubber-process-development-and-chemical-engineering`).
2. Enable Public role **find** for this content type (Settings → Users & Permissions → Public). Without it the frontend returns 404.
3. Stop any conflicting Strapi process if the script cannot bind/load the app (same pattern as other department scripts).
4. Upload images and the overview video in CMS section by section after the text is written (scripts preserve existing media when present).
5. Avoid saving Achievements / Publications components with empty required fields (e.g. blank `sectiontitle`) — that blocks later script publishes.
6. Scripts omit empty optional strings (`researchteam`, `description`, `closingparagraph`) instead of sending `null` (Coolify Yup validation).

## Run order

From `rrisl-backend`:

```bash
npm run update-rrpdce-overview
npm run update-rrpdce-staff
npm run update-rrpdce-research-highlights
npm run update-rrpdce-current-research-projects
npm run update-rrpdce-services
npm run update-rrpdce-achievements
npm run update-rrpdce-publications
npm run update-rrpdce-recommendations
```

## Coolify

1. Deploy / sync this backend code to the Coolify Strapi service (include `_publications-data.js`).
2. Open the backend container terminal (`docker exec` / Coolify terminal).
3. `cd` to the app root (where `package.json` lives).
4. Ensure the EN department document exists and Public `find` is enabled on the server.
5. Run the same `npm run update-rrpdce-*` commands in the order above.

Current projects, services, and recommendations are hidden because the source pack has no content for those sections. Research highlights are synthesized from the eight departmental research activities. Achievements include Awards drawn from the research officer biography.
