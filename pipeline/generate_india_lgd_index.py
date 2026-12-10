import json
from pathlib import Path

import geopandas as gpd
from pyproj import Transformer


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "boundaries"
OUTPUT = ROOT / "frontend" / "public" / "data" / "india_lgd_index.json"
TO_WGS84 = Transformer.from_crs("EPSG:3857", "EPSG:4326", always_xy=True)
STATE_NAMES = {
    1: "Jammu & Kashmir",
    2: "Himachal Pradesh",
    3: "Punjab",
    4: "Chandigarh",
    5: "Uttarakhand",
    6: "Haryana",
    7: "Delhi",
    8: "Rajasthan",
    9: "Uttar Pradesh",
    10: "Bihar",
    11: "Sikkim",
    12: "Arunachal Pradesh",
    13: "Nagaland",
    14: "Manipur",
    15: "Mizoram",
    16: "Tripura",
    17: "Meghalaya",
    18: "Assam",
    19: "West Bengal",
    20: "Jharkhand",
    21: "Odisha",
    22: "Chhattisgarh",
    23: "Madhya Pradesh",
    24: "Gujarat",
    27: "Maharashtra",
    28: "Andhra Pradesh",
    29: "Karnataka",
    30: "Goa",
    31: "Lakshadweep",
    32: "Kerala",
    33: "Tamil Nadu",
    34: "Puducherry",
    35: "Andaman & Nicobar Islands",
    36: "Telangana",
    37: "Ladakh",
    38: "Dadra and Nagar Haveli and Daman and Diu",
}


def display_name(value):
    name = " ".join(str(value).strip().split())
    return name.title() if name.isupper() else name


def read_layer(filename, required_fields):
    layer = gpd.read_file(SOURCE / filename)
    missing = set(required_fields) - set(layer.columns)
    if missing:
        raise ValueError(f"{filename} is missing required fields: {sorted(missing)}")

    # These supplied files declare EPSG:4326, but their coordinate magnitudes
    # are Web Mercator metres. Fail clearly if that source data changes.
    bounds = layer.geometry.bounds
    if bounds.empty or bounds["maxx"].max() < 1_000_000:
        raise ValueError(f"{filename} does not contain the expected EPSG:3857 coordinates")
    layer = layer[required_fields].copy()
    layer[["minx", "miny", "maxx", "maxy"]] = bounds[
        ["minx", "miny", "maxx", "maxy"]
    ].to_numpy()
    return layer


def rounded_bbox(row):
    min_lon, min_lat = TO_WGS84.transform(row.minx, row.miny)
    max_lon, max_lat = TO_WGS84.transform(row.maxx, row.maxy)
    return [
        round(min_lon * 10_000),
        round(min_lat * 10_000),
        round(max_lon * 10_000),
        round(max_lat * 10_000),
    ]


def aggregate(layer, keys):
    grouped = (
        layer.groupby(keys, dropna=False, sort=False)
        .agg(
            minx=("minx", "min"),
            miny=("miny", "min"),
            maxx=("maxx", "max"),
            maxy=("maxy", "max"),
            feature_ids=("OBJECTID", lambda values: sorted({int(value) for value in values})),
        )
        .reset_index()
    )
    return grouped


def main():
    states_data = read_layer(
        "LGD_States-polygons.shp",
        ["State_LGD", "Remarks", "OBJECTID"],
    )
    states_data["State_LGD"] = states_data["State_LGD"].astype(int)
    states = aggregate(states_data, ["State_LGD", "Remarks"])
    states = states.sort_values("Remarks", key=lambda values: values.str.casefold())
    state_indexes = {
        int(row.State_LGD): index for index, row in enumerate(states.itertuples())
    }
    state_rows = [
        [
            STATE_NAMES.get(int(row.State_LGD), display_name(row.Remarks)),
            row.feature_ids[0],
            rounded_bbox(row),
        ]
        for row in states.itertuples()
    ]

    districts_data = read_layer(
        "LGD_Districts-polygons.shp",
        ["state_lgd", "dist_lgd", "dtname", "OBJECTID"],
    )
    districts_data = districts_data.dropna(subset=["dtname"])
    districts_data["state_lgd"] = districts_data["state_lgd"].astype(int)
    districts_data["dist_lgd"] = districts_data["dist_lgd"].astype(int)
    districts = aggregate(districts_data, ["state_lgd", "dist_lgd", "dtname"])
    districts = districts.sort_values(
        ["state_lgd", "dtname"], key=lambda values: values.astype(str).str.casefold()
    )
    district_indexes = {}
    district_rows = []
    for row in districts.itertuples():
        state_id = int(row.state_lgd)
        district_key = (state_id, int(row.dist_lgd), row.dtname)
        district_indexes[district_key] = len(district_rows)
        district_rows.append(
            [
                state_indexes[state_id],
                display_name(row.dtname),
                row.feature_ids[0],
                rounded_bbox(row),
            ]
        )

    subdistricts_data = read_layer(
        "LGD_Subdistricts-polygons.shp",
        [
            "state_lgd",
            "dist_lgd",
            "dtname",
            "subdt_lgd",
            "sdtcode11",
            "sdtname",
            "OBJECTID",
        ],
    )
    subdistricts_data = subdistricts_data.dropna(subset=["dtname"])
    subdistricts_data["sdtname"] = (
        subdistricts_data["sdtname"].fillna("").astype(str).str.strip()
    )
    for field in ["state_lgd", "dist_lgd", "subdt_lgd"]:
        subdistricts_data[field] = subdistricts_data[field].astype(int)
    subdistricts = aggregate(
        subdistricts_data,
        ["state_lgd", "dist_lgd", "dtname", "subdt_lgd", "sdtcode11", "sdtname"],
    )
    subdistricts = subdistricts.sort_values(
        ["state_lgd", "dist_lgd", "sdtname"],
        key=lambda values: values.astype(str).str.casefold(),
    )
    subdistrict_rows = []
    for row in subdistricts.itertuples():
        district_key = (int(row.state_lgd), int(row.dist_lgd), row.dtname)
        district_index = district_indexes.get(district_key)
        if district_index is None:
            raise ValueError(f"Subdistrict has no matching district: {district_key}")
        subdistrict_rows.append(
            [
                district_index,
                display_name(row.sdtname)
                if row.sdtname
                else f"Unnamed subdistrict (OBJECTID {row.feature_ids[0]})",
                row.feature_ids,
                rounded_bbox(row),
            ]
        )

    index = {
        "v": 1,
        "s": state_rows,
        "d": district_rows,
        "t": subdistrict_rows,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps(index, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(
        f"Wrote {OUTPUT.relative_to(ROOT)} "
        f"({len(state_rows)} states, {len(district_rows)} districts, "
        f"{len(subdistrict_rows)} tehsils; {OUTPUT.stat().st_size:,} bytes)"
    )


if __name__ == "__main__":
    main()
