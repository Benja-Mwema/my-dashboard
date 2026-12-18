"""No network, delivery, or changes to an active registry."""
import json
import tempfile
import unittest
from pathlib import Path
if __package__:
    from .scope import assert_eligible
else:
    from scope import assert_eligible


class LiveEligibility(unittest.TestCase):
    def test_rejection_precedes_publication(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            models = root / "runtime" / "fx_h1_pairs" / "config.json"
            models.parent.mkdir(parents=True)
            models.write_text('{"pairs": {}}')
            asset = dict(symbol="EURJPY.pro", status="published", email_enabled=True)
            for field, value in [("rejected", True), ("model_label", "Rejected configuration"),
                                 ("approval_status", "HISTORICAL_COMPARISON_ONLY"),
                                 ("research_status", "historical-comparison-only"),
                                 ("model_status", "rejected")]:
                with self.assertRaisesRegex(ValueError, "EURJPY"):
                    assert_eligible(root, {"assets": [{**asset, field: value}]})
            for label in ("Original rule / research comparison", "Paper candidate"):
                assert_eligible(root, {"assets": [dict(asset, model_label=label)]})
            models.write_text(json.dumps({"pairs": {"eurjpy": {"status": "Rejected"}}}))
            with self.assertRaisesRegex(ValueError, "EURJPY"):
                assert_eligible(root, {"assets": [asset]})
            assert_eligible(root, {"assets": [dict(asset, status="paused")]})


if __name__ == "__main__":
    unittest.main()
