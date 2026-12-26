
import { rsaExperiment } from "../../../packages/crypto-education";
import { rsaScenes } from "../features/visual-teaching/scene-registry";

const base = "/workspace/cryptography";
const decimal = /^\d{1,9}$/;
const token = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export const defaultDraft = { p: "61", q: "53", e: "17", m: "65" };
export type RsaDraft = typeof defaultDraft;
type Destination = "studio" | "sandbox";

export function lessonPath(scene: string) {
  return `${base}/learn/rsa/${scene}`;
}

export function sceneIntent(path: string, search: URLSearchParams) {
  const named = path.match(/\/learn\/rsa\/([^/]+)\/?$/)?.[1] ?? search.get("scene");
  return rsaScenes.find(({slug}) => slug === (named === "orientation" ? "start" : named))?.slug;
}

export function validScene(value: unknown): value is string {
  return rsaScenes.some(({slug}) => slug === value);
}

export interface ExperimentTransfer {
  version: 1;
  origin: "teaching" | "studio" | "legacy";
  destination: Destination;
  scene: string | null;
  draft: RsaDraft;
  bits: number;
  primeBits: { p: number; q: number };
  result: { source: "shared-textbook-rsa"; n: string; phi: string; d: string; ciphertext: string; recovered: string };
}

export function experimentTransfer(
  draft: RsaDraft, bits: number, origin: ExperimentTransfer["origin"], destination: Destination, scene: string | null,
): ExperimentTransfer {
  if (!Object.values(draft).every(value => typeof value === "string" && decimal.test(value))) {
    throw new Error("Enter whole-number RSA parameters before transferring.");
  }
  if (!Number.isInteger(bits) || bits < 3 || bits > 8) throw new Error("Invalid prime generator bit length.");
  if ((scene !== null && !validScene(scene)) || (origin === "teaching" && scene === null)) {
    throw new Error("Unknown origin scene.");
  }
  const { n, phi, d, ciphertext, recovered } = rsaExperiment(draft.p, draft.q, draft.e, draft.m);
  return {
    version: 1, origin, destination, scene, draft: { p: draft.p, q: draft.q, e: draft.e, m: draft.m }, bits,
    primeBits: { p: BigInt(draft.p).toString(2).length, q: BigInt(draft.q).toString(2).length },
    result: { source: "shared-textbook-rsa", n: String(n), phi: String(phi), d: String(d), ciphertext, recovered },
  };
}

export function transferLink(account: string, transfer: ExperimentTransfer) {
  const id = crypto.randomUUID();
  sessionStorage.setItem(`cipherlab-transfer-v1:${account}:${id}`, JSON.stringify(transfer));
  return `${base}/${transfer.destination}?transfer=${id}`;
}

export function readTransfer(account: string, route: Destination, query: URLSearchParams) {
  const id = query.get("transfer");
  if (id !== null) {
    if (!token.test(id)) throw new Error("Invalid experiment transfer reference.");
    const key = `cipherlab-transfer-v1:${account}:${id}`;
    const raw = sessionStorage.getItem(key);
    if (!raw) throw new Error("This transfer is unavailable for this account or tab.");
    const transfer = JSON.parse(raw) as ExperimentTransfer;
    if (!transfer || transfer.version !== 1 || transfer.destination !== route ||
      !["teaching", "studio", "legacy"].includes(transfer.origin)) throw new Error("Unsupported experiment transfer.");
    return {
      transfer: experimentTransfer(transfer.draft, transfer.bits, transfer.origin, route, transfer.scene),
      appliedKey: key + ":applied",
    };
  }
  const fields = ["p", "q", "e", "m"] as const;
  if (!fields.some(field => query.has(field))) return undefined;
  if (!fields.every(field => query.getAll(field).length === 1)) throw new Error("Incomplete experiment transfer.");
  const draft = {p: query.get("p")!, q: query.get("q")!, e: query.get("e")!, m: query.get("m")!};
  return {
    transfer: experimentTransfer(draft, Number(query.get("bits") ?? 6), "legacy", route, null),
    appliedKey: `cipherlab-transfer-v1:${account}:legacy:${route}:${draft.p}:${draft.q}:${draft.e}:${draft.m}:${query.get("bits") ?? 6}`,
  };
}
