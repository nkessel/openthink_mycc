// A friendly invitation to give feedback on something new, in place of a warning that it's unfinished.
import { h } from "./dom";
import { openFeedback } from "./feedbackbtn";

/** "<what> is new and still taking shape. <ask> →", opening the note to the map team (the About page's Contact us
 *  form if the note can't open here). Dec 6: no Google feedback form any more. */
export function feedbackBid(what: string, ask = "What would make it more useful?"): HTMLElement {
  const lead = h("span", { class: "fb-lead" }, `${what} is new and still taking shape.`);
  const a = h("a", { class: "feedback-bid", href: "about#contact", title: "Write to the map team" },
    h("span", { class: "fb-dot", "aria-hidden": "true" }), lead, " ", h("span", { class: "fb-ask" }, `${ask} Tell us →`));
  a.addEventListener("click", (e) => {
    const me = e as MouseEvent;
    if (!me.metaKey && !me.ctrlKey && !me.shiftKey && openFeedback(what)) e.preventDefault();
  });
  return a;
}
