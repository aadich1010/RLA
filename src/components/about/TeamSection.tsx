import { Briefcase, GraduationCap, Mail, Phone, Scale } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TEAM_MEMBERS, type TeamMember } from "@/config/team";
import { buildTelUrl } from "@/lib/utils/format";

function MemberCredentialsStrip({ member }: { member: TeamMember }) {
  if (!member.education && !member.experience) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-midnight/85">
      {member.education && (
        <span className="inline-flex items-center gap-1.5 font-medium">
          <GraduationCap
            className="h-3.5 w-3.5 shrink-0 text-champagne"
            aria-hidden="true"
          />
          <span>{member.education}</span>
        </span>
      )}
      {member.experience && (
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Briefcase
            className="h-3.5 w-3.5 shrink-0 text-champagne"
            aria-hidden="true"
          />
          <span>{member.experience}</span>
        </span>
      )}
    </div>
  );
}

function MemberContactStrip({ member }: { member: TeamMember }) {
  if (!member.phone && !member.email) return null;
  const telHref = member.phone ? buildTelUrl(member.phone) : null;

  return (
    <div className="mt-3.5 space-y-1.5 border-t border-midnight/10 pt-3 text-xs text-mutedslate">
      {member.phone && (
        <div className="flex items-center gap-2">
          <Phone
            className="h-3.5 w-3.5 shrink-0 text-champagne"
            aria-hidden="true"
          />
          {telHref ? (
            <a
              href={telHref}
              className="font-data text-midnight/85 transition-colors hover:text-champagne"
            >
              {member.phone}
            </a>
          ) : (
            <span className="font-data text-midnight/85">{member.phone}</span>
          )}
        </div>
      )}
      {member.email && (
        <div className="flex items-center gap-2 min-w-0">
          <Mail
            className="h-3.5 w-3.5 shrink-0 text-champagne"
            aria-hidden="true"
          />
          <a
            href={`mailto:${member.email}`}
            className="truncate text-midnight/85 transition-colors hover:text-champagne"
          >
            {member.email}
          </a>
        </div>
      )}
    </div>
  );
}

function LeadershipCard({ member }: { member: TeamMember }) {
  return (
    <article className="group surface-card overflow-hidden border-t-2 border-t-champagne transition-all duration-300 hover:border-champagne/70 hover:shadow-editorial-lg">
      <div className="grid h-full sm:grid-cols-12">
        {/* Studio Portrait Frame */}
        <div className="relative aspect-[4/5] w-full overflow-hidden border-b border-midnight/10 bg-[#F5F4F0] sm:col-span-5 sm:aspect-auto sm:min-h-[320px] sm:border-b-0 sm:border-r">
          {member.photo ? (
            <img
              src={member.photo}
              alt={`${member.name}, ${member.designation} at Rehmat Law Associates, Lahore`}
              width={member.photoWidth ?? 1064}
              height={member.photoHeight ?? 1280}
              loading="lazy"
              decoding="async"
              style={{ objectPosition: member.photoPosition || "50% 15%" }}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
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
              className="mt-3 block h-px w-10 bg-champagne/65"
            />
            <MemberCredentialsStrip member={member} />
            <p className="mt-3 text-sm leading-relaxed text-mutedslate">
              {member.bio}
            </p>
            <MemberContactStrip member={member} />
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
          {member.photo ? (
            <>
              <img
                src={member.photo}
                alt={`${member.name}, ${member.designation} at Rehmat Law Associates, Lahore`}
                width={member.photoWidth ?? 864}
                height={member.photoHeight ?? 1152}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: member.photoPosition || "50% 15%" }}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-midnight/20 to-transparent"
              />
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-white px-4 text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-champagne/60 bg-midnight shadow-editorial">
                <span className="font-serif text-2xl font-semibold tracking-wider text-champagne">
                  {member.initials}
                </span>
              </div>
              <Scale
                className="mt-4 h-4 w-4 text-champagne"
                aria-hidden="true"
              />
              <p className="mt-2 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-midnight/60">
                Rehmat Law Associates
              </p>
            </div>
          )}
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
          <MemberCredentialsStrip member={member} />
          <p className="mt-2.5 text-xs leading-relaxed text-mutedslate sm:text-[13px]">
            {member.bio}
          </p>
          <MemberContactStrip member={member} />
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

export function TeamSection() {
  const leadership = TEAM_MEMBERS.filter((m) => m.tier === "leadership");
  const counselMembers = TEAM_MEMBERS.filter((m) => m.tier === "counsel");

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

        {/* Tier 2: Advocates, Associate Counsel & Chambers Team */}
        {counselMembers.length > 0 && (
          <div className="mt-12">
            <div className="mb-6 flex items-center gap-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-midnight/80">
                Advocates &amp; Associate Counsel
              </p>
              <span
                aria-hidden="true"
                className="h-px flex-1 bg-midnight/10"
              />
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {counselMembers.map((member) => (
                <PortraitCounselCard key={member.id} member={member} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
