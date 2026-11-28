import { Marked } from "/vendor/marked.js";
import DOMPurify from "/vendor/purify.js";

const marked = new Marked({ gfm: true, breaks: false });

// Agent replies are untrusted: sanitize, and open links in a new tab.
DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A") {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  }
});

/** @param {string} text */
export function renderMarkdown(text) {
  return DOMPurify.sanitize(/** @type {string} */ (marked.parse(text ?? "")));
}
