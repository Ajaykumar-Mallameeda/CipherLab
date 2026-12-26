export const topologyChallenges = [
  [
    "route",
    "Establish a route",
    "Deliver a message by completing the Relay link.",
  ],
  [
    "protect",
    "Protect a message",
    "Encrypt for Bob and verify the recovered value.",
  ],
  [
    "compare",
    "Compare visible payloads",
    "Compare which information is visible in each transmission mode.",
  ],
  [
    "certificate",
    "Establish certificate trust",
    "Connect an authority and verify the recipient’s certificate.",
  ],
] as const;

export function topologyChallengeKey(account: string, challenge: string) {
  return `cipherlab-topology-challenge-v1:${account}:${challenge}`;
}
