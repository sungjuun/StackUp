import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve, relative, isAbsolute } from "node:path";
function withDB(fn) {
  const file = resolve(
    /*turbopackIgnore: true*/ process.env.FEEDBACK_DB ||
      ".data/feedback.sqlite",
  );
  const rel = relative(resolve("public"), file);
  if (!rel.startsWith("..") && !isAbsolute(rel))
    throw Error("DB는 public 밖에 두세요.");
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  try {
    db.exec(`PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS feedback(id INTEGER PRIMARY KEY, slug TEXT NOT NULL, message TEXT NOT NULL, received TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
CREATE INDEX IF NOT EXISTS feedback_article ON feedback(slug,id)`);
    return fn(db);
  } finally {
    db.close();
  }
}
export function save(slug, message) {
  withDB((db) =>
    db
      .prepare("INSERT INTO feedback(slug,message) VALUES (?,?)")
      .run(slug, message),
  );
}
export function list(slug) {
  return withDB((db) =>
    db
      .prepare(
        "SELECT slug,received,message FROM feedback WHERE slug=? ORDER BY id DESC",
      )
      .all(slug),
  );
}
