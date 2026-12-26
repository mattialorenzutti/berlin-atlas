"""Bake illustrative direction vectors from the OSM extract used by prepare_land.py.

Run from the repository root after preparing water.bin, with osmium, pyproj,
Shapely 2 and NumPy. This derivative shares the area layer's ODbL license.
"""
from pathlib import Path

import numpy as np
import osmium
from pyproj import Transformer
import shapely as shp

DATA = Path("public/data")
PROJECT = Transformer.from_crs(4326, 25833, always_xy=True)
FACTORY = osmium.geom.WKBFactory()


class Waterways(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.segments = []
        self.start_tangents = []
        self.end_tangents = []

    def way(self, way):
        if way.tags.get("waterway") not in ("river", "canal", "stream"):
            return
        if way.tags.get("tunnel") in ("yes", "culvert") or way.tags.get("covered") == "yes":
            return
        try:
            line = shp.from_wkb(FACTORY.create_linestring(way))
        except RuntimeError:
            return
        line = shp.transform(line, PROJECT.transform, interleaved=False).simplify(1.5)
        coords = (shp.get_coordinates(line) - [391000, 5820000]) * [1, -1]
        delta = np.diff(coords, axis=0)
        lengths = np.linalg.norm(delta, axis=1)
        if np.any(lengths == 0):
            return
        tangents = delta / lengths[:, None]
        # Interpolate tangents across each segment so adjacent sections agree at bends.
        vertices = np.vstack([tangents[0], tangents[1:] + tangents[:-1], tangents[-1]])
        vertices /= np.maximum(np.linalg.norm(vertices, axis=1)[:, None], 1e-8)
        self.segments.extend(np.stack([coords[:-1], coords[1:]], axis=1))
        self.start_tangents.extend(vertices[:-1])
        self.end_tangents.extend(vertices[1:])


def main():
    waterways = Waterways()
    waterways.apply_file("raw/berlin.osm.pbf", locations=True)
    segments = np.asarray(waterways.segments)
    lines = shp.linestrings(segments)
    xy = np.fromfile(DATA / "water.bin", dtype="<i2").reshape(-1, 2)
    points, indices = np.unique(xy, axis=0, return_inverse=True)
    hits = shp.STRtree(lines).nearest(shp.points(points))
    starts, ends = segments[hits].transpose(1, 0, 2)
    delta = ends - starts
    t = (np.sum((points - starts) * delta, axis=1) / np.sum(delta**2, axis=1)).clip(0, 1)
    directions = (np.asarray(waterways.start_tangents)[hits] * (1 - t[:, None]) +
                  np.asarray(waterways.end_tangents)[hits] * t[:, None])
    angles = np.arctan2(directions[:, 1], directions[:, 0])
    packed = (np.rint(angles * (128 / np.pi)).astype(int) % 256).astype(np.uint8)
    packed[indices].tofile(DATA / "water-flow.bin")


if __name__ == "__main__":
    main()
