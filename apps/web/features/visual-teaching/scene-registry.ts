export type SceneKind = "channel" | "math" | "trust" | "quiz" | "summary";

export interface SceneMeta {
  slug: string;
  number: number;
  shortTitle: string;
  title: string;
  category: string;
  objective: string;
  explanation: string;
  formula?: string;
  keyIdea: string;
  learningGoals: string[];
  kind: SceneKind;
  captionIdle: string;
  captionActive: string;
}

export const rsaScenes: SceneMeta[] = [
  {
    slug: "start",
    number: 1,
    shortTitle: "Roles",
    title: "Two keys, two roles",
    category: "Orientation",
    objective: "Follow one message from Alice to Bob.",
    explanation:
      "Bob generates a pair of mathematically linked keys. Alice uses Bob’s public key to lock a message; only Bob’s private key unlocks it.",
    keyIdea:
      "Public keys can be shared openly. Real RSA uses security parameters and padding beyond the classroom calculation.",
    learningGoals: [
      "Distinguish public key from private key roles",
      "Inspect Alice and Bob inside their trust boundaries",
    ],
    kind: "channel",
    captionIdle: "Select Alice and Bob to inspect how asymmetric keys work.",
    captionActive:
      "Bob shares the public key openly; the private key never leaves Bob.",
  },
  {
    slug: "actors",
    number: 2,
    shortTitle: "Participants",
    title: "Meet Alice and Bob",
    category: "Orientation",
    objective: "Identify who sends, who receives, and what travels.",
    explanation:
      "Alice holds the plaintext message. Bob owns the private key. Between them sits an untrusted communication channel anyone might observe.",
    keyIdea:
      "Security comes from protecting the message itself, not assuming the network path is secret.",
    learningGoals: [
      "Recognize sender, receiver, and channel boundaries",
      "Explain why ciphertext travels over open networks",
    ],
    kind: "channel",
    captionIdle: "Alice sends over an open channel toward Bob.",
    captionActive:
      "Even if someone watches the wire, only encrypted data should cross it.",
  },
  {
    slug: "primes",
    number: 3,
    shortTitle: "Primes",
    title: "Choose two primes",
    category: "Key generation",
    objective: "Set the prime inputs for Bob’s key pair.",
    explanation:
      "RSA starts with two distinct prime numbers p and q. A prime has exactly two positive divisors: 1 and itself.",
    formula: "p, q ∈ primes · p ≠ q",
    keyIdea:
      "Real RSA uses huge primes with hundreds of digits. Our tiny textbook primes let you trace every step by hand.",
    learningGoals: [
      "Validate two distinct prime numbers",
      "Compare manual primes with generated bit lengths",
    ],
    kind: "math",
    captionIdle: "Choose p and q (default: 61 and 53) to begin key generation.",
    captionActive: "Distinct primes p and q locked in for modulus calculation.",
  },
  {
    slug: "modulus",
    number: 4,
    shortTitle: "Modulus",
    title: "Calculate the modulus",
    category: "Key generation",
    objective: "Multiply p and q to form n.",
    explanation:
      "The modulus n = p × q defines the wrapping clock used by both encryption and decryption, and limits the largest message number.",
    formula: "n = p × q",
    keyIdea:
      "Multiplying p × q is instant; reversing n back into p and q is hard when the primes are massive.",
    learningGoals: [
      "Compute the RSA modulus n",
      "Understand message range 0 ≤ m < n",
    ],
    kind: "math",
    captionIdle: "Calculate n by multiplying prime p by prime q.",
    captionActive: "Modulus n defines the arithmetic space for every key.",
  },
  {
    slug: "totient",
    number: 5,
    shortTitle: "Totient",
    title: "Calculate Euler’s totient",
    category: "Key generation",
    objective: "Count integers coprime to n.",
    explanation:
      "Euler’s totient φ(n) = (p − 1)(q − 1) is the secret cycle length that links public exponent e with private exponent d.",
    formula: "φ(n) = (p − 1)(q − 1)",
    keyIdea:
      "φ(n) stays secret inside Bob’s workspace—anyone who learns φ(n) can compute Bob’s private key.",
    learningGoals: [
      "Compute Euler’s totient φ(n)",
      "Explain why φ(n) must remain private",
    ],
    kind: "math",
    captionIdle: "Compute φ(n) using (p − 1) × (q − 1).",
    captionActive: "Totient φ(n) binds e and d inside modular arithmetic.",
  },
  {
    slug: "exponent",
    number: 6,
    shortTitle: "Exponent e",
    title: "Choose a public exponent",
    category: "Key generation",
    objective: "Check that e is coprime to φ(n).",
    explanation:
      "The public exponent e must satisfy 1 < e < φ(n) and share no common factor with φ(n) other than 1.",
    formula: "1 < e < φ(n) · gcd(e, φ(n)) = 1",
    keyIdea:
      "Coprimality guarantees a unique modular inverse d exists so decryption always recovers the original message.",
    learningGoals: [
      "Verify gcd(e, φ(n)) = 1",
      "Reject invalid non-coprime exponents",
    ],
    kind: "math",
    captionIdle: "Verify that public exponent e is coprime with φ(n).",
    captionActive: "gcd(e, φ(n)) = 1 confirmed — a unique inverse d exists.",
  },
  {
    slug: "inverse",
    number: 7,
    shortTitle: "Inverse d",
    title: "Derive the private exponent",
    category: "Key generation",
    objective: "Solve for the modular inverse d.",
    explanation:
      "Using the Extended Euclidean Algorithm, Bob computes d such that e × d leaves remainder 1 when divided by φ(n).",
    formula: "d ≡ e⁻¹ (mod φ(n))",
    keyIdea:
      "d is the secret trapdoor that undoes encryption raised to the power e.",
    learningGoals: [
      "Derive private exponent d from e and φ(n)",
      "Verify (e × d) mod φ(n) = 1",
    ],
    kind: "math",
    captionIdle: "Derive private exponent d using the inverse modulo φ(n).",
    captionActive: "Private exponent d computed inside Bob’s private boundary.",
  },
  {
    slug: "keys",
    number: 8,
    shortTitle: "Key pair",
    title: "Assemble the key pair",
    category: "Key generation",
    objective: "Package the public and private tuples.",
    explanation:
      "Bob combines e and n into his shareable public key (e, n), and keeps d and n together as his secret private key (d, n).",
    formula: "Public (e, n) · Private (d, n)",
    keyIdea:
      "Both keys share modulus n, yet only Bob possesses the private exponent d.",
    learningGoals: [
      "Assemble public (e, n) and private (d, n) tuples",
      "Distinguish shareable vs. secret components",
    ],
    kind: "math",
    captionIdle: "Package Bob’s public and private RSA keys.",
    captionActive: "Key pair ready: (e, n) may be shared; (d, n) stays secret.",
  },
  {
    slug: "share",
    number: 9,
    shortTitle: "Share key",
    title: "Share Bob’s public key",
    category: "Message exchange",
    objective: "Send Bob’s public key (e, n) to Alice.",
    explanation:
      "Bob transmits (e, n) across the open network to Alice. Anyone watching can copy the public key, and Alice can safely use it to encrypt.",
    formula: "Bob → Alice: (e, n)",
    keyIdea:
      "The public key may be shared—only authentication requires certificates.",
    learningGoals: [
      "Transmit public key (e, n) from Bob to Alice",
      "Keep private key (d, n) strictly inside Bob’s boundary",
    ],
    kind: "channel",
    captionIdle: "Send Bob’s public key (e, n) across the dashed channel.",
    captionActive:
      "Public key (e, n) traveling from Bob → Alice. Private key stays safe.",
  },
  {
    slug: "encrypt",
    number: 10,
    shortTitle: "Encrypt",
    title: "Encrypt the message",
    category: "Message exchange",
    objective: "Transform plaintext m into ciphertext c.",
    explanation:
      "Alice raises her numerical message m to Bob’s public exponent e and reduces modulo n to produce ciphertext c.",
    formula: "c = m^e mod n",
    keyIdea:
      "Changing the plaintext changes the textbook RSA ciphertext for a valid RSA key.",
    learningGoals: [
      "Compute ciphertext c = m^e mod n",
      "Validate plaintext is inside 0 ≤ m < n",
    ],
    kind: "channel",
    captionIdle: "Alice prepares plaintext m for encryption with Bob’s key.",
    captionActive: "Alice locks plaintext m into ciphertext c using (e, n).",
  },
  {
    slug: "send",
    number: 11,
    shortTitle: "Transmit",
    title: "Send ciphertext",
    category: "Message exchange",
    objective: "Transmit ciphertext c over the open channel.",
    explanation:
      "Alice sends ciphertext c to Bob. An observer on the network sees only the scrambled integer c.",
    formula: "Alice → Bob: c",
    keyIdea:
      "A passive observer sees c. With real secure RSA, recovering plaintext is computationally difficult without Bob’s private exponent d.",
    learningGoals: [
      "Observe ciphertext moving along the communication pathway",
      "Note textbook RSA does not detect tampering on its own",
    ],
    kind: "channel",
    captionIdle: "Send ciphertext c from Alice to Bob.",
    captionActive: "Ciphertext c crossing the untrusted channel to Bob.",
  },
  {
    slug: "decrypt",
    number: 12,
    shortTitle: "Decrypt",
    title: "Decrypt and verify",
    category: "Message exchange",
    objective: "Recover plaintext m′ using Bob’s private key.",
    explanation:
      "Bob raises received ciphertext c to his secret exponent d modulo n. If unaltered, m′ equals Alice’s original message m.",
    formula: "m′ = c^d mod n",
    keyIdea:
      "Decryption recovers the number, but does not by itself prove who sent it or whether it was tampered with.",
    learningGoals: [
      "Compute recovered plaintext m′ = c^d mod n",
      "Compare m′ with original message m",
    ],
    kind: "channel",
    captionIdle: "Bob prepares to decrypt ciphertext c with private key d.",
    captionActive: "Bob unlocks ciphertext c and verifies recovered plaintext.",
  },
  {
    slug: "authority",
    number: 13,
    shortTitle: "Request CA",
    title: "Request a certificate",
    category: "Certificate trust",
    objective: "Ask a Certificate Authority to bind Bob’s identity and key.",
    explanation:
      "To prove a public key genuinely belongs to Bob, a local Certificate Authority signs an educational certificate-like record using ECDSA P-256.",
    keyIdea:
      "Encryption protects secrecy; certificates protect authenticity by tying a key to an identity.",
    learningGoals: [
      "Inspect the CA signing relationship",
      "Distinguish educational ECDSA records from full X.509",
    ],
    kind: "trust",
    captionIdle: "Request a signed record from the Certificate Authority.",
    captionActive: "CA signs a record binding Bob’s identity to (e, n).",
  },
  {
    slug: "trust",
    number: 14,
    shortTitle: "Verify trust",
    title: "Verify certificate trust",
    category: "Certificate trust",
    objective: "Check issuer, signature, date validity, and key binding.",
    explanation:
      "Alice verifies the CA’s signature, confirms the issuer is trusted, checks the classroom date, and verifies the presented key matches the signed record.",
    keyIdea:
      "Change any trust assumption—expired date, untrusted issuer, edited field, or swapped key—and verification fails.",
    learningGoals: [
      "Test trusted, expired, untrusted, edited, and substituted scenarios",
      "Interpret each verification check individually",
    ],
    kind: "trust",
    captionIdle: "Choose a trust case and verify Bob’s certificate record.",
    captionActive:
      "Checking signature, issuer trust, validity window, and key match.",
  },
  {
    slug: "assessment",
    number: 15,
    shortTitle: "Quiz",
    title: "Knowledge check",
    category: "Knowledge check",
    objective: "Answer three questions graded by the backend.",
    explanation:
      "Apply key roles, private-key secrecy, and certificate trust checks. Your final score is graded and persisted server-side.",
    keyIdea:
      "Passing the knowledge check demonstrates understanding beyond simply clicking through the animations.",
    learningGoals: [
      "Answer all three conceptual RSA & PKI questions",
      "Record your server-verified assessment score",
    ],
    kind: "quiz",
    captionIdle: "Select an answer for each question to complete the check.",
    captionActive: "Submit your answers to record your score on the server.",
  },
  {
    slug: "summary",
    number: 16,
    shortTitle: "Summary",
    title: "Summary & next steps",
    category: "Experiment summary",
    objective: "Review your complete RSA & PKI calculation.",
    explanation:
      "Review every value from primes p and q through encryption, transmission, decryption, and certificate verification—then explore in Sandbox.",
    keyIdea:
      "Take your verified parameters into Sandbox to build custom relays, observers, and tampering tests.",
    learningGoals: [
      "Review full computed RSA round trip",
      "Transfer configuration into the Sandbox workspace",
    ],
    kind: "summary",
    captionIdle: "Review all computed values from your guided experiment.",
    captionActive: "Review the computed textbook RSA values and the separate certificate check.",
  },
];
