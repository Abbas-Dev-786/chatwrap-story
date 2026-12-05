# Netlify hosting

- [x] Prepare Netlify Functions hosting with the existing deployment integration.
- [x] Add deployment readiness checks and tests; preserve the current preview and privacy rules.
- [x] Connect and deploy the Netlify site — user deployed https://chatwrapp.netlify.app/.
- [x] Implement private Netlify-native storage for approved wraps and the publish/share/manage workflow; preserve Lovable preview storage.
- [x] Add backend privacy, management-token, and link-disable tests; 19 targeted tests passed.
- [x] Verify a fictional chat-file import, publication, direct share refresh, secret-link disable and re-enable in the Lovable preview.
- [ ] Verify publication, direct share-link refresh, and management on Netlify — blocked on redeploying the updated commit and access to the live Netlify runtime; native storage tests currently use a mocked client.
- [ ] Clarify whether “I workflow” means AI-written stories — awaiting the user's answer; do not send raw chats to AI.