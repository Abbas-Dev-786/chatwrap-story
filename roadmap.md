# Netlify hosting

- [x] Prepare Netlify Functions hosting with the existing deployment integration.
- [x] Add deployment readiness checks and tests; preserve the current preview and privacy rules.
- [x] Connect and deploy the Netlify site — user deployed https://chatwrapp.netlify.app/.
- [x] Implement private Netlify-native storage for approved wraps and the publish/share/manage workflow; preserve Lovable preview storage.
- [x] Add backend privacy, management-token, and link-disable tests; 19 targeted tests passed.
- [x] Verify a fictional chat-file import, publication, direct share refresh, secret-link disable and re-enable in the Lovable preview.
- [x] Verify publication, direct share-link refresh, and management on the live Netlify site — passed with a fictional sample on 2026-12-05; verification wrap left disabled.
- [x] Clarify workflow scope — user requested the complete product, including AI and production-readiness.
- [x] Harden import parsing, chronological analysis, name hiding, publishing validation/retries, browser-storage failures, and management recovery.
- [x] Add optional, secret-link-authorized AI caption suggestions with explicit consent and review; real generation and edited-copy publication passed in preview.
- [x] Add a browser-only saved-wraps page for private-link recovery.
- [x] Verify mobile player/quiz, failed publishing and management recovery, and saved-link navigation; complete regression suite passed.
- [ ] Verify the latest changes on Netlify — blocked on redeploying this commit.
- [ ] Enable and verify AI on Netlify — blocked on private Gateway configuration, owner spending limits, and platform abuse protection; AI remains off there.
- [ ] Complete operational launch checks — load/abuse testing, backup/recovery drills and physical-device coverage require deployment access and operational setup.