import type { WorkbenchEvent } from "../../../../packages/contracts/workbench";
import type { rsaExperiment } from "../../../../packages/crypto-education";
import { rsaScenes } from "./scene-registry";

export type RendererMode = "spatial" | "mathematics" | "hybrid" | "isometric";
export type ActorId = "alice" | "bob" | "relay" | "eve" | "ca";
export type OperandId =
  "p" | "q" | "n" | "phi" | "e" | "d" | "m" | "c" | "recovered";
export const actors: {
  id: ActorId;
  label: string;
  role: string;
  zone: string;
}[] = [
  { id: "alice", label: "Alice", role: "Sender", zone: "Alice trust boundary" },
  {
    id: "bob",
    label: "Bob",
    role: "Recipient and key owner",
    zone: "Bob trust boundary",
  },
  {
    id: "relay",
    label: "Relay",
    role: "Network forwarding",
    zone: "Observable channel",
  },
  {
    id: "eve",
    label: "Eve",
    role: "Passive observer",
    zone: "Outside trusted endpoints",
  },
  {
    id: "ca",
    label: "CA",
    role: "Certificate authority",
    zone: "Separate authority boundary",
  },
];

export const sceneDescriptors = rsaScenes.map((scene) => ({
  id: scene.slug,
  mode: (["keys", "encrypt", "decrypt", "summary"].includes(scene.slug)
    ? "hybrid"
    : scene.kind === "math" || scene.kind === "quiz"
      ? "mathematics"
      : "spatial") as RendererMode,
  proof: scene.slug === "start" || scene.slug === "modulus",
}));

export interface SemanticEvent extends WorkbenchEvent {
  id: string;
  scene: string;
  actor: ActorId;
  source?: ActorId;
  destination?: ActorId;
  edge?: string;
  operands: OperandId[];
  payload: { label: string; value: string };
  caption: string;
}

export function proofEvents(
  scene: string,
  result: ReturnType<typeof rsaExperiment>,
  runId: string,
): SemanticEvent[] {
  const event = (
    sequence: number,
    actor: ActorId,
    operands: OperandId[],
    payload: SemanticEvent["payload"],
    caption: string,
    destination?: ActorId,
  ): SemanticEvent => ({
    version: 1,
    runId,
    sequence,
    id: `${scene}:${sequence}`,
    operation: scene,
    scene,
    state: "completed",
    actor,
    source: destination ? actor : undefined,
    destination,
    edge: destination ? `${actor}-${destination}` : undefined,
    operands,
    payload,
    caption,
    value: caption,
  });
  const { p, q, n, e, ciphertext, recovered } = result;
  if (scene === "modulus")
    return [
      event(
        1,
        "bob",
        ["p", "q"],
        { label: "Validated primes", value: `p = ${p}, q = ${q}` },
        `Bob selects distinct primes p = ${p} and q = ${q}.`,
      ),
      event(
        2,
        "bob",
        ["p", "q", "n"],
        { label: "Modulus n", value: String(n) },
        `n = ${p} × ${q} = ${n}`,
      ),
    ];
  if (scene === "start")
    return [
      event(
        1,
        "bob",
        ["e", "n"],
        { label: "Public key", value: `(${e}, ${n})` },
        `Bob shares public key (${e}, ${n}) with Alice. His private key stays inside his trust boundary.`,
        "alice",
      ),
      event(
        2,
        "alice",
        ["m", "e", "n", "c"],
        { label: "Ciphertext c", value: ciphertext },
        `Alice computes c = ${recovered}^${e} mod ${n} = ${ciphertext}.`,
      ),
      event(
        3,
        "alice",
        ["c"],
        { label: "Ciphertext c", value: ciphertext },
        `Alice sends ciphertext ${ciphertext} to Bob over the observable channel.`,
        "bob",
      ),
      event(
        4,
        "bob",
        ["c", "d", "n", "recovered"],
        { label: "Recovered message", value: recovered },
        `Bob recovers ${recovered}. Round-trip equality is an instructor comparison.`,
      ),
    ];
  return [];
}
