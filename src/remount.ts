/**
 * Building the map hooks things onto the page outside its own element: listeners on window and document, timers,
 * elements added to <body> (tooltip, feedback button, menus), and display-change callbacks. When newer data arrives
 * after the map is up, main.ts builds a second copy with the new data and fades the old one out (Dec 24: no more
 * page reload). A Scope records those hooks while a copy is being built, so the old copy can be unhooked cleanly.
 */
type Hook = [EventTarget, string, EventListenerOrEventListenerObject, boolean | AddEventListenerOptions | undefined];

let active: Scope | null = null;

/** Called by modules that keep callbacks of their own (display.ts): undo `off` when the copy that made it goes away. */
export function trackDispose(off: () => void): void {
  active?.onDispose(off);
}

export class Scope {
  private hooks: Hook[] = [];
  private timers: number[] = [];
  private nodes: Element[] = [];
  private disposers: (() => void)[] = [];
  private restore: (() => void) | null = null;
  private before: Set<Element> | null = null;

  /** Start recording (synchronous code only: call end() before any await). */
  begin(): void {
    if (this.restore) return;
    const add = EventTarget.prototype.addEventListener;
    const setI = window.setInterval;
    const hooks = this.hooks;
    const timers = this.timers;
    EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, l: EventListenerOrEventListenerObject | null, o?: boolean | AddEventListenerOptions) {
      if (l && (this === window || this === document)) hooks.push([this, type, l, o]);
      return add.call(this, type, l, o);
    };
    window.setInterval = ((handler: TimerHandler, ms?: number, ...args: unknown[]) => {
      const id = setI(handler, ms, ...args);
      timers.push(id);
      return id;
    }) as typeof window.setInterval;
    this.before = new Set(Array.from(document.body.children));
    active = this;
    this.restore = () => {
      EventTarget.prototype.addEventListener = add;
      window.setInterval = setI;
    };
  }

  end(): void {
    if (!this.restore) return;
    this.restore();
    this.restore = null;
    if (active === this) active = null;
    for (const el of Array.from(document.body.children)) if (!this.before?.has(el)) this.nodes.push(el);
    this.before = null;
  }

  onDispose(fn: () => void): void {
    this.disposers.push(fn);
  }

  /** Unhook everything recorded. */
  dispose(): void {
    this.end();
    for (const [t, type, l, o] of this.hooks) t.removeEventListener(type, l, o);
    for (const id of this.timers) clearInterval(id);
    for (const el of this.nodes) el.remove();
    for (const fn of this.disposers) { try { fn(); } catch { /* keep going */ } }
    this.hooks = []; this.timers = []; this.nodes = []; this.disposers = [];
  }
}
