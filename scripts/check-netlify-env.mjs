const backend = process.env["CHATWRAP_STORAGE"]?.trim() || "netlify-blobs";
if (!["netlify-blobs", "cloud"].includes(backend)) {
  console.error("Netlify deployment is not ready. Unknown CHATWRAP_STORAGE setting.");
  process.exit(1);
}

// Native Netlify storage is provisioned at runtime, not with an exported
// Lovable Cloud credential. The Cloud mode is only for a backend you control.
const required = backend === "cloud" ? ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"] : [];

const missing = required.filter((name) => !process.env[name]?.trim());

if (missing.length) {
  console.error(
    `Netlify deployment is not ready. Missing environment variables: ${missing.join(", ")}.`,
  );
  console.error(
    "See README.md: Netlify deployment. Existing Lovable Cloud server credentials cannot be exported.",
  );
  process.exit(1);
}

console.log(
  `Netlify environment checks passed for ${backend}. Runtime storage access still needs deployment verification.`,
);
