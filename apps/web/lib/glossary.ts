export const glossary = [
  ["Plaintext", "Original message before encryption.", "encrypt"],
  ["Ciphertext", "Transformed message produced by encryption.", "send"],
  [
    "Prime numbers",
    "Integers greater than one with exactly two positive divisors.",
    "primes",
  ],
  ["Coprimality", "Two integers have greatest common divisor one.", "exponent"],
  ["Modulus", "Divisor used in modular arithmetic.", "modulus"],
  ["Euler’s totient", "Number of residues coprime to n.", "totient"],
  [
    "Modular inverse",
    "An integer whose product with another leaves remainder one modulo the modulus.",
    "inverse",
  ],
  ["Public key", "Shareable key used to encrypt for the recipient.", "keys"],
  ["Private key", "Secret key used to decrypt.", "keys"],
  ["Encryption", "Transform plaintext using an encryption key.", "encrypt"],
  ["Decryption", "Recover plaintext with the appropriate key.", "decrypt"],
  ["Hash functions", "Map data into a fixed-size digest.", null],
  [
    "Digital signatures",
    "Detect changes to signed data and associate it with a signing key.",
    "trust",
  ],
  [
    "Certificate authorities",
    "Issuers that sign an identity-to-key binding.",
    "authority",
  ],
  [
    "Trust chains",
    "Validated issuer relationships leading to a trusted anchor.",
    "trust",
  ],
  ["Confidentiality", "Protection from unauthorized disclosure.", "encrypt"],
  ["Integrity", "Detection of unauthorized changes.", "decrypt"],
  [
    "Authentication",
    "Establishing identity associated with a party or key.",
    "trust",
  ],
  [
    "Euclidean algorithm",
    "Repeated division with remainders to find a greatest common divisor.",
    "exponent",
  ],
  [
    "Extended Euclidean algorithm",
    "Computes coefficients expressing the greatest common divisor.",
    "inverse",
  ],
  [
    "Modular exponentiation",
    "Raising to a power with reduction modulo a divisor.",
    "encrypt",
  ],
] as const;
