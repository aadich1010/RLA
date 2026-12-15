import { splitCaseTitleParties } from "@/lib/utils/rla-case";
import { cn } from "@/lib/utils/cn";

interface CaseTitleTextProps {
  caseTitle?: string | null;
  petitionerName?: string | null;
  respondentName?: string | null;
  petitionerBold?: boolean | null;
  respondentBold?: boolean | null;
  fallback?: string;
  className?: string;
  vsClassName?: string;
}

export function CaseTitleText({
  caseTitle,
  petitionerName,
  respondentName,
  petitionerBold,
  respondentBold,
  fallback = "—",
  className,
  vsClassName,
}: CaseTitleTextProps) {
  const { petitioner, respondent } = splitCaseTitleParties(
    caseTitle,
    petitionerName,
    respondentName
  );
  const petBold = Boolean(petitionerBold);
  const resBold = Boolean(respondentBold);

  if (petitioner && respondent) {
    return (
      <span className={cn("font-normal", className)}>
        <span className={petBold ? "font-bold" : "font-normal"}>
          {petitioner}
        </span>
        <span className={cn("font-normal opacity-80", vsClassName)}> V/s </span>
        <span className={resBold ? "font-bold" : "font-normal"}>
          {respondent}
        </span>
      </span>
    );
  }

  if (petitioner) {
    return (
      <span className={cn(petBold ? "font-bold" : "font-normal", className)}>
        {petitioner}
      </span>
    );
  }

  if (respondent) {
    return (
      <span className={cn(resBold ? "font-bold" : "font-normal", className)}>
        {respondent}
      </span>
    );
  }

  return <span className={cn("font-normal", className)}>{fallback}</span>;
}
