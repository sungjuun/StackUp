// Pulls the interview framing out of an article's markdown: the short answer
// guide blockquote and the follow-up questions under "꼬리질문과 해설".
const GUIDE = /^> \*\*짧은 답변 가이드\*\*[ \t]*\n((?:>.*\n?)+)/m;
export const anchor = (text: string) =>
  "q-" +
  text
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .toLowerCase();
export function interview(markdowns: string[]) {
  const all = markdowns.join("\n");
  const guide = all
    .match(GUIDE)?.[1]
    .split("\n")
    .map((line) => line.replace(/^>\s?/, "").trim())
    .filter(Boolean)
    .join(" ");
  const tail = all.split(/^## 꼬리질문과 해설\s*$/m)[1] ?? "";
  const followUps = [...tail.split(/^## /m)[0].matchAll(/^### (.+)$/gm)].map(
    ([, text]) => ({ text: text.trim(), id: anchor(text) }),
  );
  return { guide, followUps };
}
export const withoutGuide = (markdown: string) => markdown.replace(GUIDE, "");
