import { execSync } from "child_process";

function run(cmd, env = process.env) {
  execSync(cmd, { stdio: "inherit", env });
}

run("npx prisma generate");

if (process.env.VERCEL === "1") {
  const pgUrl = [
    process.env.POSTGRES_URL_NON_POOLING,
    process.env.DATABASE_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL,
  ].find(
    (v) =>
      typeof v === "string" &&
      (v.startsWith("postgresql://") || v.startsWith("postgres://"))
  );

  if (pgUrl) {
    console.log("Running prisma db push against production PostgreSQL...");
    run("npx prisma db push --skip-generate --accept-data-loss", {
      ...process.env,
      DATABASE_URL: pgUrl,
    });
  } else {
    console.warn("No PostgreSQL URL found in Vercel build env; skipping prisma db push.");
  }
}

run("npx next build");
