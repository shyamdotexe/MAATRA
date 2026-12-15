import csv
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException

from backend.app.api.medicine_reference import DatasetSearch, dataset_matches, search_dataset


class MedicineSearchTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        path = Path(directory.name) / "medicines.csv"
        fields = ["name", "Is_discontinued", "manufacturer_name", "pack_size_label", "short_composition1", "short_composition2"]
        with path.open("w", encoding="utf-8", newline="") as file:
            writer = csv.DictWriter(file, fieldnames=fields)
            writer.writeheader()
            writer.writerows([
                {"name": "Balagin Tablet", "Is_discontinued": "False", "manufacturer_name": "Example",
                 "pack_size_label": "10 tablets", "short_composition1": "Atropine", "short_composition2": "Belladonna dry extract"},
                {"name": "Belladonna Tablet", "Is_discontinued": "True", "manufacturer_name": "Example",
                 "pack_size_label": "10 tablets", "short_composition1": "Belladonna"},
            ])
        self.enterContext(patch("backend.app.api.medicine_reference.INDIA_DATASET", path))

    def test_interpreted_ingredient_returns_labelled_candidate(self):
        with patch("backend.app.api.medicine_reference.interpret_name", return_value=["Belladonna"]) as model:
            result = search_dataset(DatasetSearch(name="Tr Belledonna"))
        model.assert_called_once_with("Tr Belledonna")
        self.assertEqual([(row.name, row.match_reason) for row in result], [("Balagin Tablet", "Ingredient")])
        self.assertIn("Belladonna dry extract", result[0].composition)

    def test_missing_model_returns_unavailable(self):
        with patch("backend.app.api.medicine_reference.interpret_name", return_value=None):
            with self.assertRaises(HTTPException) as raised:
                search_dataset(DatasetSearch(name="Tr Belledonna"))
        self.assertEqual(raised.exception.status_code, 503)

    def test_product_name_similarity_is_labelled(self):
        result = dataset_matches(["Balagn"])
        self.assertEqual([(row.name, row.match_reason) for row in result], [("Balagin Tablet", "Similar product name")])
