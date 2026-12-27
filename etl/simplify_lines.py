"""Shrink the MTA subway line shapes so the map loads fast.

The download (frontend/public/subway-lines.geojson) is about 9 MB with 225,000 points. A web map at city zoom
doesn't need that much detail, so this keeps only the route and simplifies each line with the
Douglas-Peucker algorithm (removes points that barely change the shape).

    python -m etl.simplify_lines
"""
import json
from pathlib import Path

PATH = Path("frontend/public/subway-lines.geojson")
TOLERANCE = 0.00002  # in degrees, about 2 meters


def simplify(points: list, tolerance: float) -> list:
    """Douglas-Peucker: keep the point farthest from the straight line, and repeat on each half."""
    if len(points) < 3:
        return points
    (x1, y1), (x2, y2) = points[0], points[-1]
    dx, dy = x2 - x1, y2 - y1
    length = (dx * dx + dy * dy) ** 0.5 or 1e-12
    far_index, far_dist = 0, 0.0
    for i in range(1, len(points) - 1):
        px, py = points[i]
        dist = abs(dy * px - dx * py + x2 * y1 - y2 * x1) / length
        if dist > far_dist:
            far_index, far_dist = i, dist
    if far_dist <= tolerance:
        return [points[0], points[-1]]
    left = simplify(points[: far_index + 1], tolerance)
    right = simplify(points[far_index:], tolerance)
    return left[:-1] + right


def main() -> None:
    data = json.loads(PATH.read_text())
    before = after = 0
    for feature in data["features"]:
        geometry = feature["geometry"]
        lines = geometry["coordinates"] if geometry["type"] == "MultiLineString" else [geometry["coordinates"]]
        simplified = []
        for line in lines:
            before += len(line)
            small = [[round(x, 5), round(y, 5)] for x, y in simplify(line, TOLERANCE)]
            after += len(small)
            simplified.append(small)
        feature["geometry"] = {"type": "MultiLineString", "coordinates": simplified}
        props = feature["properties"]
        feature["properties"] = {"service": props.get("service"), "service_name": props.get("service_name")}
    PATH.write_text(json.dumps(data, separators=(",", ":")))
    print(f"{before:,} points -> {after:,} points, {PATH.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
