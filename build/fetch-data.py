"""Install the pinned Chongchuan v1.0.0 data bundle. Python 3.10+, standard library."""
import argparse
import hashlib
import io
from pathlib import Path
import tempfile
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parent.parent
URL = (
    "https://github.com/artnerlugosi-ship-it/chongchuan-3d/"
    "releases/download/v1.0.0/Chongchuan-data.zip"
)
SHA256 = "a4634922904cd7747fb9d956ffd3311e5fc85a8a986eb33d5555675603e4d639"
SIZE = 22_061_747
FILES = (
    "basin.webp", "city.json", "city.webp", "dem.png", "extension.json",
    "footprints.json", "hills.webp", "lake.webp", "lights.json", "mills.webp",
    "old.webp", "CREDITS.txt",
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, nargs="?",
                        help="Optional local Chongchuan-data.zip for offline use")
    args = parser.parse_args()
    if args.archive is None:
        print(f"Downloading {URL}")
        stream = urllib.request.urlopen(URL, timeout=90)
    else:
        stream = args.archive.open("rb")
    with stream:
        payload = stream.read(SIZE + 1)
    if len(payload) != SIZE or hashlib.sha256(payload).hexdigest() != SHA256:
        raise SystemExit("Data archive failed SHA-256 verification. No files installed.")

    dest = ROOT / "data"
    if dest.is_symlink() or dest.resolve() != dest:
        raise SystemExit("Refusing to write through a linked data directory.")
    with zipfile.ZipFile(io.BytesIO(payload)) as package:
        expected = sorted("data/" + name for name in FILES)
        if sorted(package.namelist()) != expected:
            raise SystemExit("Unexpected archive contents.")
        dest.mkdir(exist_ok=True)
        # Stage fixed filenames only. Reading all entries checks CRCs before replacement.
        with tempfile.TemporaryDirectory(dir=dest) as tmp:
            stage = Path(tmp)
            for name in FILES:
                (stage / name).write_bytes(package.read("data/" + name))
            for name in FILES:
                (stage / name).replace(dest / name)
    print(f"Verified SHA-256 and installed {len(FILES)} files in {dest}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, zipfile.BadZipFile) as exc:
        raise SystemExit(f"Data setup failed: {exc}") from exc
