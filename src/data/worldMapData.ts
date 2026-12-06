import { geoMercator, geoNaturalEarth1, geoPath, type GeoProjection } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon } from 'geojson';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas50m from 'world-atlas/countries-50m.json';
import { COUNTRIES_DATA } from './countriesData';
import type { CountryData, Region } from '../types/geography';

export type MapRegion =
  | 'World'
  | 'Europe'
  | 'South America'
  | 'North & Central America'
  | 'Africa'
  | 'Asia'
  | 'Oceania';

export const MAP_REGIONS: MapRegion[] = [
  'World',
  'Europe',
  'South America',
  'North & Central America',
  'Africa',
  'Asia',
  'Oceania',
];

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 560;

export interface ProjectedCountry {
  /** ISO 3166-1 numeric 3-digit string from TopoJSON */
  ccn3: string;
  /** Matched sovereign country data, or null for non-sovereign land/territories */
  country: CountryData | null;
  /** Raw TopoJSON fallback name (e.g. Greenland, Antarctica) */
  fallbackName: string;
  /** Whether this country belongs to the currently selected MapRegion */
  inRegion: boolean;
  /** Projected SVG path `d` attribute for the active map viewport */
  pathD: string;
  /** Visual anchor point `[x, y]` on the largest visible polygon (for labels/snap targets) */
  anchor: [number, number];
  /** Screen bounding box `[[x0, y0], [x1, y1]]` of the largest visible polygon */
  mainlandBounds: [[number, number], [number, number]];
  /** Projected pixel area of the largest visible polygon on the 1000x560 canvas */
  pixelArea: number;
  /** Whether the country is tiny on this viewport and benefits from a halo dot */
  isTinyOnMap: boolean;
}

export interface IsolatedCountryShape {
  country: CountryData;
  /** SVG path centered in a normalized 200x200 viewBox for standalone silhouette cards */
  shapePathD: string;
  /** Exact path projected on the region's 1000x560 map, translated to origin (0,0) for 1:1 drag ghost */
  mapScalePathD: string;
  /** Width/height of the mainland shape at map scale */
  mapScaleWidth: number;
  mapScaleHeight: number;
  /** Top-left coordinate `[x0, y0]` on the 1000x560 map where the mainland shape starts */
  mapOrigin: [number, number];
  /** Center `[cx, cy]` on the 1000x560 map */
  mapCenter: [number, number];
}

// Convert TopoJSON once at module load
const topology = worldAtlas50m as unknown as Topology<{
  countries: GeometryCollection<{ name?: string }>;
}>;

const ALL_FEATURES: Feature<Geometry, { name?: string }>[] = (
  feature(topology, topology.objects.countries) as FeatureCollection<Geometry, { name?: string }>
).features.filter((f) => {
  // Exclude Antarctica (010) for a cleaner, fuller world map canvas
  const id = String(f.id ?? '').padStart(3, '0');
  return id !== '010';
});

const COUNTRY_BY_CCN3 = new Map<string, CountryData>(
  COUNTRIES_DATA.filter((c) => c.ccn3 && c.ccn3 !== '000').map((c) => [c.ccn3, c])
);

export function mapGeographyRegionToMapRegion(region?: Region): MapRegion {
  if (!region || region === 'All') return 'World';
  if (region === 'Americas') return 'South America';
  return region;
}

export function isCountryInMapRegion(country: CountryData, region: MapRegion): boolean {
  if (region === 'World') return true;
  if (region === 'South America') return country.subregion === 'South America';
  if (region === 'North & Central America') {
    return country.region === 'Americas' && country.subregion !== 'South America';
  }
  return country.region === region;
}

export function createMapProjection(region: MapRegion): GeoProjection {
  switch (region) {
    case 'Europe':
      return geoMercator()
        .center([16, 52])
        .scale(560)
        .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 12]);
    case 'South America':
      return geoMercator()
        .center([-60, -23])
        .scale(410)
        .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2]);
    case 'North & Central America':
      return geoMercator()
        .center([-92, 34])
        .scale(350)
        .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 38]);
    case 'Africa':
      return geoMercator()
        .center([18, 2])
        .scale(370)
        .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2]);
    case 'Asia':
      return geoMercator()
        .center([90, 31])
        .scale(330)
        .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 22]);
    case 'Oceania':
      return geoMercator()
        .rotate([-155, 0])
        .center([0, -22])
        .scale(440)
        .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2]);
    case 'World':
    default:
      return geoNaturalEarth1()
        .scale(178)
        .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 22]);
  }
}

/**
 * Extracts the largest polygon (mainland) of a country feature that falls closest
 * to the viewport, preventing overseas territories (e.g. French Guiana for France,
 * Alaska for US) from pulling centroids or isolated shapes off-center.
 */
function getMainlandFeature(
  feat: Feature<Geometry, { name?: string }>,
  pathGen: ReturnType<typeof geoPath>,
  preferViewport: boolean
): Feature<Polygon> | Feature<Geometry> {
  const geom = feat.geometry;
  if (!geom || geom.type !== 'MultiPolygon') {
    return feat;
  }

  const polys = (geom as MultiPolygon).coordinates;
  let bestFeature: Feature<Polygon> | null = null;
  let bestScore = -1;

  for (const coords of polys) {
    const polyFeat: Feature<Polygon> = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: coords },
    };
    const area = pathGen.area(polyFeat);
    if (!Number.isFinite(area) || area <= 0) continue;

    const centroid = pathGen.centroid(polyFeat);
    if (!centroid || !Number.isFinite(centroid[0]) || !Number.isFinite(centroid[1])) continue;

    const inside =
      centroid[0] >= -20 &&
      centroid[0] <= MAP_WIDTH + 20 &&
      centroid[1] >= -20 &&
      centroid[1] <= MAP_HEIGHT + 20;

    // Strongly prefer polygons visible in the current viewport when computing regional focus
    const score = preferViewport && inside ? area * 1000 : area;
    if (score > bestScore) {
      bestScore = score;
      bestFeature = polyFeat;
    }
  }

  return bestFeature ?? feat;
}

const REGION_CACHE = new Map<MapRegion, ProjectedCountry[]>();

export function getProjectedMapForRegion(region: MapRegion): ProjectedCountry[] {
  const cached = REGION_CACHE.get(region);
  if (cached) return cached;

  const projection = createMapProjection(region);
  const pathGen = geoPath(projection);

  const projected: ProjectedCountry[] = [];

  for (const feat of ALL_FEATURES) {
    const ccn3 = String(feat.id ?? '').padStart(3, '0');
    const country = COUNTRY_BY_CCN3.get(ccn3) ?? null;
    const pathD = pathGen(feat);
    if (!pathD) continue;

    const inRegion = country ? isCountryInMapRegion(country, region) : false;
    const mainland = getMainlandFeature(feat, pathGen, region !== 'World');
    let anchor = pathGen.centroid(mainland) as [number, number];
    const bounds = pathGen.bounds(mainland);
    const pixelArea = pathGen.area(mainland);

    // Fallback to country's curated latlng if centroid is invalid
    if ((!anchor || !Number.isFinite(anchor[0]) || !Number.isFinite(anchor[1])) && country) {
      const pt = projection([country.latlng[1], country.latlng[0]]);
      anchor = pt ? [pt[0], pt[1]] : [MAP_WIDTH / 2, MAP_HEIGHT / 2];
    }

    // For Russia in Europe view, place anchor over European Russia (Moscow region)
    if (region === 'Europe' && country?.cca2 === 'RU') {
      const moscow = projection([38, 56]);
      if (moscow) anchor = [moscow[0], moscow[1]];
    }

    const validBounds: [[number, number], [number, number]] =
      bounds &&
      Number.isFinite(bounds[0][0]) &&
      Number.isFinite(bounds[1][0])
        ? bounds
        : [
            [anchor[0] - 8, anchor[1] - 8],
            [anchor[0] + 8, anchor[1] + 8],
          ];

    projected.push({
      ccn3,
      country,
      fallbackName: feat.properties?.name || country?.name || 'Territory',
      inRegion,
      pathD,
      anchor: [anchor[0], anchor[1]],
      mainlandBounds: validBounds,
      pixelArea: Number.isFinite(pixelArea) ? pixelArea : 0,
      isTinyOnMap: !Number.isFinite(pixelArea) || pixelArea < 160,
    });
  }

  REGION_CACHE.set(region, projected);
  return projected;
}

/**
 * Generates an isolated, centered SVG silhouette for a country (used in both
 * "Drag Country Shapes onto Map" and "Name the Country Shapes" exercises).
 */
export function buildIsolatedCountryShape(
  country: CountryData,
  region: MapRegion
): IsolatedCountryShape | null {
  const feat = ALL_FEATURES.find(
    (f) => String(f.id ?? '').padStart(3, '0') === country.ccn3
  );
  if (!feat) return null;

  // 1. Map-scale silhouette (matches the exact projection & size of the current region map)
  const regionProj = createMapProjection(region);
  const regionPathGen = geoPath(regionProj);
  const mainland = getMainlandFeature(feat, regionPathGen, region !== 'World');
  const mapBounds = regionPathGen.bounds(mainland);
  const mapScalePathD = regionPathGen(mainland);
  if (
    !mapScalePathD ||
    !mapBounds ||
    !Number.isFinite(mapBounds[0][0]) ||
    !Number.isFinite(mapBounds[1][0])
  ) {
    return null;
  }

  const mapScaleWidth = Math.max(8, mapBounds[1][0] - mapBounds[0][0]);
  const mapScaleHeight = Math.max(8, mapBounds[1][1] - mapBounds[0][1]);
  const mapOrigin: [number, number] = [mapBounds[0][0], mapBounds[0][1]];
  const mapCenter: [number, number] = [
    (mapBounds[0][0] + mapBounds[1][0]) / 2,
    (mapBounds[0][1] + mapBounds[1][1]) / 2,
  ];

  // 2. Normalized 200x200 silhouette for crisp standalone shape cards
  // Use a local Mercator fitted specifically to the mainland polygon so every shape looks clean and distortion-free
  const normProj = geoMercator().fitExtent(
    [
      [18, 18],
      [182, 182],
    ],
    mainland
  );
  const normPathGen = geoPath(normProj);
  const shapePathD = normPathGen(mainland) || mapScalePathD;

  return {
    country,
    shapePathD,
    mapScalePathD,
    mapScaleWidth,
    mapScaleHeight,
    mapOrigin,
    mapCenter,
  };
}

/**
 * Returns sovereign countries in a region that are clearly visible on the map
 * (optional minimum pixel area filter for shape-dragging puzzles).
 */
export function getPlayableCountriesForRegion(
  region: MapRegion,
  minPixelArea = 0
): ProjectedCountry[] {
  const all = getProjectedMapForRegion(region);
  return all.filter((item) => {
    if (!item.country || !item.inRegion) return false;
    // Keep countries whose anchor lies comfortably inside the visible viewport
    const [x, y] = item.anchor;
    if (x < 6 || x > MAP_WIDTH - 6 || y < 6 || y > MAP_HEIGHT - 6) return false;
    return item.pixelArea >= minPixelArea;
  });
}
