# Genetics and Plant Breeding — content update scripts

These scripts update the English Strapi single type  
`api::genetics-and-plant-breeding-department.genetics-and-plant-breeding-department`.

They use whatever database the current Strapi `.env` points to (localhost or Coolify).

## Preconditions

1. Create the EN **Genetics and Plant Breeding Department** entry once in Strapi Admin (hero stub is enough) if it does not exist. Prefer slug `genetics-and-plant-breeding-department` (or `genetics-and-plant-breeding`).
2. Enable Public role **find** for this content type (Settings → Users & Permissions → Public). Without it the frontend returns 404.
3. Stop any conflicting Strapi process if the script cannot bind/load the app (same pattern as Plant Science / RRCA / BAP / AEU / PPM / RTDD / ARU / BM scripts).
4. Upload images and the overview video in CMS section by section after the text is written (scripts preserve existing media when present).
5. Avoid saving Achievements / Publications components with empty required fields (e.g. blank `sectiontitle`) — that blocks later script publishes.
6. Scripts omit empty optional strings (`researchteam`, `description`, `closingparagraph`) instead of sending `null` (Coolify Yup validation).

## Run order

From `rrisl-backend`:

```bash
npm run update-gpb-overview
npm run update-gpb-staff
npm run update-gpb-research-highlights
npm run update-gpb-current-research-projects
npm run update-gpb-services
npm run update-gpb-achievements
npm run update-gpb-publications
npm run update-gpb-recommendations
```

## Coolify

1. Deploy / sync this backend code to the Coolify Strapi service (include `_publications-data.js`).
2. Open the backend container terminal (`docker exec` / Coolify terminal).
3. `cd` to the app root (where `package.json` lives).
4. Ensure the EN department document exists and Public `find` is enabled on the server.
5. Run the same `npm run update-gpb-*` commands in the order above.

Recommendations are enabled with clone-recommendation titles only (poster matrices stay for CMS images). Achievements include Awards, Grants, and Programme Achievements. Staff includes Experimental Officers and Technical Officers.
