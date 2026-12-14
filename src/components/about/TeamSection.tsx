import Image from "next/image";
import { Scale } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TEAM_MEMBERS, type TeamMember } from "@/config/team";

function LeadershipCard({ member }: { member: TeamMember }) {
  return (
    <article className="group surface-card overflow-hidden border-t-2 border-t-champagne transition-all duration-300 hover:border-champagne/70 hover:shadow-editorial-lg">
      <div className="grid h-full sm:grid-cols-12">
        {/* Studio Portrait Frame */}
        <div className="relative aspect-[4/5] w-full overflow-hidden border-b border-midnight/10 bg-[#F5F4F0] sm:col-span-5 sm:aspect-auto sm:min-h-[300px] sm:border-b-0 sm:border-r">
          {member.photo ? (
            <Image
              src={member.photo}
              alt={`${member.name} — ${member.designation}`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 42vw, 24vw"
              style={{ objectPosition: member.photoPosition || "50% 15%" }}
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-midnight text-champagne">
              <span className="font-serif text-3xl font-semibold tracking-wider">
                {member.initials}
              </span>
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-midnight/20 to-transparent"
          />
        </div>

        {/* Executive Profile Body */}
        <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-7">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
              {member.designation}
            </p>
            <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-midnight sm:text-[1.35rem]">
              {member.name}
            </h3>
            <span
              aria-hidden="true"
              className="mt-3.5 block h-px w-10 bg-champagne/65"
            />
            <p className="mt-3.5 text-sm leading-relaxed text-mutedslate">
              {member.bio}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5 border-t border-midnight/10 pt-4">
            {member.focusAreas.map((area) => (
              <span
                key={area}
                className="rounded-sm border border-midnight/10 bg-ivory px-2.5 py-1 text-[10.5px] font-medium text-midnight/85"
              >
                {area}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

function PortraitCounselCard({ member }: { member: TeamMember }) {
  return (
    <article className="group surface-card flex h-full flex-col overflow-hidden border-t-2 border-t-champagne/60 transition-all duration-300 hover:-translate-y-0.5 hover:border-champagne/60 hover:border-t-champagne hover:shadow-editorial-lg">
      <div className="flex items-center justify-center border-b border-midnight/10 bg-ivory/70 px-5 py-5">
        <div className="relative aspect-[4/5] w-full max-w-[230px] overflow-hidden rounded-sm border border-midnight/10 bg-white shadow-[0_6px_18px_-10px_rgba(10,17,40,0.22)]">
          {member.photo && (
            <Image
              src={member.photo}
              alt={`${member.name} — ${member.designation}`}
              fill
              sizes="(max-width: 640px) 70vw, 240px"
              style={{ objectPosition: member.photoPosition || "50% 15%" }}
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-midnight/20 to-transparent"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {member.designation}
          </p>
          <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug text-midnight">
            {member.name}
          </h3>
          <p className="mt-2.5 text-xs leading-relaxed text-mutedslate sm:text-[13px]">
            {member.bio}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-midnight/10 pt-3.5">
          {member.focusAreas.map((area) => (
            <span
              key={area}
              className="rounded-sm border border-midnight/10 bg-ivory px-2 py-0.5 text-[10px] font-medium text-midnight/80"
            >
              {area}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

function CrestCounselCard({ member }: { member: TeamMember }) {
  return (
    <article className="group surface-card flex h-full items-start gap-5 border-t-2 border-t-champagne/60 bg-ivory/45 p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-champagne/60 hover:border-t-champagne hover:bg-white hover:shadow-editorial-lg">
      {/* Executive Monogram Emblem */}
      <div className="relative flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-sm border border-champagne/60 bg-midnight text-champagne shadow-[0_4px_14px_-4px_rgba(10,17,40,0.45)]">
        <span className="font-serif text-lg font-semibold tracking-wider">
          {member.initials}
        </span>
        <Scale
          className="mt-0.5 h-3 w-3 text-champagne/75"
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-champagne">
          {member.designation}
        </p>
        <h3 className="mt-1 font-serif text-lg font-semibold leading-snug text-midnight">
          {member.name}
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-mutedslate sm:text-[13px]">
          {member.bio}
        </p>
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {member.focusAreas.map((area) => (
            <span
              key={area}
              className="rounded-sm border border-midnight/10 bg-white px-2.5 py-0.5 text-[10px] font-medium text-midnight/80"
            >
              {area}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

export function TeamSection() {
  const leadership = TEAM_MEMBERS.filter((m) => m.tier === "leadership");
  const portraitCounsel = TEAM_MEMBERS.filter(
    (m) => m.tier === "counsel" && Boolean(m.photo)
  );
  const crestCounsel = TEAM_MEMBERS.filter(
    (m) => m.tier === "counsel" && !m.photo
  );

  return (
    <section
      id="legal-team"
      aria-label="Our Legal Team"
      className="scroll-mt-20 border-y border-midnight/10 bg-white py-20 lg:py-24"
    >
      <div className="container">
        <div className="mb-12 flex flex-col justify-between gap-4 border-b border-midnight/10 pb-6 lg:flex-row lg:items-end">
          <SectionHeading
            kicker="Our Legal Team"
            title="Partners & Advocates"
            description="Dedicated advocates representing clients of Rehmat Law Associates across the Lahore High Court, district courts, and corporate and regulatory forums."
          />
          <p className="shrink-0 text-xs font-medium uppercase tracking-[0.16em] text-mutedslate">
            Lahore Chambers Counsel
          </p>
        </div>

        {/* Tier 1: Principal Partners */}
        <div className="grid gap-7 lg:grid-cols-2">
          {leadership.map((member) => (
            <LeadershipCard key={member.id} member={member} />
          ))}
        </div>

        {/* Tier 2: Advocates & Associates */}
        {(portraitCounsel.length > 0 || crestCounsel.length > 0) && (
          <div className="mt-12">
            <div className="mb-6 flex items-center gap-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-midnight/80">
                Advocates &amp; Associate Counsel
              </h3>
              <span
                aria-hidden="true"
                className="h-px flex-1 bg-midnight/10"
              />
            </div>

            {portraitCounsel.length > 0 && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {portraitCounsel.map((member) => (
                  <PortraitCounselCard key={member.id} member={member} />
                ))}
              </div>
            )}

            {crestCounsel.length > 0 && (
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                {crestCounsel.map((member) => (
                  <CrestCounselCard key={member.id} member={member} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
