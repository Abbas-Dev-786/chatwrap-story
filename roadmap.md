# Netlify hosting

## Text and ZIP imports
- [x] Accept .txt and .zip exports privately; ignore media, offer a choice for multiple chats, and handle invalid archives safely.
- [x] Test archive extraction and verify the import-to-review flow in the browser — 65 tests passed; desktop/mobile ZIP import, multiple-chat selection, invalid-archive errors and TXT recovery passed without page errors or raw-chat network requests.

## Local conversation understanding
- [x] Add optional browser-only WebLLM analysis, bounded conversation windows, and evidence-validated cards.
- [x] Add model download progress, cancellation, capability checks, and safe local fallback.
- [x] Test privacy, evidence validation, fallback, and the import-to-review flow; desktop/mobile import and model-download failure recovery passed without page errors.
- [ ] Verify real GPU model generation — blocked on a WebGPU-capable device; sandbox Chromium has no GPU adapter. Redeploy to Netlify before testing the new option there.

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