import { execFileSync } from "node:child_process";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const base = process.argv[2];
const paths = new Set(git("ls-files", "-z").split("\0"));
if (base) {
  const sha = git(
    "rev-parse",
    "--verify",
    "--end-of-options",
    base + "^{commit}",
  ).trim();
  const history = git(
    "log",
    "--format=",
    "--name-only",
    "--diff-filter=AMT",
    "--no-renames",
    "-m",
    "-z",
    sha + "..HEAD",
  );
  for (const path of history.split("\0")) paths.add(path);
}
for (const path of paths) {
  const reserved =
    /(^|\/)(evidence|screenshots?|recordings?|playwright-report|test-results)(\/|$)/i;
  const media = /\.(png|jpe?g|webp|avif|gif|mp4|webm|mov|mkv|avi|apng)$/i;
  if (
    reserved.test(path) ||
    (media.test(path) && !path.startsWith("assets/"))
  ) {
    console.error(
      "Verification files belong in Islo Knowledge. Shipped media belongs in assets/.",
      JSON.stringify(path),
    );
    process.exitCode = 1;
  }
}
