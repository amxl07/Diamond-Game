# The client's scripts

The scripts the client used to write his files, kept as he sent them. **Never run them.** They expect his own folders (`/mnt/project`, `/mnt/user-data/outputs`), and the app does not need them.

| File | Received | Writes | SHA-256 |
| --- | --- | --- | --- |
| `build_fields_m5_m9.py` | 14 December 2026 | `mission_records_field_dictionary_M5-M9.json` (in `spec/hackathon/source/`) | `a0244cbaf51812a33a2239c21a63c72385cfcf7b2f4187723fd481dc3d18456d` |
| `build_coach_records_m5_m9.py` | 14 December 2026 | `coach_confirmation_records_M5-M9.json`, not sent. It is rebuilt without running the script in `spec/hackathon/derived/` | `6c10f627a2214d5c8d821208291afa73abd8256e069eebd5d1ded5ba790e39c5` |

`build_fields_m5_m9.py` is not quite the version that wrote the dictionary he sent: the dictionary's `validation` section has two lists, and this script writes one. Its 43 records are the same. The dictionary is what the build uses.
