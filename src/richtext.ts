// Descriptions with a little formatting (Dec 15, Turibius: "Allow for markdown: bold, italics, links, numbered list,
// and bullets"; Dec 16, MD-2: "Go for standard"). Only these, nothing else from markdown:
//   **bold**   *italic* or _italic_   [link text](https://…)   a bare https://… address
//   lines that start with "- " (or "* ", "• ") → bullets; with "1. " (or "1) ") → a numbered list
//   a blank line → a new paragraph; a single line break is kept.
// Everything is built as DOM nodes from text (never innerHTML of what people typed), and links must be http(s) or
// mailto, so a description can't inject HTML or scripts. Where only plain text fits (hover previews, calendar files,
// search), plainText() drops the marks.

/** The line under each description box in the forms. */
export const FORMAT_HINT = "**bold**  *italic*  1. Numbered  - Bullet  [link](https://…)";

const SAFE_URL = /^(https?:\/\/|mailto:)/i;
// One inline token at a time: [text](url) | **bold** | *italic* | _italic_ | bare URL
const INLINE = /\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*(\*?[^*\n]+?\*?)\*\*|\*([^*\s][^*\n]*?)\*|(^|[^\p{L}\p{N}_])_([^_\n]+?)_(?![\p{L}\p{N}_])|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/gu;

function link(text: string, url: string): Node {
  if (!SAFE_URL.test(url)) return document.createTextNode(text);
  const a = document.createElement("a");
  a.href = url;
  a.textContent = text;
  if (!/^mailto:/i.test(url)) { a.target = "_blank"; a.rel = "noopener noreferrer nofollow ugc"; }
  a.addEventListener("click", (e) => e.stopPropagation()); // a link inside a clickable card opens only the link
  return a;
}

function inline(text: string, into: Node): void {
  let last = 0;
  const re = new RegExp(INLINE.source, "gu"); // its own copy: bold calls inline() again
  for (let m: RegExpExecArray | null; (m = re.exec(text)); ) {
    let start = m.index;
    if (m[6] !== undefined) start += m[5].length; // _italic_ keeps the character before it
    if (start > last) into.appendChild(document.createTextNode(text.slice(last, start)));
    if (m[1] !== undefined) into.appendChild(SAFE_URL.test(m[2]) ? link(m[1], m[2]) : document.createTextNode(m[0])); // other links stay as typed
    else if (m[3] !== undefined) {
      const b = document.createElement("strong");
      inline(m[3], b);
      into.appendChild(b);
    } else if (m[4] !== undefined || m[6] !== undefined) {
      const i = document.createElement("em");
      inline(m[4] ?? m[6], i);
      into.appendChild(i);
    } else if (m[7] !== undefined) into.appendChild(link(m[7], m[7]));
    last = re.lastIndex;
  }
  if (last < text.length) into.appendChild(document.createTextNode(text.slice(last)));
}

const BULLET = /^\s*[-*•]\s+/; // "- ", "* " (standard markdown) or "• "
const NUMBER = /^\s*(\d{1,3})[.)]\s+/;

/** A description as formatted nodes (paragraphs, lists, bold, italic, links). */
export function richText(text: string | null | undefined): DocumentFragment {
  const out = document.createDocumentFragment();
  const lines = String(text ?? "").replace(/\r\n?/g, "\n").split("\n");
  let para: HTMLElement | null = null;
  let list: HTMLElement | null = null;
  for (const line of lines) {
    const bullet = BULLET.exec(line);
    const num = bullet ? null : NUMBER.exec(line);
    if (bullet || num) {
      para = null;
      const tag = bullet ? "ul" : "ol";
      if (!list || list.tagName.toLowerCase() !== tag) {
        list = document.createElement(tag);
        list.className = "rt-list";
        if (num && num[1] !== "1") list.setAttribute("start", num[1]);
        out.appendChild(list);
      }
      const li = document.createElement("li");
      inline(line.slice((bullet || num)![0].length), li);
      list.appendChild(li);
      continue;
    }
    list = null;
    if (!line.trim()) { para = null; continue; }
    if (para) para.appendChild(document.createElement("br"));
    else { para = document.createElement("p"); para.className = "rt-p"; out.appendChild(para); }
    inline(line, para);
  }
  return out;
}

/** The same, as an escaped HTML string, for pages that build their markup as text (confirm.ts). */
export function richHtml(text: string | null | undefined): string {
  const d = document.createElement("div");
  d.appendChild(richText(text));
  return d.innerHTML;
}

/** The description without its marks, for hover previews, calendar files and anything cut to a length. */
export function plainText(text: string | null | undefined): string {
  return String(text ?? "")
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, "$1")
    .replace(/\*\*([^*\n]+?)\*\*/g, "$1")
    .replace(/\*([^*\s][^*\n]*?)\*/g, "$1")
    .replace(/(^|[^\p{L}\p{N}_])_([^_\n]+?)_(?![\p{L}\p{N}_])/gu, "$1$2")
    .replace(/^\s*[-*•]\s+/gm, "• ");
}
