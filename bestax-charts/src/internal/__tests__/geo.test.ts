import { MAP_WIDTH, layoutMap, middleLongitude, windForSphere } from '../geo';
import type { GeoGeometry } from '../geo';

/** A square a degree a side with its corner at `x`, `y`, wound as d3-geo reads it. */
const square = (x: number, y: number): GeoGeometry => ({
  type: 'Polygon',
  coordinates: [
    [
      [x, y],
      [x, y + 1],
      [x + 1, y + 1],
      [x + 1, y],
      [x, y],
    ],
  ],
});

/** The same square wound the other way, as RFC 7946 GeoJSON winds it. */
const rfcSquare = (x: number, y: number): GeoGeometry => ({
  type: 'Polygon',
  coordinates: [
    (square(x, y).coordinates as number[][][])[0].slice().reverse(),
  ],
});

const collection = (...geometries: GeoGeometry[]): GeoGeometry => ({
  type: 'GeometryCollection',
  geometries,
});

describe('middleLongitude', () => {
  it('is halfway between the shapes', () => {
    expect(middleLongitude(collection(square(10, 0), square(29, 0)))).toBe(20);
  });

  it('goes the short way round across the 180th meridian', () => {
    // From 170°E east to 171°W: halfway is 179.5°E.
    expect(middleLongitude(collection(square(170, 0), square(-172, 0)))).toBe(
      179.5
    );
    // From 176°E east to 169°W: halfway is past the meridian, at 176.5°W.
    expect(middleLongitude(collection(square(176, 0), square(-170, 0)))).toBe(
      -176.5
    );
  });

  it('is the prime meridian for shapes that circle the earth, or none', () => {
    const band: GeoGeometry = {
      type: 'Polygon',
      coordinates: [
        [
          [-180, -10],
          [-180, 10],
          [0, 10],
          [180, 10],
          [180, -10],
          [0, -10],
          [-180, -10],
        ],
      ],
    };
    expect(middleLongitude(collection(band))).toBe(0);
    expect(middleLongitude(collection())).toBe(0);
  });
});

describe('windForSphere', () => {
  it('turns round a polygon wound the RFC 7946 way, and leaves the given one alone', () => {
    const given = rfcSquare(0, 0);
    const wound = windForSphere(given);
    expect(wound.coordinates).toEqual(square(0, 0).coordinates);
    expect(given.coordinates).toEqual(rfcSquare(0, 0).coordinates);
  });

  it('leaves a polygon d3-geo reads as it is', () => {
    expect(windForSphere(square(0, 0)).coordinates).toEqual(
      square(0, 0).coordinates
    );
  });

  it('winds the polygons of a multipolygon and of a collection', () => {
    const multi = windForSphere({
      type: 'MultiPolygon',
      coordinates: [rfcSquare(0, 0).coordinates, square(5, 0).coordinates],
    });
    expect(multi.coordinates).toEqual([
      square(0, 0).coordinates,
      square(5, 0).coordinates,
    ]);
    const parts = windForSphere({
      type: 'GeometryCollection',
      geometries: [rfcSquare(0, 0), null],
    });
    expect(parts.geometries).toEqual([square(0, 0), null]);
  });

  it('leaves other geometries alone', () => {
    const point = { type: 'Point', coordinates: [1, 2] };
    expect(windForSphere(point)).toBe(point);
  });
});

describe('layoutMap', () => {
  it('fits the shapes to the map width, and draws each', () => {
    const layout = layoutMap([square(0, 0), square(2, 0)], 'equalEarth');
    expect(layout.box!.width).toBeCloseTo(MAP_WIDTH, 0);
    expect(layout.box!.height).toBeGreaterThan(0);
    expect(layout.paths).toHaveLength(2);
    expect(layout.paths.every(path => path.startsWith('M'))).toBe(true);
  });

  it('draws an RFC 7946 square as the square, not the earth around it', () => {
    const rfc = layoutMap([rfcSquare(0, 0), square(2, 0)], 'equirectangular');
    const d3 = layoutMap([square(0, 0), square(2, 0)], 'equirectangular');
    expect(rfc).toEqual(d3);
    // Three degrees across and one tall. Read the RFC way round, the square
    // would be the whole earth, which this projection draws half as tall as
    // it's wide.
    expect(rfc.box!.height).toBeCloseTo(MAP_WIDTH / 3, 0);
  });

  it('centers a world projection on the shapes, across the 180th meridian too', () => {
    // From 177°E to 178°W: five degrees across, not three hundred and fifty
    // five, so the map is far taller than a sliver.
    const layout = layoutMap([square(177, 0), square(-179, 0)], 'equalEarth');
    expect(layout.box!.height).toBeGreaterThan(MAP_WIDTH / 10);
  });

  it('gives a null geometry, or one off the projection, an empty path', () => {
    const layout = layoutMap(
      [null, square(-83, 39), square(-67, 18)],
      'albersUsa'
    );
    expect(layout.paths[0]).toBe('');
    expect(layout.paths[1]).not.toBe('');
    expect(layout.paths[2]).toBe('');
  });

  it('has no box with nothing to draw', () => {
    expect(layoutMap([], 'mercator')).toEqual({
      paths: [],
      box: null,
      middles: [],
      areas: [],
    });
    expect(layoutMap([null], 'identity')).toEqual({
      paths: [''],
      box: null,
      middles: [null],
      areas: [0],
    });
  });

  it('takes an unknown projection as equalEarth', () => {
    const shapes = [square(0, 0), square(2, 0)];
    expect(layoutMap(shapes, 'globe' as never)).toEqual(
      layoutMap(shapes, 'equalEarth')
    );
  });

  it("puts a geometry's middle on its largest part, and measures it whole", () => {
    // A big square at the left and a small one far to the right, flat.
    const big: GeoGeometry = {
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [0, 4],
          [4, 4],
          [4, 0],
          [0, 0],
        ],
      ],
    };
    const multi: GeoGeometry = {
      type: 'MultiPolygon',
      coordinates: [square(9, 0).coordinates, big.coordinates],
    };
    // The same parts as a collection, one of them in a collection of its
    // own, with a member that's nothing.
    const parts = {
      type: 'GeometryCollection',
      geometries: [square(9, 0), collection(big), null],
    };
    const layout = layoutMap([multi, null, parts], 'identity');
    // Ten units across, a hundred map units to each.
    expect(layout.middles[0]!.x).toBeCloseTo(200, 5);
    expect(layout.middles[0]!.y).toBeCloseTo(200, 5);
    expect(layout.areas[0]).toBeCloseTo(170000, 0);
    expect(layout.middles[1]).toBeNull();
    expect(layout.middles[2]!.x).toBeCloseTo(200, 5);
    expect(layout.middles[2]!.y).toBeCloseTo(200, 5);
    expect(layout.areas[2]).toBeCloseTo(170000, 0);
    // A shape the projection leaves off has neither.
    const off = layoutMap([square(-83, 39), square(-67, 18)], 'albersUsa');
    expect(off.middles[1]).toBeNull();
    expect(off.areas[1]).toBe(0);
  });

  it('lays flat coordinates out as they are, with y running up', () => {
    const layout = layoutMap([square(0, 0), square(0, 1)], 'identity');
    expect(layout.box).toEqual({ x: 0, y: 0, width: 1000, height: 2000 });
    expect(layout.paths[1]).toMatch(/^M0,1000/);
  });
});
