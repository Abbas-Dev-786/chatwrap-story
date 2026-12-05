const required = [
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
];

const missing = required.filter((name) => !process.env[name]?.trim());

if (missing.length) {
  console.error(`Netlify deployment is not ready. Missing environment variables: ${missing.join(", ")}.`);
  console.error("See README.md: Netlify deployment. Existing Lovable Cloud server credentials cannot be exported.");
  process.exit(1);
}

console.log("Netlify environment checks passed. No credential values were logged.");