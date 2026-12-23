/* Run before every release. Prints what to fix in the content files and stops the release if anything is wrong. */
import { readdirSync } from "node:fs";
import { readContentFiles } from "../src/lib/content";
import { buildContent } from "../src/lib/content/build";

const { content, issues } = buildContent(readContentFiles(), new Set(readdirSync("public/pictures")));

if (issues.length > 0) {
  console.error(`\n${issues.length === 1 ? "1 thing" : `${issues.length} things`} to fix. The live site has not changed.\n`);
  for (const issue of issues) console.error(`  content/${issue.file}: ${issue.message}`);
  console.error("");
  process.exit(1);
}
console.log(`Content is ready: ${content.topics.length} topics, ${content.projects.length} projects, ${content.entries.length} journal entries.`);
