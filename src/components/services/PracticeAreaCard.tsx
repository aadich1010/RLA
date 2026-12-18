import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  FileCheck2,
  FilePenLine,
  Home,
  Landmark,
  MapPinned,
  Receipt,
  Scale,
  Shield,
  UserCog,
  Users,
} from "lucide-react";
import type { PracticeArea } from "@/types";

const ICON_MAP = {
  Building2,
  Landmark,
  Scale,
  Shield,
  Users,
  Receipt,
  FileCheck2,
  Briefcase,
  Home,
  MapPinned,
  UserCog,
  FilePenLine,
} as const;

interface PracticeAreaCardProps {
  area: PracticeArea;
  index: number;
}

export function PracticeAreaCard({ area, index }: PracticeAreaCardProps) {
  const Icon = ICON_MAP[area.iconName];
  const numberLabel = String(index + 1).padStart(2, "0");

  return (
    <Link
      to={`/services#${area.slug}`}
      className="group surface-card relative flex flex-col justify-between p-7 hover:-translate-y-0.5 hover:border-champagne/60 hover:shadow-editorial-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
    >
      <div>
        <div className="mb-6 flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-champagne/60 bg-midnight text-champagne shadow-[0_2px_8px_-2px_rgba(10,17,40,0.3)] transition-colors duration-300 group-hover:border-imperial group-hover:bg-navy group-hover:text-imperial">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-data text-xs font-semibold tracking-widest text-mutedslate/60 transition-colors group-hover:text-champagne">
            {numberLabel}
          </span>
        </div>

        <h3 className="font-serif text-xl font-medium leading-snug text-midnight transition-colors group-hover:text-navy">
          {area.title}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-mutedslate">
          {area.summary}
        </p>
      </div>

      <div className="mt-7 flex items-center justify-between border-t border-midnight/10 pt-4 text-xs font-semibold uppercase tracking-[0.14em] text-midnight transition-colors group-hover:text-champagne">
        <span>Explore Practice</span>
        <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>
    </Link>
  );
}
