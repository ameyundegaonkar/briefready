import { FileCode2, FileText, Mail, MessageSquare } from "lucide-react";
import {
  DISCOVERY_SOURCE_TYPE_LABELS,
  type DiscoverySourceType,
} from "../types/brief";

export function getSourceBadgeStyle(sourceType: DiscoverySourceType): string {
  switch (sourceType) {
    case "email":
      return "border-sky-200 bg-sky-50 text-sky-700";
    case "transcript":
      return "border-indigo-200 bg-indigo-50 text-indigo-700";
    case "spec":
      return "border-orange-200 bg-orange-50 text-orange-700";
    case "note":
      return "border-slate-200 bg-slate-100 text-slate-700";
  }
}

export function SourceTypeIcon({
  sourceType,
  className = "h-3 w-3",
}: {
  sourceType: DiscoverySourceType;
  className?: string;
}) {
  switch (sourceType) {
    case "email":
      return <Mail className={className} />;
    case "transcript":
      return <MessageSquare className={className} />;
    case "spec":
      return <FileCode2 className={className} />;
    case "note":
      return <FileText className={className} />;
  }
}

interface SourceBadgeProps {
  sourceType?: DiscoverySourceType;
  sourceName?: string;
  showFileName?: boolean;
  compact?: boolean;
}

export function SourceBadge({
  sourceType = "note",
  sourceName,
  showFileName = false,
  compact = false,
}: SourceBadgeProps) {
  const typeLabel = DISCOVERY_SOURCE_TYPE_LABELS[sourceType];
  return (
    <span
      title={sourceName ? `${typeLabel}: ${sourceName}` : typeLabel}
      className={`inline-flex max-w-full items-center gap-1 rounded border font-medium ${getSourceBadgeStyle(
        sourceType
      )} ${compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"}`}
    >
      <SourceTypeIcon sourceType={sourceType} className="h-2.5 w-2.5 shrink-0" />
      <span>{typeLabel}</span>
      {showFileName && sourceName && (
        <span className="max-w-[140px] truncate opacity-80">
          · {sourceName}
        </span>
      )}
    </span>
  );
}
