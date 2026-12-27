import unittest
from datetime import datetime, timezone

from app.vpet import service
from scripts.import_reference_book import build_documents, load_source


class ReferenceBookImportTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        records, manifest = load_source()
        cls.documents = build_documents(
            records,
            data_version=manifest["dataVersion"],
            imported_at=datetime(2026, 10, 25, tzinfo=timezone.utc),
        )

    def test_splits_workbook_kinds_into_requested_collections(self):
        self.assertEqual(len(self.documents["digimon"]), 1338)
        self.assertEqual(len(self.documents["appmon"]), 148)

    def test_gemmon_through_panoptemon_have_official_profiles_and_indexed_images(self):
        names = (
            "Gemmon", "Tenkomon", "Sekkamon", "Yukinamon", "Liskmon", "Reptilimon",
            "Rubeusdramon", "Snakemon", "Vipermon", "Ambromon", "Cawcamon",
            "Corvusmon", "Panoptemon",
        )
        by_id = {item["reference_id"]: item for item in self.documents["digimon"]}
        for name in names:
            with self.subTest(name=name):
                key = name.lower()
                document = by_id[f"{key}:0"]
                self.assertEqual(document["name"], name)
                self.assertEqual(
                    document["source_url"],
                    f"https://digimon.net/reference_en/detail.php?directory_name={key}",
                )
                self.assertEqual(document["image_filename"], f"{key}.jpg")
                self.assertEqual(service.image_object_key(document["image_filename"]), document["img"])
                for field in ("level", "type", "attribute", "description", "attacks"):
                    self.assertTrue(document[field], field)
                for attack in document["attacks"]:
                    self.assertFalse(attack.startswith("・"))

    def test_every_record_has_a_stable_unique_id(self):
        for documents in self.documents.values():
            identifiers = [item["reference_id"] for item in documents]
            self.assertEqual(len(identifiers), len(set(identifiers)))

    def test_images_use_the_existing_r2_object_path(self):
        agumon = next(item for item in self.documents["digimon"] if item["name"] == "Agumon")
        self.assertEqual(agumon["r2_bucket"], "zeth-portfolio-assets")
        self.assertEqual(agumon["img"], "img_reference_book/agumon.jpg")

    def test_appmon_keeps_appmon_fields_and_sheet(self):
        sample = self.documents["appmon"][0]
        self.assertEqual(sample["kind"], "Appmon")
        self.assertEqual(sample["source"]["sheet"], "Appmon")
        self.assertIn("appmon_id", sample)


if __name__ == "__main__":
    unittest.main()
