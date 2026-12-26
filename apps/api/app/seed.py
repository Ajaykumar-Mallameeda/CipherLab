from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import Category, Domain, Lesson, Module, engine


def seed(db: Session):
    entries = [
        ("cryptography", "Cryptography", "Explore keys, encryption and trust.", "key"),
        ("software", "Software Applications", "Application security concepts.", "code"),
        ("hardware", "Hardware Devices", "Device security and laboratory work.", "chip"),
        ("network", "Network Protocols", "Communication and protocol security.", "network"),
        ("cloud", "Cloud Security", "Cloud security concepts.", "cloud"),
        ("miscellaneous", "Miscellaneous", "Additional cybersecurity topics.", "grid"),
    ]
    for order, (slug, name, description, icon) in enumerate(entries):
        if not db.scalar(select(Domain).where(Domain.slug == slug)):
            db.add(
                Domain(
                    slug=slug,
                    name=name,
                    description=description,
                    icon=icon,
                    display_order=order,
                    availability="available" if order == 0 else "planned",
                    capabilities=[
                        "learn",
                        "studio",
                        "playground",
                        "sandbox",
                        "challenges",
                        "notebook",
                        "resources",
                    ]
                    if order == 0
                    else [],
                )
            )
    db.flush()
    crypto = db.scalar(select(Domain).where(Domain.slug == "cryptography"))
    for slug, name in [
        ("asymmetric", "Asymmetric Cryptography"),
        ("symmetric", "Symmetric Cryptography"),
        ("pki", "PKI"),
    ]:
        category = db.scalar(
            select(Category).where(Category.domain_id == crypto.id, Category.slug == slug)
        )
        if category is None:
            category = Category(domain_id=crypto.id, slug=slug, name=name)
            db.add(category)
            db.flush()
        if slug == "asymmetric" and not db.scalar(select(Module).where(Module.slug == "rsa")):
            module = Module(
                category_id=category.id,
                slug="rsa",
                name="RSA",
                description="Textbook RSA key generation and message exchange.",
                availability="metadata",
                scene_count=16,
            )
            db.add(module)
            db.flush()
            db.add(Lesson(module_id=module.id, slug="orientation", title="RSA orientation"))
    module = db.scalar(select(Module).where(Module.slug == "rsa"))
    if module is not None:
        if module.description.startswith("Textbook RSA key generation and message exchange."):
            module.description = "Textbook RSA key generation and message exchange."
        for slug, title in [
            ("start", "Two keys, two roles"),
            ("actors", "Meet Alice and Bob"),
            ("primes", "Choose two primes"),
            ("modulus", "Calculate the modulus"),
            ("totient", "Calculate Euler's totient"),
            ("exponent", "Choose a public exponent"),
            ("inverse", "Derive the private exponent"),
            ("keys", "Assemble the key pair"),
            ("share", "Share Bob's public key"),
            ("encrypt", "Encrypt a message"),
            ("send", "Send ciphertext"),
            ("decrypt", "Decrypt and verify"),
            ("authority", "Request a certificate"),
            ("trust", "Verify certificate trust"),
            ("assessment", "Test your understanding"),
            ("summary", "Review your results"),
        ]:
            if not db.scalar(
                select(Lesson).where(Lesson.module_id == module.id, Lesson.slug == slug)
            ):
                db.add(Lesson(module_id=module.id, slug=slug, title=title))
    db.commit()


if __name__ == "__main__":
    with Session(engine) as session:
        seed(session)
