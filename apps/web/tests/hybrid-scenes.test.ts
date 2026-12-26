import { expect, test } from "vitest";
import { rsaExperiment } from "../../../packages/crypto-education";
import {
  proofEvents,
  sceneDescriptors,
} from "../features/visual-teaching/scene-model";

test("semantic renderer events preserve exact validated operands and directional payloads", () => {
  const rsa = rsaExperiment("61", "53", "17", "65");
  const roles = proofEvents("start", rsa, "fixture");
  expect(
    roles.map((e) => [e.sequence, e.actor, e.destination, e.payload.value]),
  ).toEqual([
    [1, "bob", "alice", "(17, 3233)"],
    [2, "alice", undefined, "2790"],
    [3, "alice", "bob", "2790"],
    [4, "bob", undefined, "65"],
  ]);
  expect(
    proofEvents("modulus", rsa, "fixture").map((e) => e.payload.value),
  ).toEqual(["p = 61, q = 53", "3233"]);
  expect(
    proofEvents("modulus", rsaExperiment("47", "59", "17", "42"), "next")[1]
      .payload.value,
  ).toBe("2773");
  expect(sceneDescriptors.filter((s) => s.proof).map((s) => s.id)).toEqual([
    "start",
    "modulus",
  ]);
  expect(sceneDescriptors).toHaveLength(16);
});
