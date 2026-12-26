from math import gcd, isqrt

def vector(p, q, e, m):
    assert p != q and all(x > 1 and all(x % k for k in range(2, isqrt(x) + 1)) for x in (p,q))
    n, phi = p*q, (p-1)*(q-1)
    assert 1 < e < phi and gcd(e, phi) == 1 and 0 <= m < n
    d = pow(e, -1, phi)
    c = pow(m, e, n)
    return n, phi, d, c, pow(c, d, n)

vectors = [(61,53,17,65), (11,17,7,42)]
for inputs, expected in zip(vectors, [(3233,3120,2753,2790,65), (187,160,23,15,42)]):
    actual = vector(*inputs)
    assert actual == expected, (inputs, actual, expected)
    print(f'PASS {inputs} -> {actual}')
