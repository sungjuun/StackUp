import { list } from "../lib/db.mjs";
const slug = process.argv[2];
if (!slug) {
  console.error("사용법: npm run feedback -- nginx-502");
  process.exitCode = 1;
} else console.log(JSON.stringify(list(slug), null, 2));
