import { selectStorageBackend } from "./wrap-store";
import { createWrapWorkflow } from "./wrap-workflow.server";

export async function getWrapWorkflow() {
  // Netlify provides SITE_ID and the Blobs context at runtime. An explicit
  // override is useful for local Netlify development, never a browser setting.
  const configuredBackend = process.env["CHATWRAP_STORAGE"];
  const siteId = process.env["SITE_ID"];
  const backend = selectStorageBackend({
    ...(configuredBackend ? { backend: configuredBackend } : {}),
    ...(siteId ? { siteId } : {}),
    blobsContext: Boolean(process.env["NETLIFY_BLOBS_CONTEXT"] || globalThis.netlifyBlobsContext),
  });
  if (backend === "netlify-blobs") {
    const { createNetlifyWrapStore } = await import("./netlify-wrap-store.server");
    return createWrapWorkflow(createNetlifyWrapStore());
  }
  const { createCloudWrapStore } = await import("./cloud-wrap-store.server");
  return createWrapWorkflow(createCloudWrapStore());
}
