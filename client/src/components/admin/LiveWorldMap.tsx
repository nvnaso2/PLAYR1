import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ComposableMap, Geographies, Geography, Graticule, Marker, Sphere } from "react-simple-maps";

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";
const INITIAL_GLOBE_ROTATION: [number, number, number] = [95, -12, 0];

export interface AppInstallLocation {
  countryCode: string;
  regionCode: string | null;
  downloads: number;
}

export interface LiveLocation {
  country: string | null;
  city: string | null;
  lat: number;
  lng: number;
  userCount: number;
  eventCount: number;
}

const normalizeRegionName = (name: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

const regionDisplayNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryCodeByName = new Map<string, string>();
for (let first = 65; first <= 90; first += 1) {
  for (let second = 65; second <= 90; second += 1) {
    const code = String.fromCharCode(first, second);
    const name = regionDisplayNames.of(code);
    if (name && name !== code && name !== "Unknown Region") {
      countryCodeByName.set(normalizeRegionName(name), code);
    }
  }
}

const countryNameAliases: Record<string, string> = {
  unitedstatesofamerica: "US",
  unitedstates: "US",
  russia: "RU",
  southkorea: "KR",
  skorea: "KR",
  northkorea: "KP",
  nkorea: "KP",
  demrepcongo: "CD",
  democraticrepublicofthecongo: "CD",
  congo: "CG",
  centralafricanrep: "CF",
  dominicanrep: "DO",
  bosniaandherz: "BA",
  equatorialguinea: "GQ",
  eqguinea: "GQ",
  ssudan: "SS",
  southsudan: "SS",
  solomonis: "SB",
  westsahara: "EH",
  wsahara: "EH",
  ivorycoast: "CI",
  czechrepublic: "CZ",
  czechrep: "CZ",
  iran: "IR",
  syria: "SY",
  tanzania: "TZ",
  bolivia: "BO",
  venezuela: "VE",
  moldova: "MD",
  laos: "LA",
  swaziland: "SZ",
  macedonia: "MK",
  palestine: "PS",
  bahamas: "BS",
  gambia: "GM",
  brunei: "BN",
};

function countryCodeForName(name: string) {
  const normalized = normalizeRegionName(name);
  return countryNameAliases[normalized] ?? countryCodeByName.get(normalized) ?? null;
}

function flagEmojiForCountryCode(code: string | null | undefined) {
  if (!code || !/^[A-Z]{2}$/i.test(code)) return null;
  return Array.from(code.toUpperCase())
    .map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0)))
    .join("");
}

function getCountryName(geography: Record<string, unknown>) {
  const properties = geography.properties;
  if (!properties || typeof properties !== "object") return "";
  const name = (properties as Record<string, unknown>).name;
  return typeof name === "string" ? name : "";
}

function isVisibleOnGlobe(location: LiveLocation, rotation: [number, number, number]) {
  const radians = Math.PI / 180;
  const locationLat = location.lat * radians;
  const locationLng = location.lng * radians;
  const centerLat = -rotation[1] * radians;
  const centerLng = -rotation[0] * radians;
  const cosineDistance =
    Math.sin(locationLat) * Math.sin(centerLat) +
    Math.cos(locationLat) * Math.cos(centerLat) * Math.cos(locationLng - centerLng);
  return cosineDistance >= -0.02;
}

const US_STATES = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["FL", "Florida"], ["GA", "Georgia"],
  ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"], ["IA", "Iowa"],
  ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"], ["MD", "Maryland"],
  ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"], ["MS", "Mississippi"], ["MO", "Missouri"],
  ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"], ["NH", "New Hampshire"], ["NJ", "New Jersey"],
  ["NM", "New Mexico"], ["NY", "New York"], ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"],
  ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"],
  ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"],
  ["VA", "Virginia"], ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
] as const;

interface Props {
  locations: LiveLocation[];
  compact?: boolean;
  appInstallLocations?: AppInstallLocation[];
  appInstallLocationsLoading?: boolean;
  appInstallLocationsError?: boolean;
}

export function LiveWorldMap({
  locations,
  compact = false,
  appInstallLocations = [],
  appInstallLocationsLoading = false,
  appInstallLocationsError = false,
}: Props) {
  const [hovered, setHovered] = useState<LiveLocation | null>(null);
  const [globeRotation, setGlobeRotation] = useState<[number, number, number]>(INITIAL_GLOBE_ROTATION);
  const [selectedCountry, setSelectedCountry] = useState<{ name: string; code: string | null } | null>(null);
  const [isPointerDown, setIsPointerDown] = useState(false);
  const dragRef = useRef<{ pointerId: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressCountryClickRef = useRef(false);

  const maxUsers = useMemo(() => {
    return Math.max(1, ...locations.map((l) => l.userCount));
  }, [locations]);

  const totalUsers = useMemo(
    () => locations.reduce((sum, l) => sum + l.userCount, 0),
    [locations],
  );
  const totalCountries = useMemo(
    () => new Set(locations.map((l) => l.country).filter(Boolean)).size,
    [locations],
  );
  const totalEvents = useMemo(
    () => locations.reduce((sum, l) => sum + l.eventCount, 0),
    [locations],
  );
  const topMarket = useMemo(
    () => [...locations].sort((a, b) => b.userCount - a.userCount)[0],
    [locations],
  );
  const topLocationKeys = useMemo(
    () => new Set([...locations].sort((a, b) => b.userCount - a.userCount).slice(0, 2).map((location) => `${location.lat}-${location.lng}`)),
    [locations],
  );
  const visibleLocations = useMemo(
    () => compact ? locations.filter((location) => isVisibleOnGlobe(location, globeRotation)) : locations,
    [compact, globeRotation, locations],
  );
  const selectedCountryDownloads = selectedCountry?.code
    ? appInstallLocations
      .filter((location) => location.countryCode === selectedCountry.code)
      .reduce((sum, location) => sum + location.downloads, 0)
    : 0;
  const stateDownloads = useMemo(() => {
    const counts = new Map<string, number>();
    for (const location of appInstallLocations) {
      if (location.countryCode === "US" && location.regionCode) {
        counts.set(location.regionCode, (counts.get(location.regionCode) ?? 0) + location.downloads);
      }
    }
    return counts;
  }, [appInstallLocations]);

  useEffect(() => {
    if (!compact || selectedCountry || isPointerDown || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const spinTimer = window.setInterval(() => {
      setGlobeRotation(([longitude, latitude]) => [longitude + 0.32, latitude, 0]);
    }, 80);
    return () => window.clearInterval(spinTimer);
  }, [compact, isPointerDown, selectedCountry]);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || event.pointerId !== drag.pointerId) return;

      const deltaX = event.clientX - drag.x;
      const deltaY = event.clientY - drag.y;
      drag.x = event.clientX;
      drag.y = event.clientY;
      if (!drag.moved && Math.abs(deltaX) + Math.abs(deltaY) < 2) return;

      drag.moved = true;
      event.preventDefault();
      setGlobeRotation(([longitude, latitude]) => [
        longitude + deltaX * 0.45,
        Math.max(-75, Math.min(75, latitude - deltaY * 0.35)),
        0,
      ]);
    };

    const handlePointerEnd = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || event.pointerId !== drag.pointerId) return;
      dragRef.current = null;
      setIsPointerDown(false);
      if (drag.moved) {
        suppressCountryClickRef.current = true;
        window.setTimeout(() => {
          suppressCountryClickRef.current = false;
        }, 0);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: false });
    window.addEventListener("pointerup", handlePointerEnd);
    window.addEventListener("pointercancel", handlePointerEnd);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
    };
  }, []);

  const beginGlobeDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!compact || selectedCountry || (event.pointerType === "mouse" && event.button !== 0)) return;
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };
    setIsPointerDown(true);
  };

  const selectCountry = (geography: Record<string, unknown>) => {
    const featureName = getCountryName(geography);
    if (!featureName) return;
    const code = countryCodeForName(featureName);
    setSelectedCountry({
      name: code ? regionDisplayNames.of(code) ?? featureName : featureName,
      code,
    });
  };

  const intensityLabel = hovered
    ? hovered.userCount / maxUsers >= 0.75
      ? "High activity"
      : hovered.userCount / maxUsers >= 0.4
        ? "Medium activity"
        : "Low activity"
    : "";

  return (
    <div
      className={compact ? "min-w-0" : "overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-none"}
      data-testid="live-world-map"
    >
      <style>{`
        @keyframes playr1-map-marker-in {
          0% { opacity: 0; transform: scale(.35); }
          70% { opacity: 1; transform: scale(1.08); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes playr1-map-pulse {
          0%, 100% { opacity: .15; transform: scale(.75); }
          50% { opacity: .48; transform: scale(1.65); }
        }
        @media (prefers-reduced-motion: reduce) {
          .playr1-map-marker, .playr1-map-pulse { animation: none !important; }
        }
      `}</style>
      <div className={`${compact ? "px-1 pb-2 pt-1" : "border-b border-zinc-800 px-4 py-4 sm:px-5"}`}>
        <div className={`flex ${compact ? "items-center" : "flex-col gap-4 sm:flex-row sm:items-start"} justify-between`}>
          <div>
            {!compact && <p className="text-[10px] font-black uppercase tracking-[0.24em] text-orange-500">Live network</p>}
            <h4 className={`${compact ? "text-[11px] uppercase tracking-[0.18em]" : "mt-1 text-xl"} font-bold tracking-tight text-white`}>
              {compact ? "Live activity" : "Global activity"}
            </h4>
            {!compact && <p className="mt-1 text-xs text-zinc-400">Active users and event signals from the last 60 minutes.</p>}
          </div>
          {!compact && (
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-zinc-700 bg-black px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              Live
            </div>
          )}
        </div>
        {!compact && <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {[
            { label: "Active users", value: totalUsers, accent: "text-orange-500" },
            { label: "Events", value: totalEvents, accent: "text-zinc-100" },
            { label: "Countries online", value: totalCountries, accent: "text-zinc-100" },
            { label: "Top market", value: topMarket?.city || topMarket?.country || "—", accent: "text-orange-500" },
          ].map((metric) => (
            <div key={metric.label} className="min-w-[128px] flex-1 rounded-xl border border-zinc-800 bg-black px-3 py-2.5">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-500">{metric.label}</p>
              <p className={`mt-1 truncate text-lg font-black tracking-tight ${metric.accent}`}>{metric.value}</p>
            </div>
          ))}
        </div>}
      </div>
      <div
        className={compact
          ? `relative overflow-hidden ${isPointerDown ? "cursor-grabbing" : "cursor-grab"}`
          : "relative bg-[#090909]"}
        style={{
          aspectRatio: compact ? "1.55 / 1" : "2 / 1",
          backgroundColor: compact ? "transparent" : "#090909",
          touchAction: compact ? "none" : undefined,
          backgroundImage: compact
            ? "radial-gradient(ellipse at 50% 48%, rgba(255,255,255,.12), transparent 38%), radial-gradient(ellipse at 50% 54%, rgba(249,115,22,.12), transparent 62%), radial-gradient(ellipse at 50% 50%, rgba(55,52,48,.3), transparent 78%)"
            : "linear-gradient(rgba(255,255,255,.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.02) 1px, transparent 1px)",
          backgroundSize: compact ? "auto, auto, auto" : "42px 42px, 42px 42px, auto",
        }}
        onPointerDown={beginGlobeDrag}
      >
        <ComposableMap
          width={800}
          height={compact ? 520 : 450}
          viewBox={compact ? "0 0 800 520" : "0 0 800 450"}
          projection={compact ? "geoOrthographic" : "geoEqualEarth"}
          projectionConfig={compact
            ? { scale: 255, rotate: globeRotation }
            : { scale: 155 }}
          style={{ width: "100%", height: "100%" }}
        >
          {compact && (
            <>
              <defs>
                <radialGradient id="playr1-globe-surface" cx="35%" cy="28%" r="78%">
                  <stop offset="0%" stopColor="#34312d" />
                  <stop offset="62%" stopColor="#211f1d" />
                  <stop offset="100%" stopColor="#141312" />
                </radialGradient>
                <pattern id="playr1-globe-land" width="7" height="7" patternUnits="userSpaceOnUse">
                  <rect width="7" height="7" fill="#f1eee7" />
                  <circle cx="1.5" cy="1.5" r=".55" fill="#978b79" fillOpacity=".48" />
                </pattern>
              </defs>
              <Sphere
                fill="url(#playr1-globe-surface)"
                stroke="#fdba74"
                strokeOpacity={0.4}
                strokeWidth={1.25}
              />
            </>
          )}
          <Geographies geography={GEO_URL}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const name = getCountryName(geo);
                const code = countryCodeForName(name);
                const isSelected = !!selectedCountry?.code && selectedCountry.code === code;
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    onClick={() => {
                      if (suppressCountryClickRef.current) return;
                      if (compact) selectCountry(geo);
                    }}
                    fill={compact ? "url(#playr1-globe-land)" : "#1c1c1c"}
                    stroke={isSelected ? "#f97316" : compact ? "#c9c1b4" : "#444444"}
                    strokeOpacity={isSelected ? 1 : compact ? 0.52 : 0.6}
                    strokeWidth={isSelected ? 1.5 : compact ? 0.45 : 0.35}
                    style={{
                      default: { outline: "none", cursor: compact ? "pointer" : "default" },
                      hover: { outline: "none", fill: compact ? "#ffffff" : "#2a2a2a" },
                      pressed: { outline: "none" },
                    }}
                  />
                );
              })
            }
          </Geographies>
          {compact && (
            <Graticule
              stroke="#ffffff"
              strokeOpacity={0.12}
              strokeWidth={0.5}
              step={[15, 15]}
              fill="none"
              pointerEvents="none"
            />
          )}
          {visibleLocations.map((loc, i) => {
            const intensity = Math.min(1, loc.userCount / maxUsers);
            const radius = 3 + intensity * 6;
            return (
              <Marker
                key={`${loc.lat}-${loc.lng}-${i}`}
                coordinates={[loc.lng, loc.lat]}
                onMouseEnter={() => setHovered(loc)}
                onMouseLeave={() => setHovered((h) => (h === loc ? null : h))}
                data-testid={`live-map-dot-${i}`}
                style={{ default: { cursor: "pointer" }, hover: { cursor: "pointer" }, pressed: {} }}
              >
                {topLocationKeys.has(`${loc.lat}-${loc.lng}`) && (
                  <circle
                    className="playr1-map-pulse"
                    r={radius + 8}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth={1}
                    style={{ animation: `playr1-map-pulse 2.8s ease-in-out ${i * 120}ms infinite` }}
                    pointerEvents="none"
                  />
                )}
                <circle
                  r={radius + 4}
                  fill="#f97316"
                  fillOpacity={0.16}
                  pointerEvents="none"
                />
                <circle
                  className="playr1-map-marker"
                  r={radius}
                  fill="#f97316"
                  fillOpacity={0.52 + intensity * 0.48}
                  stroke="#fdba74"
                  strokeWidth={0.7}
                  style={{ transformOrigin: "center", animation: `playr1-map-marker-in 500ms ease-out ${Math.min(i * 55, 700)}ms both` }}
                >
                  <title>
                    {[loc.city, loc.country].filter(Boolean).join(", ") || "Unknown location"}
                    {" — "}
                    {loc.userCount} {loc.userCount === 1 ? "user" : "users"}, {loc.eventCount}{" "}
                    {loc.eventCount === 1 ? "event" : "events"}
                  </title>
                </circle>
              </Marker>
            );
          })}
        </ComposableMap>
        {!compact && (
          <div className="absolute bottom-3 left-3 rounded-xl border border-zinc-800 bg-black/90 px-3 py-2 text-[9px] uppercase tracking-[0.14em] text-zinc-400">
            <p className="mb-1 font-bold text-zinc-300">Activity</p>
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500/50" />
              <span className="h-2 w-2 rounded-full bg-orange-500/75" />
              <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
              <span>Less</span><span className="text-zinc-600">/</span><span>More</span>
            </div>
          </div>
        )}
        {hovered && (
          <div
            className={compact
              ? "pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#141312]/95 via-[#141312]/80 to-transparent px-4 pb-3 pt-7 text-xs"
              : "pointer-events-none absolute bottom-3 right-3 min-w-[190px] max-w-[calc(100%-1.5rem)] rounded-xl border border-zinc-700 bg-[#111111]/95 px-3.5 py-3 text-xs shadow-2xl"}
            data-testid="live-map-hover-label"
            aria-live="polite"
          >
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-orange-500">Location readout</p>
            <p className="mt-1 text-sm font-bold text-white">
              {[hovered.city, hovered.country].filter(Boolean).join(", ") || "Unknown location"}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-3 border-t border-zinc-800 pt-2">
              <div><p className="text-[9px] uppercase tracking-wider text-zinc-500">Active users</p><p className="mt-0.5 font-bold text-orange-500">{hovered.userCount}</p></div>
              <div><p className="text-[9px] uppercase tracking-wider text-zinc-500">Events</p><p className="mt-0.5 font-bold text-zinc-200">{hovered.eventCount}</p></div>
            </div>
            <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">{intensityLabel}</p>
          </div>
        )}
      </div>
      <Dialog
        open={compact && selectedCountry !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedCountry(null);
        }}
      >
        <DialogContent
          className="max-h-[85dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-2xl border border-white/15 bg-gradient-to-br from-[#24211f]/95 via-[#111110]/95 to-black/95 p-0 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.09),0_24px_80px_rgba(0,0,0,.8),0_0_32px_rgba(249,115,22,.12)] backdrop-blur-2xl"
          aria-describedby={undefined}
          data-testid="live-map-country-details"
        >
          <div aria-hidden="true" className="h-px bg-gradient-to-r from-orange-400/70 via-white/25 to-transparent" />
          <DialogHeader className="border-b border-white/10 bg-gradient-to-r from-orange-500/[0.06] via-white/[0.025] to-transparent px-5 pb-4 pt-5 pr-12 text-left">
            <div className="flex min-w-0 items-center gap-3">
              {flagEmojiForCountryCode(selectedCountry?.code) && (
                <span
                  className="shrink-0 text-2xl leading-none drop-shadow-[0_1px_8px_rgba(255,255,255,.12)]"
                  role="img"
                  aria-label={`${selectedCountry?.name} flag`}
                >
                  {flagEmojiForCountryCode(selectedCountry?.code)}
                </span>
              )}
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-bold text-white">
                  {selectedCountry?.name}
                </DialogTitle>
                <DialogDescription className="text-[10px] leading-relaxed text-zinc-400">
                  Download estimates use each user’s first authenticated app open.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="px-5 py-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-orange-400">App downloads</p>
                <p className="mt-1 text-[10px] text-zinc-500">Geolocated first opens</p>
              </div>
              <p className="text-3xl font-black leading-none tabular-nums text-white" aria-live="polite">
                {appInstallLocationsLoading ? "…" : appInstallLocationsError || !selectedCountry?.code ? "—" : selectedCountryDownloads.toLocaleString()}
              </p>
            </div>
            {appInstallLocationsError && (
              <p className="mt-3 text-xs text-zinc-400">Download totals could not be loaded.</p>
            )}
            {!selectedCountry?.code && (
              <p className="mt-3 text-xs text-zinc-400">This map region could not be matched to a country code.</p>
            )}
            {selectedCountry?.code === "US" && (
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-400">
                  <span>All 50 states</span>
                  <span className="text-zinc-500">First opens</span>
                </div>
                <div className="grid max-h-[42dvh] grid-cols-2 gap-x-5 overflow-y-auto pr-1 sm:grid-cols-3">
                  {US_STATES.map(([code, name]) => (
                    <div key={code} className="flex min-w-0 items-center justify-between gap-2 border-b border-white/[0.06] py-2 text-[11px]">
                      <span className="truncate text-zinc-300">{name}</span>
                      <span className="shrink-0 font-semibold tabular-nums text-white">
                        {appInstallLocationsLoading ? "…" : appInstallLocationsError ? "—" : (stateDownloads.get(code) ?? 0).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
