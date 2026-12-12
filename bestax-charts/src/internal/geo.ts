import {
  geoAlbersUsa,
  geoArea,
  geoBounds,
  geoEqualEarth,
  geoEquirectangular,
  geoIdentity,
  geoMercator,
  geoNaturalEarth1,
  geoPath,
  geoStream,
  type GeoGeometryObjects,
  type GeoProjection,
  type GeoStream,
} from 'd3-geo';

/** How a map chart lays the round earth flat. */
export type ChartProjection =
  | 'equalEarth'
  | 'naturalEarth'
  | 'mercator'
  | 'equirectangular'
  | 'albersUsa'
  | 'identity';

/** A GeoJSON geometry: a shape's outline, as `type` and `coordinates`. */
export interface GeoGeometry {
  /** What the geometry is, such as `Polygon` or `MultiPolygon`. */
  type: string;
  /** Its points, nested as its `type` says, in longitude and latitude. */
  coordinates?: unknown;
  /** The geometries of a `GeometryCollection`. */
  geometries?: unknown;
}

/** A GeoJSON feature: one shape on a map, with its outline and its properties. */
export interface GeoFeature {
  /** `Feature`, as GeoJSON has it. */
  type?: string | undefined;
  /** The shape's id, which a map chart matches against its data by default. */
  id?: string | number | undefined;
  /** What the shape carries besides its outline, such as its name or a code. */
  // An interface type is assignable to an index signature of `any`, not of
  // `unknown`, as `ChartRow` says.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  properties?: Record<string, any> | null | undefined;
  /** The shape's outline, or `null` for a shape with none. */
  geometry: GeoGeometry | null;
}

/**
 * A GeoJSON `FeatureCollection`: the shapes of a map. The types are loose on
 * purpose, so a file read with `fetch`, a JSON import, whose `type` TypeScript
 * widens to `string`, and the types of the `geojson` package all fit.
 */
export interface GeoFeatureCollection {
  /** `FeatureCollection`, as GeoJSON has it. */
  type?: string | undefined;
  /** The shapes. */
  features: readonly GeoFeature[];
}

/** The width of the box a map's shapes are fitted to, in its own units. */
export const MAP_WIDTH = 1000;

/** A box in a map's own units: where it starts, and its size. */
export interface MapBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A map's shapes laid flat: each one's SVG path, and the box they fill. */
export interface MapLayout {
  /**
   * Each geometry's path, in the order given, or an empty string for one that
   * draws nothing, such as a shape the projection leaves off the map.
   */
  paths: string[];
  /** The box the paths fill, or `null` when none draws anything. */
  box: MapBox | null;
  /**
   * Each geometry's middle, in the map's units: the centroid of its largest
   * part as drawn, so a country with islands far off has its middle on its
   * mainland. `null` for a geometry that draws nothing.
   */
  middles: (MapPoint | null)[];
  /** Each geometry's area as drawn, in the map's square units. */
  areas: number[];
}

/** A point in a map's own units. */
export interface MapPoint {
  x: number;
  y: number;
}

const WORLD_PROJECTIONS = {
  equalEarth: geoEqualEarth,
  naturalEarth: geoNaturalEarth1,
  mercator: geoMercator,
  equirectangular: geoEquirectangular,
} as const;

/**
 * The longitude halfway across the shapes, which a world projection centers
 * on: halfway between their west and east edges, the short way round when
 * they cross the 180th meridian. Shapes that circle the earth are centered on
 * the prime meridian.
 */
export const middleLongitude = (collection: GeoGeometry) => {
  const [[west], [east]] = geoBounds(
    collection as unknown as GeoGeometryObjects
  );
  if (!Number.isFinite(west) || !Number.isFinite(east)) return 0;
  const middle = east >= west ? (west + east) / 2 : (west + east + 360) / 2;
  return middle > 180 ? middle - 360 : middle;
};

/** A polygon's rings: its outline, then its holes. */
type Rings = readonly (readonly unknown[])[];

/** A polygon's rings, wound the way d3-geo reads them. */
const rewound = (polygon: Rings): Rings =>
  geoArea({
    type: 'Polygon',
    coordinates: polygon,
  } as unknown as GeoGeometryObjects) >
  2 * Math.PI
    ? polygon.map(ring => [...ring].reverse())
    : polygon;

/**
 * A geometry with its polygons wound the way d3-geo reads them. d3-geo takes
 * a ring's order to say which side of it is the inside, on the sphere, and
 * reads an outline wound the other way, as RFC 7946 GeoJSON winds it, as the
 * whole earth but that shape. So a polygon that comes out bigger than half
 * the earth, which no region of a map colored by value is, is turned round.
 * The geometry given is left as it is.
 */
export function windForSphere(geometry: GeoGeometry): GeoGeometry {
  const { type, coordinates, geometries } = geometry;
  if (type === 'Polygon' && Array.isArray(coordinates)) {
    return { ...geometry, coordinates: rewound(coordinates) };
  }
  if (type === 'MultiPolygon' && Array.isArray(coordinates)) {
    return { ...geometry, coordinates: coordinates.map(rewound) };
  }
  if (type === 'GeometryCollection' && Array.isArray(geometries)) {
    return {
      ...geometry,
      geometries: geometries.map(part =>
        part && typeof part === 'object' ? windForSphere(part) : part
      ),
    };
  }
  return geometry;
}

/** The projection `name` names, set up for the shapes it draws. */
const projectionFor = (name: ChartProjection, collection: GeoGeometry) => {
  if (name === 'albersUsa') return geoAlbersUsa();
  // A flat map's y runs up, as a northing does, where the SVG's runs down.
  if (name === 'identity') return geoIdentity().reflectY(true);
  const projection: GeoProjection = (
    WORLD_PROJECTIONS[name as keyof typeof WORLD_PROJECTIONS] ?? geoEqualEarth
  )();
  return projection.rotate([-middleLongitude(collection), 0]);
};

/** A stream that draws nothing, for `readable` to walk a geometry into. */
const NOTHING: GeoStream = {
  point() {},
  lineStart() {},
  lineEnd() {},
  polygonStart() {},
  polygonEnd() {},
};

/**
 * Whether d3-geo can read `geometry`. It walks the coordinates without
 * checking them, so a part with none, at any depth (a collection's member, a
 * multipolygon's polygon, a ring or a point), makes it throw. Walking the
 * geometry once into a stream that draws nothing finds that first.
 */
const readable = (geometry: GeoGeometry): boolean => {
  try {
    geoStream(geometry as unknown as GeoGeometryObjects, NOTHING);
    return true;
  } catch {
    return false;
  }
};

/**
 * Lays a map's geometries flat with the projection `name` names, fitted to a
 * box `MAP_WIDTH` wide and as tall as the shapes are, and draws each as an
 * SVG path, wound for the sphere first (`windForSphere`). A geometry that's
 * `null`, one d3-geo can't read (`readable`), or one the projection draws
 * nothing of, gets an empty path, and a map with nothing to draw has no box.
 */
export function layoutMap(
  given: readonly (GeoGeometry | null)[],
  name: ChartProjection
): MapLayout {
  const geometries = given.map(geometry => {
    // One d3-geo can't read, such as a polygon whose coordinates are
    // missing, draws nothing, as a `null` one does, rather than throw.
    if (!geometry || !readable(geometry)) return null;
    // Flat coordinates have no sphere to wind round.
    return name === 'identity' ? geometry : windForSphere(geometry);
  });
  const drawable = geometries.filter(
    (geometry): geometry is GeoGeometry => geometry !== null
  );
  const collection: GeoGeometry = {
    type: 'GeometryCollection',
    geometries: drawable,
  };
  // d3-geo reads only the GeoJSON it knows, and skips a geometry of a type
  // it doesn't, so the loose types are handed to it as GeoJSON. Its types
  // stay in here, out of what the package's own types declare, since the
  // package doesn't make an app install them.
  const known = collection as unknown as GeoGeometryObjects;
  // The identity transform has `fitWidth` as the projections do, which its
  // types leave out.
  const projection = projectionFor(name, collection) as GeoProjection;
  const fitted = drawable.length > 0;
  if (fitted) projection.fitWidth(MAP_WIDTH, known);
  // A tenth of a unit is a tenth of a pixel or less on a map up to a
  // thousand pixels wide, and keeps the paths short.
  const path = geoPath(projection).digits(1);
  const [[x0, y0], [x1, y1]] = fitted
    ? path.bounds(known)
    : [
        [NaN, NaN],
        [NaN, NaN],
      ];
  // The box is widened to the tenth of a unit the paths are drawn to, so it
  // holds them whole without the float noise a fit leaves at its edges.
  const down = (value: number) => Math.floor(value * 10) / 10;
  const up = (value: number) => Math.ceil(value * 10) / 10;
  const box = [x0, y0, x1, y1].every(Number.isFinite)
    ? {
        x: down(x0),
        y: down(y0),
        width: Math.max(up(x1) - down(x0), 1),
        height: Math.max(up(y1) - down(y0), 1),
      }
    : null;
  const paths = geometries.map(geometry =>
    geometry && box ? (path(geometry as GeoGeometryObjects) ?? '') : ''
  );
  // A geometry's parts, each as GeoJSON a path measures: a multipolygon's
  // polygons, the parts of a collection's members, or the geometry itself.
  const partsOf = (geometry: GeoGeometry): GeoGeometryObjects[] => {
    if (
      geometry.type === 'MultiPolygon' &&
      Array.isArray(geometry.coordinates)
    ) {
      return geometry.coordinates.map(
        coordinates =>
          ({ type: 'Polygon', coordinates }) as unknown as GeoGeometryObjects
      );
    }
    if (
      geometry.type === 'GeometryCollection' &&
      Array.isArray(geometry.geometries)
    ) {
      return geometry.geometries.flatMap(part =>
        part && typeof part === 'object' ? partsOf(part) : []
      );
    }
    return [geometry as unknown as GeoGeometryObjects];
  };
  const measures = geometries.map((geometry, index) => {
    if (!geometry || !paths[index]) return { middle: null, area: 0 };
    let largest: GeoGeometryObjects | undefined;
    let largestArea = -1;
    let area = 0;
    for (const part of partsOf(geometry)) {
      const partArea = path.area(part);
      area += partArea;
      if (partArea > largestArea) {
        largest = part;
        largestArea = partArea;
      }
    }
    const [x, y] = path.centroid(largest!);
    return {
      middle: Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null,
      area,
    };
  });
  return {
    paths,
    box,
    middles: measures.map(measure => measure.middle),
    areas: measures.map(measure => measure.area),
  };
}
