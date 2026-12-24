import pytest
from cryptography.exceptions import InvalidTag

from app.security import decrypt_json, encrypt_json


def test_encrypted_payload_requires_matching_associated_data():
    encrypted = encrypt_json({"field": "Petak Rahasia"}, "sensor:NF-01:owner:1")

    assert decrypt_json(encrypted, "sensor:NF-01:owner:1") == {"field": "Petak Rahasia"}
    with pytest.raises(InvalidTag):
        decrypt_json(encrypted, "sensor:NF-01:owner:2")
