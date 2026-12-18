"""Check live eligibility before changing any dashboard output."""
import json
import re

def symbol(value):
    return str(value or "").strip().split("/", 1)[0].split(".", 1)[0].upper()

def rejected(record):
    # A research comparison or a paper candidate alone is not a rejection.
    if record.get("rejected") is True:
        return True
    for field in ("status", "research_status", "model_status", "model_label", "approval_status"):
        label = str(record.get(field) or "").casefold().replace("_", " ").replace("-", " ")
        if re.search(r"\brejected\b|\bhistorical comparison only\b", label):
            return True
    return False

def exclusions(registries, pairs):
    reject = {symbol(a["symbol"]) for assets in registries for a in assets if rejected(a)}
    reject.update(symbol(s) for s, spec in pairs.items() if rejected(spec))
    return frozenset(reject)

def assert_eligible(root, registry):
    assets = registry["assets"]
    pairs = json.loads((root / "runtime" / "fx_h1_pairs" / "config.json").read_bytes())["pairs"]
    denied = exclusions([assets], pairs)
    blocked = sorted({symbol(a["symbol"]) for a in assets
                      if a["status"] == "published" and symbol(a["symbol"]) in denied})
    if blocked:
        raise ValueError("Rejected live configuration: " + ", ".join(blocked))
