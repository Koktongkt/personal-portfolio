import { isLook, LOOKS, type Look } from "@/lib/bot/looks";
import type { Place, Tree } from "./tree";

export type Result = { go: string } | { bot: "on" | "off" | Look } | { error: string } | null;

const has = (record: object, key: string) => Object.prototype.hasOwnProperty.call(record, key);
const placeAt = (tree: Tree, href: string): Place => (has(tree.places, href) ? tree.places[href] : tree.places["/"]);
const childrenOf = (tree: Tree, href: string): string[] => (has(tree.children, href) ? tree.children[href] : []);
const fileName = (place: Place) => (place.kind === "file" ? `${place.name}.md` : place.name);

export function promptPath(tree: Tree, href: string): string {
  const place = placeAt(tree, href);
  if (place.href === "/" || place.href === "/help") return "~";
  return `~${place.kind === "file" ? place.parent : place.href}`;
}

/** Where `cd ..` leads: the folder the visitor came from if it lists this item, otherwise the item's own folder. */
export function backFrom(tree: Tree, href: string, cameFrom: string | null): string {
  if (cameFrom && childrenOf(tree, cameFrom).includes(href)) return cameFrom;
  return placeAt(tree, href).parent ?? "/";
}

/** Follows a typed path such as "../market-town" or "~/work". Names are unique, so any known name is found. */
function follow(tree: Tree, here: string, cameFrom: string | null, path: string): string | null {
  const clean = path.toLowerCase().replace(/\/+$/, "");
  const steps = clean.split("/").filter((step) => step !== "" && step !== ".");
  let at = placeAt(tree, here).href;
  let from = cameFrom;
  if (path.startsWith("/") || steps[0] === "~") at = "/";
  for (const step of steps) {
    if (step === "~") continue;
    if (step === "..") {
      at = backFrom(tree, at, from);
    } else {
      const name = step.replace(/\.md$/, "");
      const found = Object.values(tree.places).filter((place) => place.name === name);
      const next = found.find((place) => place.parent === at) ?? found[0];
      if (!next) return null;
      at = next.href;
    }
    from = null;
  }
  return at;
}

export function run(tree: Tree, here: string, cameFrom: string | null, text: string): Result {
  const [typed, ...rest] = text.trim().split(/\s+/);
  if (!typed) return null;
  const name = typed.toLowerCase();
  const target = rest.join(" ");
  const place = placeAt(tree, here);

  if (name === "home" && !target) return { go: "/" };
  if (name === "ls" || name === "clear") return { go: has(tree.children, place.href) ? place.href : backFrom(tree, place.href, cameFrom) };
  if ((name === "back" || name === "..") && !target) return { go: backFrom(tree, place.href, cameFrom) };

  if (name === "cd" || name === "cat" || name === "open") {
    if (!target) return name === "cd" ? { go: "/" } : { error: `${name}: add a name` };
    const href = follow(tree, here, cameFrom, target);
    if (!href) return { error: `not found: ${target}` };
    if (name === "cat" && tree.places[href].kind === "folder") return { error: `${target} is a folder. Use cd ${target}.` };
    return { go: href };
  }

  const direct = target ? undefined : Object.values(tree.places).find((candidate) => candidate.name === name.replace(/\/$/, ""));
  if (name === "bot" && !direct) {
    const wish = target.toLowerCase() || "on";
    return wish === "on" || wish === "off" || isLook(wish) ? { bot: wish } : { error: `bot: use ${LOOKS.join(", ")} or off` };
  }
  return direct ? { go: direct.href } : { error: `command not found: ${typed}. Type help.` };
}

/** What Tab fills in, or null when nothing fits. Nearby names come first. */
export function complete(tree: Tree, here: string, text: string): string | null {
  const typed = text.toLowerCase().trimStart();
  if (!typed) return null;
  const place = placeAt(tree, here);
  const all = Object.values(tree.places).filter((candidate) => candidate.href !== "/");
  const [verb, ...rest] = typed.split(" ");

  if (["cd", "cat", "open"].includes(verb) && rest.length > 0) {
    const partial = rest.join(" ");
    const wanted = (candidate: Place) => verb === "open" || (verb === "cat") === (candidate.kind === "file");
    const near = childrenOf(tree, place.href).map((href) => tree.places[href]);
    const beside = place.parent ? childrenOf(tree, place.parent).map((href) => tree.places[href]) : [];
    const options = partial.startsWith("../")
      ? beside.filter(wanted).map((candidate) => `../${fileName(candidate)}`)
      : partial.startsWith("~/")
        ? all.filter(wanted).map((candidate) => `~${candidate.parent === "/" ? "" : candidate.parent}/${fileName(candidate)}`)
        : [...near, ...beside, ...all].filter(wanted).map(fileName);
    const match = options.find((option) => option !== partial && option.startsWith(partial));
    return match ? `${verb} ${match}` : null;
  }
  const words = ["help", "ls", ...all.filter((candidate) => candidate.parent === "/").map((candidate) => candidate.name), "bot"];
  return words.find((word) => word !== typed && word.startsWith(typed)) ?? null;
}

/** The command a click types. Always one that `run` takes to the same place. */
export function commandFor(tree: Tree, here: string, target: string, cameFrom: string | null): string {
  const to = placeAt(tree, target);
  const from = has(tree.places, here) ? tree.places[here] : null;
  const verb = to.kind === "file" ? "cat" : "cd";
  const isNear = from && (childrenOf(tree, from.href).includes(to.href) || to.parent === from.href);
  const isBeside = from && from.parent !== "/" && from.parent === to.parent;

  if (to.href === "/help") return "help";
  if (from && from.href !== "/" && backFrom(tree, from.href, cameFrom) === to.href) return "cd ..";
  if (to.href === "/") return "cd ~";
  if (isNear || (isBeside && to.kind === "file")) return `${verb} ${fileName(to)}`;
  if (isBeside) return `cd ../${to.name}`;
  return `${verb} ~${to.parent === "/" ? "" : to.parent}/${fileName(to)}`;
}
