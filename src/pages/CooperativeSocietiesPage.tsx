import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { EmptyState } from "@/components/ui/EmptyState";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import {
  COOPERATIVE_SOCIETY_STATUSES,
  DEFAULT_COOPERATIVE_SOCIETIES,
} from "@/config/cooperative-societies";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { fetchPublicSocieties } from "@/lib/api/client";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import { cn } from "@/lib/utils/cn";
import type { CooperativeSocietyRow, CooperativeSocietyStatus } from "@/types";

type SearchFieldScope = "all" | "name" | "address" | "reg";
type SortMode = "serial" | "name_asc" | "name_desc" | "district_asc";
type ViewMode = "table" | "cards";

const PAGE_SIZE = 25;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightMatch(text: string, query: string): ReactNode {
  const trimmed = query.trim();
  if (!trimmed || !text) return text;
  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
  const parts = text.split(regex);
  if (parts.length <= 1) return text;

  return parts.map((part, idx) =>
    part.toLowerCase() === trimmed.toLowerCase() ? (
      <mark
        key={idx}
        className="rounded-sm bg-champagne/35 px-0.5 font-semibold text-midnight"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function getStatusBadgeClasses(status: CooperativeSocietyStatus): string {
  switch (status) {
    case "Functional":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "Non-Functional/Dormant":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "Under Liquidation":
      return "border-orange-200 bg-orange-50 text-orange-800";
    case "Liquidated":
      return "border-red-200 bg-red-50 text-red-800";
    default:
      return "border-midnight/15 bg-ivory text-midnight";
  }
}

function getStatusDotClasses(status: CooperativeSocietyStatus): string {
  switch (status) {
    case "Functional":
      return "bg-emerald-600";
    case "Non-Functional/Dormant":
      return "bg-amber-500";
    case "Under Liquidation":
      return "bg-orange-600";
    case "Liquidated":
      return "bg-red-600";
    default:
      return "bg-champagne";
  }
}

function hasRealAddress(address: string): boolean {
  const clean = address.trim().toLowerCase();
  return clean !== "" && clean !== "n/a" && clean !== "na" && clean !== "-";
}

function buildMapsUrl(society: CooperativeSocietyRow): string {
  const parts = [
    society.name,
    hasRealAddress(society.address) ? society.address : "",
    society.tehsil,
    society.district,
    "Punjab, Pakistan",
  ]
    .map((s) => s?.trim())
    .filter(Boolean);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(", "))}`;
}

export function CooperativeSocietiesPage() {
  const { firmConfig: config } = useSiteConfig();

  const [societies, setSocieties] = useState<CooperativeSocietyRow[]>(
    DEFAULT_COOPERATIVE_SOCIETIES
  );
  const [loading, setLoading] = useState(
    DEFAULT_COOPERATIVE_SOCIETIES.length === 0
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [searchScope, setSearchScope] = useState<SearchFieldScope>("all");
  const [selectedDivision, setSelectedDivision] = useState<string>("all");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");
  const [selectedTehsil, setSelectedTehsil] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedLetter, setSelectedLetter] = useState<string>("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("serial");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  usePageMeta({
    fullTitle: "Cooperative Societies Lahore | Rehmat Law Associates",
    description:
      "Search registered Punjab cooperative housing societies by district, tehsil & legal status. Consult our Lahore housing society lawyers for plot disputes.",
    path: "/cooperative-societies",
    firmName: config.firmName,
    siteUrl: config.siteUrl,
  });

  useEffect(() => {
    let cancelled = false;
    if (DEFAULT_COOPERATIVE_SOCIETIES.length === 0) {
      setLoading(true);
    }

    fetchPublicSocieties()
      .then((res) => {
        if (cancelled) return;
        if (res.items.length > 0) {
          setSocieties(res.items);
        } else {
          setSocieties(DEFAULT_COOPERATIVE_SOCIETIES);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSocieties(DEFAULT_COOPERATIVE_SOCIETIES);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Status summary counts
  const statusCounts = useMemo(() => {
    const map: Record<CooperativeSocietyStatus, number> = {
      Functional: 0,
      "Non-Functional/Dormant": 0,
      "Under Liquidation": 0,
      Liquidated: 0,
    };
    for (const s of societies) {
      map[s.society_status] = (map[s.society_status] ?? 0) + 1;
    }
    return map;
  }, [societies]);

  // Cascading geographic dropdown options
  const availableDivisions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of societies) {
      const div = s.division.trim();
      if (div) counts.set(div, (counts.get(div) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [societies]);

  const availableDistricts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of societies) {
      if (
        selectedDivision !== "all" &&
        s.division.trim().toLowerCase() !== selectedDivision.toLowerCase()
      ) {
        continue;
      }
      const dist = s.district.trim();
      if (dist) counts.set(dist, (counts.get(dist) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [societies, selectedDivision]);

  const availableTehsils = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of societies) {
      if (
        selectedDivision !== "all" &&
        s.division.trim().toLowerCase() !== selectedDivision.toLowerCase()
      ) {
        continue;
      }
      if (
        selectedDistrict !== "all" &&
        s.district.trim().toLowerCase() !== selectedDistrict.toLowerCase()
      ) {
        continue;
      }
      const teh = s.tehsil.trim();
      if (teh) counts.set(teh, (counts.get(teh) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [societies, selectedDivision, selectedDistrict]);

  const availableLetters = useMemo(() => {
    const letters = new Set<string>();
    for (const item of societies) {
      const first = item.name.trim().charAt(0).toUpperCase();
      if (/^[A-Z]$/.test(first)) letters.add(first);
    }
    return Array.from(letters).sort((a, b) => a.localeCompare(b));
  }, [societies]);

  const filteredSocieties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = societies.filter((item) => {
      if (
        selectedDivision !== "all" &&
        item.division.trim().toLowerCase() !== selectedDivision.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedDistrict !== "all" &&
        item.district.trim().toLowerCase() !== selectedDistrict.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedTehsil !== "all" &&
        item.tehsil.trim().toLowerCase() !== selectedTehsil.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedStatus !== "all" &&
        item.society_status !== selectedStatus
      ) {
        return false;
      }
      if (selectedLetter !== "ALL") {
        const first = item.name.trim().charAt(0).toUpperCase();
        if (first !== selectedLetter) return false;
      }

      if (!q) return true;

      if (searchScope === "name") {
        return item.name.toLowerCase().includes(q);
      }
      if (searchScope === "address") {
        return (
          item.address.toLowerCase().includes(q) ||
          item.tehsil.toLowerCase().includes(q) ||
          item.district.toLowerCase().includes(q) ||
          item.division.toLowerCase().includes(q)
        );
      }
      if (searchScope === "reg") {
        return item.registration_no.toLowerCase().includes(q);
      }

      return (
        item.name.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.registration_no.toLowerCase().includes(q) ||
        item.division.toLowerCase().includes(q) ||
        item.district.toLowerCase().includes(q) ||
        item.tehsil.toLowerCase().includes(q) ||
        item.society_status.toLowerCase().includes(q) ||
        String(item.serial_number).includes(q) ||
        (item.notes ?? "").toLowerCase().includes(q)
      );
    });

    if (sortMode === "name_asc") {
      return [...matched].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortMode === "name_desc") {
      return [...matched].sort((a, b) => b.name.localeCompare(a.name));
    }
    if (sortMode === "district_asc") {
      return [...matched].sort(
        (a, b) =>
          a.district.localeCompare(b.district) || a.name.localeCompare(b.name)
      );
    }
    return [...matched].sort((a, b) => a.serial_number - b.serial_number);
  }, [
    societies,
    searchQuery,
    searchScope,
    selectedDivision,
    selectedDistrict,
    selectedTehsil,
    selectedStatus,
    selectedLetter,
    sortMode,
  ]);

  useEffect(() => {
    setPage(1);
  }, [
    searchQuery,
    searchScope,
    selectedDivision,
    selectedDistrict,
    selectedTehsil,
    selectedStatus,
    selectedLetter,
    sortMode,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredSocieties.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedSocieties = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSocieties.slice(start, start + PAGE_SIZE);
  }, [filteredSocieties, safePage]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    searchScope !== "all" ||
    selectedDivision !== "all" ||
    selectedDistrict !== "all" ||
    selectedTehsil !== "all" ||
    selectedStatus !== "all" ||
    selectedLetter !== "ALL" ||
    sortMode !== "serial";

  function handleDivisionChange(nextDiv: string) {
    setSelectedDivision(nextDiv);
    setSelectedDistrict("all");
    setSelectedTehsil("all");
  }

  function handleDistrictChange(nextDist: string) {
    setSelectedDistrict(nextDist);
    setSelectedTehsil("all");
  }

  function handleResetFilters() {
    setSearchQuery("");
    setSearchScope("all");
    setSelectedDivision("all");
    setSelectedDistrict("all");
    setSelectedTehsil("all");
    setSelectedStatus("all");
    setSelectedLetter("ALL");
    setSortMode("serial");
    setPage(1);
  }

  async function handleCopyDetails(society: CooperativeSocietyRow) {
    const lines = [
      `${society.name}${society.registration_no ? ` (Reg. No. ${society.registration_no})` : ""}`,
      `Address: ${hasRealAddress(society.address) ? society.address : "N/A"}`,
      `Location: ${[society.tehsil, society.district, society.division].filter(Boolean).join(", ")}`,
      `Status: ${society.society_status}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedId(society.id);
      toast.success("Society details copied to clipboard.");
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === society.id ? null : prev));
      }, 1800);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  }

  return (
    <>
      <JsonLd
        id="ld-breadcrumb"
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
          { name: "Cooperative Societies", path: "/cooperative-societies" },
        ])}
      />

      <PageHeader
        kicker="Punjab Cooperative Housing Registry"
        title="Cooperative Societies"
        description="Searchable directory of registered Cooperative Housing Societies with names, registration numbers, divisions, districts, tehsils, addresses, and operational status."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "About", href: "/about" },
          { label: "Cooperative Societies" },
        ]}
      />

      <section className="bg-ivory py-8 lg:py-12">
        <div className="container">
          {/* Interactive Status Summary Strip */}
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <button
              type="button"
              onClick={() => setSelectedStatus("all")}
              className={cn(
                "rounded-sm border p-3.5 text-left transition-all duration-150",
                selectedStatus === "all"
                  ? "border-midnight bg-midnight text-ivory shadow-editorial"
                  : "border-midnight/12 bg-white text-midnight hover:border-champagne"
              )}
            >
              <p
                className={cn(
                  "text-[10px] font-semibold uppercase tracking-[0.16em]",
                  selectedStatus === "all" ? "text-champagne" : "text-mutedslate"
                )}
              >
                All Societies
              </p>
              <p className="mt-1 font-data text-2xl font-bold">
                {societies.length}
              </p>
            </button>

            {COOPERATIVE_SOCIETY_STATUSES.map((status) => {
              const active = selectedStatus === status;
              const shortLabel =
                status === "Non-Functional/Dormant" ? "Dormant" : status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatus(active ? "all" : status)}
                  className={cn(
                    "rounded-sm border p-3.5 text-left transition-all duration-150",
                    active
                      ? "border-midnight bg-midnight text-ivory shadow-editorial"
                      : "border-midnight/12 bg-white text-midnight hover:border-champagne"
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        getStatusDotClasses(status)
                      )}
                    />
                    <p
                      className={cn(
                        "truncate text-[10px] font-semibold uppercase tracking-[0.14em]",
                        active ? "text-champagne" : "text-mutedslate"
                      )}
                    >
                      {shortLabel}
                    </p>
                  </div>
                  <p className="mt-1 font-data text-2xl font-bold">
                    {statusCounts[status]}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Search & Cascading Filter Panel */}
          <div className="mb-7 rounded-sm border border-midnight/12 bg-white p-4 shadow-editorial sm:p-5">
            {/* Row 1: Search Input + Field Scope + Sort + View Toggle */}
            <div className="grid gap-3 lg:grid-cols-12">
              <div className="relative lg:col-span-6">
                <label htmlFor="society-search" className="sr-only">
                  Search cooperative societies by name, registration number, or address
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate"
                  aria-hidden="true"
                />
                <input
                  id="society-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by society name, address, reg. no., division, district, or tehsil..."
                  className="form-input py-2.5 pl-10 pr-9 text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-mutedslate transition-colors hover:bg-ivory hover:text-midnight"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="relative lg:col-span-2">
                <label htmlFor="society-scope" className="sr-only">
                  Search field filter
                </label>
                <Filter
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-champagne"
                  aria-hidden="true"
                />
                <select
                  id="society-scope"
                  value={searchScope}
                  onChange={(e) =>
                    setSearchScope(e.target.value as SearchFieldScope)
                  }
                  className="form-input h-10 appearance-none truncate py-0 pl-9 pr-8 text-xs font-medium"
                >
                  <option value="all">Search: All Fields</option>
                  <option value="name">Only: Society Name</option>
                  <option value="address">Only: Address / Area</option>
                  <option value="reg">Only: Reg. No.</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mutedslate"
                  aria-hidden="true"
                />
              </div>

              <div className="relative lg:col-span-3">
                <label htmlFor="society-sort" className="sr-only">
                  Sort societies
                </label>
                <SlidersHorizontal
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-champagne"
                  aria-hidden="true"
                />
                <select
                  id="society-sort"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="form-input h-10 appearance-none truncate py-0 pl-9 pr-8 text-xs font-medium"
                >
                  <option value="serial">Sort: Sr. No. (1 to 250)</option>
                  <option value="name_asc">Sort: Name (A to Z)</option>
                  <option value="name_desc">Sort: Name (Z to A)</option>
                  <option value="district_asc">Sort: District (A to Z)</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mutedslate"
                  aria-hidden="true"
                />
              </div>

              <div className="flex items-center justify-end gap-1 lg:col-span-1">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  aria-label="Table view"
                  title="Table view"
                  className={cn(
                    "inline-flex h-10 w-10 items-center justify-center rounded-sm border transition-colors",
                    viewMode === "table"
                      ? "border-midnight bg-midnight text-champagne"
                      : "border-midnight/15 bg-ivory/60 text-mutedslate hover:border-champagne hover:text-midnight"
                  )}
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  aria-label="Card view"
                  title="Card view"
                  className={cn(
                    "inline-flex h-10 w-10 items-center justify-center rounded-sm border transition-colors",
                    viewMode === "cards"
                      ? "border-midnight bg-midnight text-champagne"
                      : "border-midnight/15 bg-ivory/60 text-mutedslate hover:border-champagne hover:text-midnight"
                  )}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Row 2: Cascading Division -> District -> Tehsil -> Status Filters */}
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="society-division"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedslate"
                >
                  Division
                </label>
                <div className="relative">
                  <select
                    id="society-division"
                    value={selectedDivision}
                    onChange={(e) => handleDivisionChange(e.target.value)}
                    className="form-input h-9 appearance-none truncate py-0 pl-3 pr-8 text-xs font-medium"
                  >
                    <option value="all">
                      All Divisions ({availableDivisions.length})
                    </option>
                    {availableDivisions.map(([div, count]) => (
                      <option key={div} value={div}>
                        {div} ({count})
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mutedslate"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="society-district"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedslate"
                >
                  District
                </label>
                <div className="relative">
                  <select
                    id="society-district"
                    value={selectedDistrict}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    className="form-input h-9 appearance-none truncate py-0 pl-3 pr-8 text-xs font-medium"
                  >
                    <option value="all">
                      All Districts ({availableDistricts.length})
                    </option>
                    {availableDistricts.map(([dist, count]) => (
                      <option key={dist} value={dist}>
                        {dist} ({count})
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mutedslate"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="society-tehsil"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedslate"
                >
                  Tehsil
                </label>
                <div className="relative">
                  <select
                    id="society-tehsil"
                    value={selectedTehsil}
                    onChange={(e) => setSelectedTehsil(e.target.value)}
                    className="form-input h-9 appearance-none truncate py-0 pl-3 pr-8 text-xs font-medium"
                  >
                    <option value="all">
                      All Tehsils ({availableTehsils.length})
                    </option>
                    {availableTehsils.map(([teh, count]) => (
                      <option key={teh} value={teh}>
                        {teh} ({count})
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mutedslate"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="society-status"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedslate"
                >
                  Status
                </label>
                <div className="relative">
                  <select
                    id="society-status"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="form-input h-9 appearance-none truncate py-0 pl-3 pr-8 text-xs font-medium"
                  >
                    <option value="all">All Statuses</option>
                    {COOPERATIVE_SOCIETY_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status} ({statusCounts[status]})
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mutedslate"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {/* Row 3: A–Z Quick Alphabet Filter */}
            {availableLetters.length > 1 && (
              <div className="mt-3.5 flex flex-wrap items-center gap-1 border-t border-midnight/10 pt-3.5">
                <span className="mr-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                  A–Z:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedLetter("ALL")}
                  className={cn(
                    "rounded-sm px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition-colors",
                    selectedLetter === "ALL"
                      ? "bg-midnight text-champagne"
                      : "bg-ivory text-midnight/75 hover:bg-champagne/20 hover:text-midnight"
                  )}
                >
                  All
                </button>
                {availableLetters.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => setSelectedLetter(letter)}
                    className={cn(
                      "min-w-[28px] rounded-sm px-2 py-1 font-data text-[11px] font-semibold transition-colors",
                      selectedLetter === letter
                        ? "bg-midnight text-champagne"
                        : "bg-ivory text-midnight/75 hover:bg-champagne/20 hover:text-midnight"
                    )}
                  >
                    {letter}
                  </button>
                ))}
              </div>
            )}

            {/* Status & Active Filter Summary */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-midnight/10 pt-3 text-xs text-mutedslate">
              <p className="font-data">
                Showing{" "}
                <span className="font-semibold text-midnight">
                  {filteredSocieties.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-midnight">
                  {societies.length}
                </span>{" "}
                cooperative{" "}
                {societies.length === 1 ? "society" : "societies"}
                {totalPages > 1 && (
                  <span>
                    {" "}
                    &middot; Page {safePage} of {totalPages}
                  </span>
                )}
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-midnight transition-colors hover:text-champagne"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Results Area */}
          {loading ? (
            <TableSkeleton rows={8} />
          ) : paginatedSocieties.length > 0 ? (
            <>
              {viewMode === "table" ? (
                <div className="overflow-hidden rounded-sm border border-midnight/12 bg-white shadow-editorial">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-champagne/30 bg-midnight text-ivory">
                          <th
                            scope="col"
                            className="w-14 px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne"
                          >
                            Sr.
                          </th>
                          <th
                            scope="col"
                            className="w-[30%] px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne"
                          >
                            Name of Society
                          </th>
                          <th
                            scope="col"
                            className="w-28 px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne"
                          >
                            Reg. No.
                          </th>
                          <th
                            scope="col"
                            className="w-44 px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne"
                          >
                            Division / District / Tehsil
                          </th>
                          <th
                            scope="col"
                            className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne"
                          >
                            Address
                          </th>
                          <th
                            scope="col"
                            className="w-40 px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne"
                          >
                            Status
                          </th>
                          <th
                            scope="col"
                            className="w-24 px-3.5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne"
                          >
                            Tools
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-midnight/10">
                        {paginatedSocieties.map((society, index) => {
                          const displayNumber =
                            society.serial_number > 0
                              ? society.serial_number
                              : (safePage - 1) * PAGE_SIZE + index + 1;
                          const addressAvailable = hasRealAddress(society.address);

                          return (
                            <tr
                              key={society.id}
                              className="transition-colors duration-150 hover:bg-champagne/10 hover:shadow-[inset_3px_0_0_0_#C5A059]"
                            >
                              <td className="px-3.5 py-3.5 align-top font-data text-xs font-semibold text-mutedslate">
                                {displayNumber}
                              </td>
                              <td className="px-4 py-3.5 align-top">
                                <div className="flex items-start gap-2.5">
                                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-champagne/35 bg-midnight/5 text-champagne">
                                    <Building2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  </div>
                                  <p className="font-serif text-[14.5px] font-semibold leading-snug text-midnight">
                                    {highlightMatch(society.name, searchQuery)}
                                  </p>
                                </div>
                              </td>
                              <td className="px-3.5 py-3.5 align-top font-data text-xs font-medium text-midnight">
                                {society.registration_no ? (
                                  <span className="inline-block rounded-sm border border-midnight/12 bg-ivory px-2 py-0.5">
                                    {highlightMatch(
                                      society.registration_no,
                                      searchQuery
                                    )}
                                  </span>
                                ) : (
                                  <span className="text-mutedslate/60">—</span>
                                )}
                              </td>
                              <td className="px-3.5 py-3.5 align-top text-xs">
                                <p className="font-semibold text-midnight">
                                  {highlightMatch(
                                    society.district || "—",
                                    searchQuery
                                  )}
                                </p>
                                {society.tehsil && (
                                  <p className="mt-0.5 text-[11px] text-midnight/75">
                                    Tehsil:{" "}
                                    {highlightMatch(society.tehsil, searchQuery)}
                                  </p>
                                )}
                                {society.division && (
                                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-mutedslate">
                                    {highlightMatch(
                                      society.division,
                                      searchQuery
                                    )}{" "}
                                    Div.
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3.5 align-top text-xs text-midnight/85">
                                {addressAvailable ? (
                                  <div className="flex items-start gap-1.5">
                                    <MapPin
                                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne"
                                      aria-hidden="true"
                                    />
                                    <p className="leading-relaxed">
                                      {highlightMatch(
                                        society.address,
                                        searchQuery
                                      )}
                                    </p>
                                  </div>
                                ) : (
                                  <span className="inline-block rounded-sm border border-midnight/10 bg-ivory px-2 py-0.5 font-data text-[11px] text-mutedslate">
                                    N/A
                                  </span>
                                )}
                              </td>
                              <td className="px-3.5 py-3.5 align-top">
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 text-[10.5px] font-semibold leading-tight",
                                    getStatusBadgeClasses(society.society_status)
                                  )}
                                >
                                  <span
                                    aria-hidden="true"
                                    className={cn(
                                      "h-1.5 w-1.5 shrink-0 rounded-full",
                                      getStatusDotClasses(society.society_status)
                                    )}
                                  />
                                  {highlightMatch(
                                    society.society_status,
                                    searchQuery
                                  )}
                                </span>
                              </td>
                              <td className="px-3.5 py-3.5 align-top">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleCopyDetails(society)
                                    }
                                    title="Copy society details"
                                    aria-label={`Copy details for ${society.name}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-midnight/15 bg-ivory/70 text-midnight transition-colors hover:border-champagne hover:bg-champagne/15"
                                  >
                                    {copiedId === society.id ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                  <a
                                    href={buildMapsUrl(society)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Search location on Google Maps"
                                    aria-label={`Open ${society.name} in Google Maps`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-midnight/15 bg-ivory/70 text-midnight transition-colors hover:border-champagne hover:bg-champagne/15"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {paginatedSocieties.map((society, index) => {
                    const displayNumber =
                      society.serial_number > 0
                        ? society.serial_number
                        : (safePage - 1) * PAGE_SIZE + index + 1;
                    const addressAvailable = hasRealAddress(society.address);

                    return (
                      <article
                        key={society.id}
                        className="surface-card flex flex-col justify-between p-5"
                      >
                        <div>
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center rounded-sm border border-champagne/40 bg-champagne/10 px-2 py-0.5 font-data text-[10px] font-semibold uppercase tracking-[0.14em] text-midnight">
                              Sr. #{displayNumber}
                            </span>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[10px] font-semibold",
                                getStatusBadgeClasses(society.society_status)
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  getStatusDotClasses(society.society_status)
                                )}
                              />
                              {society.society_status}
                            </span>
                          </div>

                          <h2 className="font-serif text-base font-semibold leading-snug text-midnight">
                            {highlightMatch(society.name, searchQuery)}
                          </h2>

                          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-mutedslate">
                            {society.registration_no && (
                              <span className="rounded-sm border border-midnight/10 bg-ivory px-2 py-0.5 font-data text-midnight">
                                Reg:{" "}
                                {highlightMatch(
                                  society.registration_no,
                                  searchQuery
                                )}
                              </span>
                            )}
                            {society.district && (
                              <span className="rounded-sm bg-ivory px-2 py-0.5">
                                {highlightMatch(society.district, searchQuery)}
                              </span>
                            )}
                            {society.tehsil && (
                              <span className="rounded-sm bg-ivory px-2 py-0.5">
                                {highlightMatch(society.tehsil, searchQuery)}
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex items-start gap-2 border-t border-midnight/10 pt-3 text-xs text-midnight/85">
                            <MapPin
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne"
                              aria-hidden="true"
                            />
                            <p className="leading-relaxed">
                              {addressAvailable ? (
                                highlightMatch(society.address, searchQuery)
                              ) : (
                                <span className="italic text-mutedslate">
                                  Address: N/A
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-midnight/10 pt-3">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedslate">
                            {society.division} Div.
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleCopyDetails(society)}
                              className="inline-flex items-center gap-1 rounded-sm border border-midnight/15 bg-ivory px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-midnight transition-colors hover:border-champagne hover:bg-champagne/15"
                            >
                              {copiedId === society.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-700" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copy
                                </>
                              )}
                            </button>
                            <a
                              href={buildMapsUrl(society)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-sm border border-midnight/15 bg-midnight px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-champagne transition-colors hover:bg-navy"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Map
                            </a>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-midnight/10 bg-white px-4 py-3 text-xs shadow-editorial">
                  <p className="font-data text-mutedslate">
                    Page{" "}
                    <span className="font-semibold text-midnight">
                      {safePage}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-midnight">
                      {totalPages}
                    </span>{" "}
                    ({filteredSocieties.length} records)
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => {
                        setPage((p) => Math.max(1, p - 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="rounded-sm border border-midnight/20 px-3 py-1.5 font-semibold uppercase tracking-wider text-midnight transition-colors hover:border-champagne hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(
                        (p) =>
                          p === 1 ||
                          p === totalPages ||
                          Math.abs(p - safePage) <= 1
                      )
                      .map((p, idx, arr) => {
                        const prev = arr[idx - 1];
                        const showEllipsis = prev !== undefined && p - prev > 1;
                        return (
                          <span key={p} className="inline-flex items-center gap-1.5">
                            {showEllipsis && (
                              <span className="px-1 text-mutedslate">...</span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setPage(p);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className={cn(
                                "min-w-[32px] rounded-sm border px-2.5 py-1.5 font-data font-semibold transition-colors",
                                p === safePage
                                  ? "border-midnight bg-midnight text-champagne"
                                  : "border-midnight/15 bg-white text-midnight hover:border-champagne hover:bg-ivory"
                              )}
                            >
                              {p}
                            </button>
                          </span>
                        );
                      })}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => {
                        setPage((p) => Math.min(totalPages, p + 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="rounded-sm border border-midnight/20 px-3 py-1.5 font-semibold uppercase tracking-wider text-midnight transition-colors hover:border-champagne hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              title="No Matching Cooperative Societies"
              description="No cooperative societies matched your current search or filter criteria. Try a different keyword, division, district, or status."
              action={
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn-navy"
                >
                  Reset Filters
                </button>
              }
            />
          )}

          {/* Cooperative Law Representation Strip */}
          <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-sm border border-midnight/15 bg-midnight px-6 py-7 text-ivory sm:flex-row sm:items-center sm:px-8">
            <div>
              <p className="editorial-kicker mb-1.5">
                Cooperative &amp; Property Litigation
              </p>
              <h2 className="font-serif text-xl font-medium text-ivory sm:text-2xl">
                Need Legal Representation for a Cooperative Society Matter?
              </h2>
              <p className="mt-1 text-sm text-ivory/70">
                Our advocates represent clients before the Registrar, Deputy
                Registrar, Assistant Registrar of Cooperative Societies,
                Secretary Cooperatives, and the Lahore High Court.
              </p>
            </div>
            <Link
              to="/contact"
              className="btn-gold shrink-0 whitespace-nowrap px-5 py-3"
            >
              Free Consultation
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
