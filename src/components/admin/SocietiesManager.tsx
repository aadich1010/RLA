import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  Database,
  ExternalLink,
  EyeOff,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { CooperativeSocietyRow, CooperativeSocietyStatus } from "@/types";
import {
  COOPERATIVE_SOCIETY_STATUSES,
  DEFAULT_COOPERATIVE_SOCIETIES,
} from "@/config/cooperative-societies";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import {
  bulkImportCooperativeSocietiesApi,
  deleteCooperativeSocietyApi,
  saveCooperativeSocietyApi,
  type SaveCooperativeSocietyInput,
} from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { cn } from "@/lib/utils/cn";

interface SocietiesManagerProps {
  items: CooperativeSocietyRow[];
  divisions: string[];
  districts: string[];
  onReload: () => Promise<void>;
}

const ADMIN_PAGE_SIZE = 25;

function normalizeStatusInput(raw: string): CooperativeSocietyStatus {
  const clean = raw.trim().toLowerCase();
  if (clean === "liquidated") return "Liquidated";
  if (clean.includes("under liquidation") || clean.includes("liquidation")) {
    return "Under Liquidation";
  }
  if (clean.includes("non-functional") || clean.includes("dormant")) {
    return "Non-Functional/Dormant";
  }
  return "Functional";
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

/**
 * Supports pasting:
 * 1) Full 8-col Excel sheet: SR. No <TAB> Name <TAB> Reg No <TAB> Division <TAB> District <TAB> Tehsil <TAB> Address <TAB> Status
 * 2) Pipe-separated or 2-col quick format: Name | Address | District | Status
 */
function parseBulkSocietiesText(raw: string): SaveCooperativeSocietyInput[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed: SaveCooperativeSocietyInput[] = [];

  for (const line of lines) {
    if (
      /^(sr\.?\s*no\.?|s\.?\s*no\.?|#|name\s+of\s+society|society\s*name)[\t|,]/i.test(
        line
      )
    ) {
      continue;
    }

    let cols: string[] = [];
    if (line.includes("\t")) {
      cols = line.split("\t").map((p) => p.trim());
    } else if (line.includes("|")) {
      cols = line.split("|").map((p) => p.trim());
    } else if (line.includes(" — ")) {
      cols = line.split(" — ").map((p) => p.trim());
    } else {
      cols = [line];
    }

    // 7 or 8 column ERP spreadsheet layout: [SR?, Name, RegNo, Division, District, Tehsil, Address, Status]
    if (cols.length >= 6) {
      const hasSerialFirst = /^\d+\.?$/.test(cols[0] ?? "");
      const offset = hasSerialFirst ? 1 : 0;
      const serialNumber = hasSerialFirst
        ? Number((cols[0] ?? "").replace(".", ""))
        : undefined;
      const name = (cols[offset] ?? "").trim();
      const registrationNo = (cols[offset + 1] ?? "").trim();
      const division = (cols[offset + 2] ?? "").trim();
      const district = (cols[offset + 3] ?? "").trim();
      const tehsil = (cols[offset + 4] ?? "").trim();
      const address = (cols[offset + 5] ?? "").trim();
      const societyStatus = normalizeStatusInput(cols[offset + 6] ?? "Functional");

      if (name.length >= 2) {
        parsed.push({
          serialNumber,
          name,
          registrationNo,
          division,
          district,
          tehsil,
          address,
          societyStatus,
          isPublished: true,
        });
      }
      continue;
    }

    // Compact 1..5 column format: [SR?, Name, Address, District, Status]
    let serialNumber: number | undefined;
    if (cols.length >= 2 && /^\d+\.?$/.test(cols[0] ?? "")) {
      serialNumber = Number((cols[0] ?? "").replace(".", ""));
      cols = cols.slice(1);
    }

    const name = (cols[0] ?? "").trim();
    const address = (cols[1] ?? "").trim();
    const district = (cols[2] ?? "").trim() || "Lahore";
    const societyStatus = normalizeStatusInput(cols[3] ?? "Functional");

    if (name.length >= 2) {
      parsed.push({
        serialNumber,
        name,
        address,
        division: district,
        district,
        tehsil: "",
        registrationNo: "",
        societyStatus,
        isPublished: true,
      });
    }
  }

  return parsed;
}

export function SocietiesManager({
  items,
  divisions,
  districts,
  onReload,
}: SocietiesManagerProps) {
  const { bumpDataRevision } = useAdminAuth();

  const [search, setSearch] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [socStatusFilter, setSocStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Single create/edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CooperativeSocietyRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [serialNumber, setSerialNumber] = useState("");
  const [name, setName] = useState("");
  const [registrationNo, setRegistrationNo] = useState("");
  const [division, setDivision] = useState("Lahore");
  const [district, setDistrict] = useState("Lahore");
  const [tehsil, setTehsil] = useState("");
  const [address, setAddress] = useState("");
  const [societyStatus, setSocietyStatus] =
    useState<CooperativeSocietyStatus>("Functional");
  const [notes, setNotes] = useState("");
  const [isPublished, setIsPublished] = useState(true);

  // Bulk import & seed state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [importing, setImporting] = useState(false);
  const [seedingDefaults, setSeedingDefaults] = useState(false);

  // Delete & publish toggle state
  const [deleteTarget, setDeleteTarget] =
    useState<CooperativeSocietyRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const bulkPreview = useMemo(() => parseBulkSocietiesText(bulkText), [bulkText]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (
        divisionFilter !== "all" &&
        item.division.trim().toLowerCase() !== divisionFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        districtFilter !== "all" &&
        item.district.trim().toLowerCase() !== districtFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        socStatusFilter !== "all" &&
        item.society_status !== socStatusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.registration_no.toLowerCase().includes(q) ||
        item.division.toLowerCase().includes(q) ||
        item.district.toLowerCase().includes(q) ||
        item.tehsil.toLowerCase().includes(q) ||
        item.society_status.toLowerCase().includes(q) ||
        String(item.serial_number).includes(q)
      );
    });
  }, [items, search, divisionFilter, districtFilter, socStatusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ADMIN_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * ADMIN_PAGE_SIZE;
    return filteredItems.slice(start, start + ADMIN_PAGE_SIZE);
  }, [filteredItems, safePage]);

  function openCreate() {
    setEditing(null);
    setSerialNumber("");
    setName("");
    setRegistrationNo("");
    setDivision("Lahore");
    setDistrict("Lahore");
    setTehsil("");
    setAddress("");
    setSocietyStatus("Functional");
    setNotes("");
    setIsPublished(true);
    setModalOpen(true);
  }

  function openEdit(row: CooperativeSocietyRow) {
    setEditing(row);
    setSerialNumber(row.serial_number > 0 ? String(row.serial_number) : "");
    setName(row.name);
    setRegistrationNo(row.registration_no || "");
    setDivision(row.division || "");
    setDistrict(row.district || "");
    setTehsil(row.tehsil || "");
    setAddress(row.address || "");
    setSocietyStatus(row.society_status);
    setNotes(row.notes ?? "");
    setIsPublished(row.is_published);
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Please enter the society name.");
      return;
    }

    setSaving(true);
    try {
      const res = await saveCooperativeSocietyApi({
        id: editing?.id,
        serialNumber: serialNumber.trim() ? Number(serialNumber) || 0 : 0,
        name: name.trim(),
        registrationNo: registrationNo.trim(),
        division: division.trim(),
        district: district.trim(),
        tehsil: tehsil.trim(),
        address: address.trim(),
        societyStatus,
        notes: notes.trim(),
        isPublished,
      });

      if (!res.success) {
        toast.error(res.error || "Unable to save cooperative society.");
        return;
      }

      toast.success(
        editing
          ? "Cooperative society updated."
          : "Cooperative society added to directory."
      );
      setModalOpen(false);
      bumpDataRevision();
      await onReload();
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(row: CooperativeSocietyRow) {
    setTogglingId(row.id);
    try {
      const res = await saveCooperativeSocietyApi({
        id: row.id,
        serialNumber: row.serial_number,
        name: row.name,
        registrationNo: row.registration_no,
        division: row.division,
        district: row.district,
        tehsil: row.tehsil,
        address: row.address,
        societyStatus: row.society_status,
        notes: row.notes ?? "",
        isPublished: !row.is_published,
      });

      if (!res.success) {
        toast.error(res.error || "Failed to update visibility.");
        return;
      }

      toast.success(
        row.is_published
          ? "Society hidden from public directory."
          : "Society published on public directory."
      );
      bumpDataRevision();
      await onReload();
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteCooperativeSocietyApi(deleteTarget.id);
      if (!res.success) {
        toast.error(res.error || "Failed to delete cooperative society.");
        return;
      }
      toast.success(`Removed "${deleteTarget.name}" from directory.`);
      setDeleteTarget(null);
      bumpDataRevision();
      await onReload();
    } finally {
      setDeleting(false);
    }
  }

  async function handleBulkImport() {
    if (bulkPreview.length === 0) {
      toast.error("No valid society rows found. Paste at least one society name.");
      return;
    }

    setImporting(true);
    try {
      const res = await bulkImportCooperativeSocietiesApi(bulkPreview);
      if (!res.success) {
        toast.error(res.error || "Bulk import failed.");
        return;
      }
      const count = res.data?.inserted ?? bulkPreview.length;
      toast.success(
        `Imported ${count} cooperative ${count === 1 ? "society" : "societies"}.`
      );
      setBulkText("");
      setBulkOpen(false);
      bumpDataRevision();
      await onReload();
    } finally {
      setImporting(false);
    }
  }

  async function handleSeedDefault250() {
    if (DEFAULT_COOPERATIVE_SOCIETIES.length === 0) return;
    setSeedingDefaults(true);
    try {
      const payload: SaveCooperativeSocietyInput[] =
        DEFAULT_COOPERATIVE_SOCIETIES.map((s) => ({
          id: s.id,
          serialNumber: s.serial_number,
          name: s.name,
          registrationNo: s.registration_no,
          division: s.division,
          district: s.district,
          tehsil: s.tehsil,
          address: s.address,
          societyStatus: s.society_status,
          isPublished: true,
        }));
      const res = await bulkImportCooperativeSocietiesApi(payload);
      if (!res.success) {
        toast.error(res.error || "Failed to sync bundled societies to database.");
        return;
      }
      toast.success(
        `Synced ${res.data?.inserted ?? payload.length} cooperative societies into MySQL.`
      );
      bumpDataRevision();
      await onReload();
    } finally {
      setSeedingDefaults(false);
    }
  }

  const columns: DataTableColumn<CooperativeSocietyRow>[] = [
    {
      key: "serial",
      header: "Sr.",
      className: "w-14 font-data text-xs font-semibold text-mutedslate",
      render: (row) => (row.serial_number > 0 ? row.serial_number : "—"),
    },
    {
      key: "name",
      header: "Society Name & Reg. No.",
      render: (row) => (
        <div className="max-w-xs">
          <p className="font-serif text-sm font-semibold leading-snug text-midnight">
            {row.name}
          </p>
          {row.registration_no && (
            <p className="mt-0.5 font-data text-[11px] text-mutedslate">
              Reg. No. {row.registration_no}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "location",
      header: "Division / District / Tehsil",
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-midnight">{row.district || "—"}</p>
          {row.tehsil && (
            <p className="text-[11px] text-midnight/75">{row.tehsil}</p>
          )}
          {row.division && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-mutedslate">
              {row.division} Div.
            </p>
          )}
        </div>
      ),
    },
    {
      key: "address",
      header: "Address",
      render: (row) => (
        <p className="max-w-xs text-xs leading-relaxed text-midnight/85">
          {row.address || <span className="italic text-mutedslate">N/A</span>}
        </p>
      ),
    },
    {
      key: "society_status",
      header: "Status",
      render: (row) => (
        <div className="flex flex-col items-start gap-1.5">
          <span
            className={cn(
              "inline-flex items-center rounded-sm border px-2 py-0.5 text-[10px] font-semibold",
              getStatusBadgeClasses(row.society_status)
            )}
          >
            {row.society_status}
          </span>
          <button
            type="button"
            disabled={togglingId === row.id}
            onClick={() => void handleTogglePublish(row)}
            title="Click to toggle public visibility"
            className="inline-flex items-center gap-1 text-[10px] font-medium text-mutedslate hover:text-midnight disabled:opacity-50"
          >
            {row.is_published ? (
              <>
                <CheckCircle2 className="h-3 w-3 text-emerald-700" />
                Public
              </>
            ) : (
              <>
                <EyeOff className="h-3 w-3 text-amber-700" />
                Hidden
              </>
            )}
          </button>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "w-24 text-right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(row)}
            title="Edit society"
            aria-label={`Edit ${row.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-midnight/15 bg-ivory text-midnight transition-colors hover:border-champagne hover:bg-champagne/15"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete society"
            aria-label={`Delete ${row.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-red-200 bg-red-50 text-red-800 transition-colors hover:border-red-400 hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="surface-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <p className="editorial-kicker mb-1">Public Directory CMS</p>
          <h2 className="font-serif text-xl font-semibold text-midnight">
            Cooperative Societies Registry ({items.length})
          </h2>
          <p className="mt-1 text-xs text-mutedslate">
            Manage society names, registration numbers, divisions, districts,
            tehsils, addresses, and status displayed on{" "}
            <Link
              to="/cooperative-societies"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-midnight underline decoration-champagne underline-offset-2 hover:text-champagne"
            >
              Cooperative Societies
              <ExternalLink className="h-3 w-3" />
            </Link>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {items.length === 0 && DEFAULT_COOPERATIVE_SOCIETIES.length > 0 && (
            <button
              type="button"
              disabled={seedingDefaults}
              onClick={() => void handleSeedDefault250()}
              className="btn-navy px-4 py-2.5 text-xs disabled:opacity-50"
            >
              <Database className="h-3.5 w-3.5 text-champagne" />
              {seedingDefaults
                ? "Loading 250 Societies..."
                : `Load ${DEFAULT_COOPERATIVE_SOCIETIES.length} Compiled Societies`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="btn-outline-navy px-4 py-2.5 text-xs"
          >
            <Upload className="h-3.5 w-3.5 text-champagne" />
            Bulk Import
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="btn-gold px-4 py-2.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Society
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="surface-card grid gap-3 p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, reg. no., address, tehsil, or district..."
            className="form-input py-2.5 pl-10 pr-8 text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-mutedslate hover:text-midnight"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="md:col-span-2">
          <select
            value={divisionFilter}
            onChange={(e) => {
              setDivisionFilter(e.target.value);
              setPage(1);
            }}
            className="form-input py-2.5 text-xs font-medium"
          >
            <option value="all">All Divisions</option>
            {divisions.map((div) => (
              <option key={div} value={div}>
                {div}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setPage(1);
            }}
            className="form-input py-2.5 text-xs font-medium"
          >
            <option value="all">All Districts</option>
            {districts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={socStatusFilter}
            onChange={(e) => {
              setSocStatusFilter(e.target.value);
              setPage(1);
            }}
            className="form-input py-2.5 text-xs font-medium"
          >
            <option value="all">All Statuses ({filteredItems.length})</option>
            {COOPERATIVE_SOCIETY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Societies Table */}
      <DataTable
        columns={columns}
        data={pageItems}
        rowKey={(row) => row.id}
        emptyState={
          <EmptyState
            title={
              search ||
              divisionFilter !== "all" ||
              districtFilter !== "all" ||
              socStatusFilter !== "all"
                ? "No Matching Societies"
                : "Database Table Is Empty"
            }
            description={
              search ||
              divisionFilter !== "all" ||
              districtFilter !== "all" ||
              socStatusFilter !== "all"
                ? "Adjust your search query or filters to view matching societies."
                : "Click below to load all 250 compiled Punjab Cooperative Societies into MySQL, or add entries manually."
            }
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                {items.length === 0 && DEFAULT_COOPERATIVE_SOCIETIES.length > 0 && (
                  <button
                    type="button"
                    disabled={seedingDefaults}
                    onClick={() => void handleSeedDefault250()}
                    className="btn-navy px-4 py-2.5 text-xs"
                  >
                    <Database className="h-3.5 w-3.5 text-champagne" />
                    {seedingDefaults
                      ? "Loading..."
                      : `Load ${DEFAULT_COOPERATIVE_SOCIETIES.length} Compiled Societies`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={openCreate}
                  className="btn-gold px-4 py-2.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Society
                </button>
              </div>
            }
          />
        }
      />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-midnight/10 bg-white px-4 py-3 text-xs shadow-editorial">
          <p className="font-data text-mutedslate">
            Page <span className="font-semibold text-midnight">{safePage}</span>{" "}
            of <span className="font-semibold text-midnight">{totalPages}</span>{" "}
            ({filteredItems.length} matching records)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-sm border border-midnight/20 px-3 py-1.5 font-semibold uppercase tracking-wider text-midnight hover:bg-ivory disabled:opacity-45"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-sm border border-midnight/20 px-3 py-1.5 font-semibold uppercase tracking-wider text-midnight hover:bg-ivory disabled:opacity-45"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={
            editing ? "Edit Cooperative Society" : "Add Cooperative Society"
          }
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white p-6 shadow-editorial-lg">
            <div className="mb-5 flex items-center justify-between border-b border-midnight/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-midnight text-champagne">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-midnight">
                    {editing
                      ? "Edit Cooperative Society"
                      : "Add Cooperative Society"}
                  </h3>
                  <p className="text-xs text-mutedslate">
                    All fields sync live with the public Cooperative Societies
                    directory.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-sm p-1 text-mutedslate hover:bg-ivory hover:text-midnight"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="sm:col-span-3">
                  <label htmlFor="soc-name" className="form-label">
                    Name of Society *
                  </label>
                  <input
                    id="soc-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., The Cooperative Model Town Society(1962) Ltd"
                    className="form-input"
                  />
                </div>
                <div>
                  <label htmlFor="soc-sr" className="form-label">
                    Sr. No.
                  </label>
                  <input
                    id="soc-sr"
                    type="number"
                    min={0}
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="Auto"
                    className="form-input font-data"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="soc-reg" className="form-label">
                    Registration No.
                  </label>
                  <input
                    id="soc-reg"
                    type="text"
                    value={registrationNo}
                    onChange={(e) => setRegistrationNo(e.target.value)}
                    placeholder="e.g., 1349"
                    className="form-input font-data"
                  />
                </div>
                <div>
                  <label htmlFor="soc-status" className="form-label">
                    Operational Status
                  </label>
                  <select
                    id="soc-status"
                    value={societyStatus}
                    onChange={(e) =>
                      setSocietyStatus(
                        e.target.value as CooperativeSocietyStatus
                      )
                    }
                    className="form-input"
                  >
                    {COOPERATIVE_SOCIETY_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="soc-division" className="form-label">
                    Division
                  </label>
                  <input
                    id="soc-division"
                    type="text"
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    placeholder="e.g., Lahore"
                    className="form-input"
                  />
                </div>
                <div>
                  <label htmlFor="soc-district" className="form-label">
                    District
                  </label>
                  <input
                    id="soc-district"
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g., Lahore"
                    className="form-input"
                  />
                </div>
                <div>
                  <label htmlFor="soc-tehsil" className="form-label">
                    Tehsil
                  </label>
                  <input
                    id="soc-tehsil"
                    type="text"
                    value={tehsil}
                    onChange={(e) => setTehsil(e.target.value)}
                    placeholder="e.g., Model town"
                    className="form-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="soc-address" className="form-label">
                  Complete Address
                </label>
                <textarea
                  id="soc-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Office or society address (or N/A)..."
                  className="form-input resize-none"
                />
              </div>

              <div>
                <label htmlFor="soc-notes" className="form-label">
                  Additional Notes (Optional)
                </label>
                <textarea
                  id="soc-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional remarks..."
                  className="form-input resize-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-sm border border-midnight/10 bg-ivory/70 px-3.5 py-2.5 text-xs font-medium text-midnight">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-midnight"
                />
                Publish immediately on the public Cooperative Societies
                directory
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="rounded-sm border border-midnight/20 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-midnight hover:bg-ivory disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-navy px-5 py-2 text-xs disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Save Changes"
                      : "Add Society"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {bulkOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Bulk Import Cooperative Societies"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white p-6 shadow-editorial-lg">
            <div className="mb-4 flex items-center justify-between border-b border-midnight/10 pb-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-midnight">
                  Bulk Import Cooperative Societies
                </h3>
                <p className="mt-0.5 text-xs text-mutedslate">
                  Copy &amp; paste rows directly from your Excel spreadsheet (
                  <code className="rounded bg-ivory px-1 py-0.5 font-data text-[10.5px] text-midnight">
                    Sr. No | Name | Reg No | Division | District | Tehsil |
                    Address | Status
                  </code>
                  ).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="rounded-sm p-1 text-mutedslate hover:bg-ivory hover:text-midnight"
                aria-label="Close bulk import"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <textarea
              rows={8}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={`1\tThe Cooperative Model Town Society(1962) Ltd\t660\tLahore\tLahore\tModel town\tF-Block, Club Chowk, Model Town, Lahore\tFunctional`}
              className="form-input font-data text-xs leading-relaxed"
            />

            <div className="mt-3 rounded-sm border border-midnight/10 bg-ivory/60 p-3">
              <p className="text-xs font-semibold text-midnight">
                Preview: {bulkPreview.length} valid{" "}
                {bulkPreview.length === 1 ? "entry" : "entries"} detected
              </p>
              {bulkPreview.length > 0 && (
                <ul className="mt-2 max-h-36 space-y-1.5 overflow-y-auto text-xs text-midnight/85">
                  {bulkPreview.slice(0, 8).map((row, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
                      <span>
                        <strong className="text-midnight">{row.name}</strong>
                        {row.registrationNo ? ` (Reg: ${row.registrationNo})` : ""}
                        {row.district ? ` · ${row.district}` : ""}
                        {row.societyStatus ? ` [${row.societyStatus}]` : ""}
                      </span>
                    </li>
                  ))}
                  {bulkPreview.length > 8 && (
                    <li className="italic text-mutedslate">
                      ...and {bulkPreview.length - 8} more entries
                    </li>
                  )}
                </ul>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-3 border-t border-midnight/10 pt-4">
              <button
                type="button"
                disabled={importing}
                onClick={() => setBulkOpen(false)}
                className="rounded-sm border border-midnight/20 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-midnight hover:bg-ivory disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importing || bulkPreview.length === 0}
                onClick={() => void handleBulkImport()}
                className="btn-gold px-5 py-2 text-xs disabled:opacity-50"
              >
                {importing
                  ? "Importing..."
                  : `Import ${bulkPreview.length} ${bulkPreview.length === 1 ? "Society" : "Societies"}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={deleteTarget !== null}
        title="Delete Cooperative Society?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently remove "${deleteTarget.name}" from the Cooperative Societies directory?`
            : ""
        }
        confirmLabel="Delete Society"
        isLoading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
