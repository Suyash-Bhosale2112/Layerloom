"""
Bharat Atlas -> Hugging Face PMTiles Sync Pipeline

Fetches the official Bharat Atlas layer registry (https://bharatlas.com/api/v1/layers),
compares against frontend/src/services/pmtilesCatalog.json, downloads any missing
PMTiles layers, uploads them to Hugging Face Datasets, and updates the portal catalog.
"""

import argparse
import json
import os
import re
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

import requests
from huggingface_hub import HfApi

BHARATLAS_API_URL = "https://bharatlas.com/api/v1/layers"
ROOT_DIR = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT_DIR / "frontend" / "src" / "services" / "pmtilesCatalog.json"
DOWNLOAD_DIR = ROOT_DIR / "PMTiles" / "bharatlas"
DEFAULT_HF_REPO = os.environ.get("HF_REPO_ID", "Suyash101/Layerloom-PMTiles")

CATEGORY_MAP = {
    "boundaries": ("Administrative & boundaries", "Admin"),
    "admin": ("Administrative & boundaries", "Admin"),
    "agriculture": ("Agriculture & land use", "Agriculture"),
    "water": ("Water & hydrology", "Water"),
    "hydrology": ("Water & hydrology", "Water"),
    "transport": ("Transport & infrastructure", "Transport"),
    "infrastructure": ("Transport & infrastructure", "Infrastructure"),
    "health": ("Health & demographics", "Health"),
    "demographics": ("Health & demographics", "Demographics"),
    "environment": ("Environment & forests", "Environment"),
    "energy": ("Energy & utilities", "Energy"),
}


def map_category(raw_cat: str) -> tuple[str, str]:
    key = (raw_cat or "").strip().lower()
    for k, v in CATEGORY_MAP.items():
        if k in key:
            return v
    label = raw_cat.replace("_", " ").title() if raw_cat else "General"
    return (label, label.split()[0])


def sanitize_filename(name: str) -> str:
    return re.sub(r"[^a-zA-Z0-9._-]", "_", name)


def fetch_bharatlas_layers(timeout: int = 30) -> List[Dict[str, Any]]:
    headers = {
        "User-Agent": "Layerloom-Sync-Pipeline/1.0 (+https://github.com/Suyash101)",
        "Accept": "application/json",
    }
    resp = requests.get(BHARATLAS_API_URL, headers=headers, timeout=timeout)
    resp.raise_for_status()
    payload = resp.json()
    return payload.get("data", [])


def download_file(url: str, dest: Path, timeout: int = 120) -> int:
    dest.parent.mkdir(parents=True, exist_ok=True)
    headers = {"User-Agent": "Layerloom-Sync-Pipeline/1.0"}
    with requests.get(url, headers=headers, stream=True, timeout=timeout) as r:
        r.raise_for_status()
        total = 0
        with open(dest, "wb") as f:
            for chunk in r.iter_content(chunk_size=1024 * 1024):
                if chunk:
                    f.write(chunk)
                    total += len(chunk)
    return total


def build_catalog_entry(layer: Dict[str, Any], rel_path: str, file_name: str, size_bytes: int) -> Dict[str, Any]:
    layer_id = layer["id"]
    cat_label, folder_cat = map_category(layer.get("category", ""))
    attr_primary = layer.get("attribution", {}).get("primary", {}).get("name")
    attr_pub = layer.get("attribution", {}).get("publisher", {}).get("name")
    attribution = " / ".join(filter(None, [attr_primary, attr_pub])) or "Bharat Atlas Open Data"

    return {
        "id": layer_id,
        "name": layer_id.replace("_", " ").title(),
        "category": cat_label,
        "folderCategory": folder_cat,
        "fileName": file_name,
        "relativePath": rel_path,
        "sourceLayer": layer_id,
        "sizeMB": round(size_bytes / (1024 * 1024), 2),
        "description": layer.get("notes") or f"Bharat Atlas {layer_id} layer ({layer.get('level', 'india')}).",
        "fields": [],
        "attribution": attribution,
        "source": "bharatlas",
        "licence": layer.get("licence", "CC0-1.0"),
        "rows": layer.get("rows"),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync Bharat Atlas PMTiles to Hugging Face & Layerloom catalog.")
    parser.add_argument("--repo-id", default=DEFAULT_HF_REPO, help="Hugging Face dataset repo ID")
    parser.add_argument("--limit", type=int, default=0, help="Max new layers to process (0 = all)")
    parser.add_argument("--dry-run", action="store_true", help="Check diff without downloading or uploading")
    args = parser.parse_args()

    hf_token = os.environ.get("HF_TOKEN") or os.environ.get("HUGGINGFACE_TOKEN")
    if not args.dry_run and not hf_token:
        raise SystemExit("ERROR: HF_TOKEN environment variable is required (set in .env or GitHub Secrets).")

    catalog: List[Dict[str, Any]] = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    existing_ids = {item["id"] for item in catalog}

    print(f"Fetching layers from {BHARATLAS_API_URL}...")
    remote_layers = fetch_bharatlas_layers()
    print(f"Found {len(remote_layers)} layers on Bharat Atlas; {len(existing_ids)} in local catalog.")

    missing = [
        layer for layer in remote_layers
        if layer.get("id") not in existing_ids and layer.get("downloads", {}).get("pmtiles", {}).get("url")
    ]
    print(f"New PMTiles layers to sync: {len(missing)}")

    if args.limit > 0:
        missing = missing[: args.limit]
        print(f"Limiting this run to {len(missing)} layers.")

    if args.dry_run:
        for layer in missing:
            pm = layer["downloads"]["pmtiles"]
            print(f"  [DRY-RUN] Would sync {layer['id']} ({pm.get('bytes', 0) / (1024*1024):.2f} MB)")
        return

    api = HfApi(token=hf_token)
    try:
        api.create_repo(repo_id=args.repo_id, repo_type="dataset", exist_ok=True)
    except Exception as exc:
        print(f"  [INFO] Skipping create_repo ({exc}); assuming repo {args.repo_id} already exists.")

    added_count = 0
    for idx, layer in enumerate(missing, start=1):
        layer_id = layer["id"]
        pm_info = layer["downloads"]["pmtiles"]
        pm_url = pm_info["url"]
        _, folder_cat = map_category(layer.get("category", ""))
        file_name = sanitize_filename(Path(pm_url).name or f"{layer_id}.pmtiles")
        rel_path = f"{folder_cat}/{file_name}"
        local_path = DOWNLOAD_DIR / folder_cat / file_name

        print(f"[{idx}/{len(missing)}] Downloading {layer_id} -> {local_path.name}...")
        try:
            size_bytes = download_file(pm_url, local_path)
            print(f"  Uploading {rel_path} to hf://datasets/{args.repo_id}...")
            api.upload_file(
                path_or_fileobj=str(local_path),
                path_in_repo=rel_path,
                repo_id=args.repo_id,
                repo_type="dataset",
                commit_message=f"Add Bharat Atlas PMTiles layer: {layer_id}",
            )
            catalog.append(build_catalog_entry(layer, rel_path, file_name, size_bytes))
            added_count += 1
            time.sleep(0.5)
        except Exception as exc:
            print(f"  [WARN] Failed to sync {layer_id}: {exc}")

    if added_count > 0:
        CATALOG_PATH.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Updated {CATALOG_PATH} with {added_count} new layers.")
    elif missing:
        raise SystemExit("ERROR: All attempted layer syncs failed. Check the [WARN] messages above (e.g., HF_REPO_ID or token permissions).")
    else:
        print("No new layers were added.")


if __name__ == "__main__":
    main()
