// Builds with accounts turned on against a made-up Supabase address, then runs e2e/accounts.spec.ts.
// The spec answers every request itself, so this never contacts a real project.
import { spawnSync } from "node:child_process";

const env = {
  ...process.env,
  E2E_ACCOUNTS: "1",
  NEXT_PUBLIC_SUPABASE_URL: "https://supabase.e2e.test",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_e2e",
  NEXT_PUBLIC_BILLING_ENABLED: "",
  NEXT_PUBLIC_SIGNUPS_OPEN: "",
};
for (const command of ["npm run build", "npx playwright test e2e/accounts.spec.ts"]) {
  const { status } = spawnSync(command, { stdio: "inherit", shell: true, env });
  if (status !== 0) process.exit(status ?? 1);
}
