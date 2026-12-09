import type { PracticeArea } from "@/types";

export const PRACTICE_AREAS: PracticeArea[] = [
  {
    slug: "corporate-commercial-law",
    title: "Corporate & Commercial Law",
    shortTitle: "Corporate & Commercial",
    iconName: "Building2",
    summary:
      "End-to-end corporate structuring, commercial contracts, governance counsel, and SECP regulatory compliance for domestic and cross-border enterprises.",
    description:
      "We advise founders, directors, family-owned conglomerates, and institutional enterprises in Lahore and across Pakistan on corporate structuring, commercial agreements, joint ventures, shareholder frameworks, and corporate governance. Our counsel is built around transactional precision, risk mitigation, and long-term commercial durability.",
    legalScope: [
      "Company incorporation, restructuring, and SECP statutory compliance",
      "Shareholders' agreements, joint ventures, and investment documentation",
      "Commercial supply, distribution, franchising, and service contracts",
      "Mergers, acquisitions, legal due diligence, and asset transfers",
      "Board governance, corporate secretarial advisory, and dispute prevention",
    ],
    clientRequirements: [
      "Establishing or restructuring a private or public limited entity in Pakistan",
      "Negotiating high-value commercial agreements with enforceable protections",
      "Resolving shareholder deadlocks or minority oppression disputes",
      "Maintaining ongoing corporate legal retainers for operational clarity",
    ],
    relatedSlugs: ["regulatory-business-advisory", "taxation-customs", "intellectual-property"],
  },
  {
    slug: "constitutional-writ-petitions",
    title: "Constitutional & Writ Petitions",
    shortTitle: "Constitutional & Writs",
    iconName: "Landmark",
    summary:
      "Representation in constitutional petitions under Article 199, judicial review of administrative action, and fundamental rights advocacy before superior courts.",
    description:
      "Our constitutional practice addresses unlawful executive actions, regulatory overreach, public procurement challenges, and the protection of fundamental rights. We prepare deeply researched constitutional petitions, intra-court appeals, and leave-to-appeal briefs with rigorous statutory and precedent analysis.",
    legalScope: [
      "Constitutional writ petitions under Article 199 before High Courts",
      "Judicial review of administrative, municipal, and regulatory orders",
      "Public procurement, licensing, and statutory authority challenges",
      "Protection of constitutional property, business, and due-process rights",
      "Intra-Court Appeals (ICA) and Supreme Court appellate briefs",
    ],
    clientRequirements: [
      "Challenging arbitrary administrative notices or adverse regulatory orders",
      "Seeking urgent interim injunctive relief against unlawful state action",
      "Enforcing statutory duties through writs of mandamus or prohibition",
      "Appellate review of constitutional determinations before superior benches",
    ],
    relatedSlugs: ["taxation-customs", "regulatory-business-advisory", "civil-property-litigation"],
  },
  {
    slug: "civil-property-litigation",
    title: "Civil & Property Litigation",
    shortTitle: "Civil & Property",
    iconName: "Scale",
    summary:
      "Title verification, specific performance suits, partition proceedings, commercial real estate disputes, and civil appellate advocacy.",
    description:
      "Real estate and civil commercial disputes require meticulous documentary investigation and disciplined courtroom strategy. We represent landowners, developers, overseas Pakistanis, and corporate tenants in title suits, injunction applications, recovery proceedings, and civil appeals across Lahore's trial and appellate courts.",
    legalScope: [
      "Suits for declaration of title, cancellation of instruments, and possession",
      "Specific performance of real estate sale agreements and stay orders",
      "Partition of immovable property, inheritance distribution, and succession certificates",
      "Commercial and residential landlord-tenant and rent tribunal litigation",
      "Title due diligence, conveyance deeds, and overseas Pakistani property protection",
    ],
    clientRequirements: [
      "Protecting ownership against fraudulent transfers or unlawful dispossession",
      "Enforcing contractual obligations in real estate and commercial transactions",
      "Resolving joint-family property division and letters of administration",
      "Conducting rigorous land-record verification prior to acquisition",
    ],
    relatedSlugs: ["family-guardian-law", "corporate-commercial-law", "constitutional-writ-petitions"],
  },
  {
    slug: "criminal-defense-bail-matters",
    title: "Criminal Defense & Bail Matters",
    shortTitle: "Criminal Defense & Bail",
    iconName: "Shield",
    summary:
      "Discreet, assertive criminal defense representation in pre-arrest and post-arrest bail, trial defense, white-collar allegations, and quashment petitions.",
    description:
      "When liberty, reputation, or business continuity is at stake, timely and methodical criminal representation is indispensable. We handle bail proceedings, criminal trials, FIR quashment petitions, and white-collar financial defense before Sessions Courts, Special Courts, and High Courts with strict confidentiality.",
    legalScope: [
      "Pre-arrest (protective and anticipatory) and post-arrest bail applications",
      "Quashment of unlawful FIRs and criminal proceedings",
      "White-collar, banking, cybercrime (PECA), and corporate criminal defense",
      "Trial advocacy, cross-examination strategy, and criminal appeals",
      "Private criminal complaints and complainant representation",
    ],
    clientRequirements: [
      "Urgent bail representation before Sessions Courts or the Lahore High Court",
      "Defense in commercial disputes escalated into criminal complaints",
      "Representation during FIA, NAB, or specialized investigative inquiries",
      "Challenging convictions or seeking suspension of sentence on appeal",
    ],
    relatedSlugs: ["constitutional-writ-petitions", "civil-property-litigation", "corporate-commercial-law"],
  },
  {
    slug: "family-guardian-law",
    title: "Family & Guardian Law",
    shortTitle: "Family & Guardian",
    iconName: "Users",
    summary:
      "Dignified, confidential counsel in dissolution of marriage, child custody, guardianship certificates, maintenance, and cross-border family matters.",
    description:
      "Family disputes call for composure, confidentiality, and resolute legal advocacy. We assist clients in Lahore and overseas Pakistanis with divorce and khula proceedings, child custody and visitation frameworks, guardianship petitions, maintenance claims, and settlement drafting designed to protect family welfare.",
    legalScope: [
      "Khula, judicial dissolution of marriage, and statutory talaq documentation",
      "Child custody (hizanat), visitation schedules, and guardianship certificates",
      "Maintenance, dower (haq mehr), and dowry recovery proceedings",
      "Overseas Pakistani family representation via authenticated power of attorney",
      "Negotiated family settlements and succession documentation",
    ],
    clientRequirements: [
      "Seeking structured child custody and welfare-centered visitation orders",
      "Navigating cross-border divorce recognition and NADRA documentation",
      "Confidential representation for sensitive domestic and financial disputes",
      "Obtaining guardianship authorization for minor property or travel matters",
    ],
    relatedSlugs: ["civil-property-litigation", "criminal-defense-bail-matters"],
  },
  {
    slug: "taxation-customs",
    title: "Taxation & Customs",
    shortTitle: "Taxation & Customs",
    iconName: "Receipt",
    summary:
      "Advisory and appellate representation before FBR, PRA, CIR (Appeals), Appellate Tribunal Inland Revenue (ATIR), Customs Tribunals, and High Court tax references.",
    description:
      "Navigating federal and provincial tax frameworks requires deep statutory command and disciplined procedural advocacy. We counsel corporations, importers, professionals, and commercial groups on income tax, sales tax, provincial services tax, customs assessments, audit defense, and constitutional tax challenges.",
    legalScope: [
      "Income Tax, Sales Tax, and Federal Excise audit defense and show-cause responses",
      "Appeals before Commissioner Inland Revenue (Appeals) and ATIR",
      "Customs valuation, classification, and adjudication representation",
      "Punjab Revenue Authority (PRA) provincial sales tax compliance and disputes",
      "Tax References and constitutional petitions before the Lahore High Court",
    ],
    clientRequirements: [
      "Responding to FBR or PRA show-cause notices and recovery demands",
      "Seeking stay against coercive bank attachment or assessment orders",
      "Structuring commercial operations for compliant tax efficiency",
      "Resolving customs detention, valuation, or tariff disputes",
    ],
    relatedSlugs: ["corporate-commercial-law", "constitutional-writ-petitions", "regulatory-business-advisory"],
  },
  {
    slug: "intellectual-property",
    title: "Intellectual Property",
    shortTitle: "Intellectual Property",
    iconName: "FileCheck2",
    summary:
      "Trademark registration, copyright protection, licensing agreements, IPO-Pakistan oppositions, and intellectual property infringement litigation.",
    description:
      "Brand equity, proprietary software, creative works, and trade secrets are among a modern enterprise's most valuable assets. We assist businesses, technology firms, and creators with IPO-Pakistan filings, trademark prosecution, anti-counterfeiting enforcement, and IP licensing.",
    legalScope: [
      "Trademark clearance searches, applications, renewals, and opposition hearings",
      "Copyright registration for software, media, literary, and commercial works",
      "Patent and industrial design coordination and licensing agreements",
      "Cease-and-desist notices, infringement suits, and passing-off actions",
      "IP portfolio audits, technology transfer, and franchising protection",
    ],
    clientRequirements: [
      "Protecting commercial brand names, logos, and packaging in Pakistan",
      "Stopping counterfeit goods or trademark infringement through IP Tribunals",
      "Drafting software licensing, SaaS, and confidentiality agreements",
      "Defending or opposing contested trademark registrations before IPO-Pakistan",
    ],
    relatedSlugs: ["corporate-commercial-law", "regulatory-business-advisory"],
  },
  {
    slug: "regulatory-business-advisory",
    title: "Regulatory & Business Advisory",
    shortTitle: "Regulatory Advisory",
    iconName: "Briefcase",
    summary:
      "Strategic regulatory counsel covering SECP, banking and finance frameworks, labor compliance, sector licensing, and enterprise risk governance.",
    description:
      "Modern businesses operate under overlapping federal and provincial regulatory authorities. We provide ongoing advisory and legal opinions covering statutory licensing, employment law compliance, competition standards, data confidentiality, and sector-specific regulatory engagements across Pakistan.",
    legalScope: [
      "SECP, SBP, CCP, PTA, and provincial regulatory compliance opinions",
      "Employment contracts, HR handbooks, workplace policies, and labor disputes",
      "Regulatory licensing, approvals, and statutory representation",
      "Contract lifecycle governance, NDA frameworks, and vendor risk review",
      "Retainer-based outside general counsel support for growing enterprises",
    ],
    clientRequirements: [
      "Entering regulated Pakistani markets with verified licensing roadmaps",
      "Establishing compliant employment and executive compensation agreements",
      "Responding to regulatory inquiries, inspections, or statutory notices",
      "Obtaining authoritative written legal opinions for board decisions",
    ],
    relatedSlugs: ["corporate-commercial-law", "taxation-customs", "constitutional-writ-petitions"],
  },
  {
    slug: "cooperative-housing-societies",
    title: "Cooperative Housing Societies & Departments",
    shortTitle: "Cooperative & Housing Societies",
    iconName: "Home",
    summary:
      "Institutional legal counsel and representation for cooperative housing societies, government housing departments, LDA matters, allotments, and society governance.",
    description:
      "We serve as dedicated legal advisors and litigation counsel for cooperative housing societies, development authorities, public departments, and plot holders across Lahore and Punjab. Our practice covers the Cooperative Societies Act, bylaws compliance, registrar proceedings, allotment disputes, and departmental representation.",
    legalScope: [
      "Legal advisor retainers for cooperative housing societies and government departments",
      "Proceedings before the Registrar Cooperative Societies, LDA, and housing authorities",
      "Plot allotment, transfer, cancellation, balloting, and title regularization disputes",
      "Society bylaws drafting, AGM compliance, and managing committee election matters",
      "Defense and prosecution of housing scheme litigation before civil courts and High Courts",
    ],
    clientRequirements: [
      "Engaging ongoing legal advisors for a housing society or public department",
      "Resolving contested plot transfers, cancellations, or encroachment claims",
      "Navigating Registrar Cooperative Societies inquiries, audits, and statutory notices",
      "Ensuring regulatory and governance compliance for housing society management",
    ],
    relatedSlugs: [
      "civil-property-litigation",
      "revenue-matters",
      "legal-advisory-drafting-vetting",
    ],
  },
  {
    slug: "revenue-matters",
    title: "Revenue Matters & Land Administration",
    shortTitle: "Revenue Matters",
    iconName: "MapPinned",
    summary:
      "Representation before Revenue Courts and Board of Revenue Punjab covering mutations (Intiqal), Jamabandi corrections, partition, and land revenue appeals.",
    description:
      "Land revenue proceedings in Punjab involve specialized statutory procedure under the Punjab Land Revenue Act, 1967. We represent landowners, agricultural estates, housing developers, and families before Tehsildars, Assistant Commissioners, Collectors, Commissioners, and the Board of Revenue.",
    legalScope: [
      "Contested mutation (Intiqal) proceedings, cancellation, and restoration",
      "Correction of revenue records (Fard, Jamabandi, Khasra Girdawari, and Aks Shajra)",
      "Partition of joint agricultural land and official demarcation (Nishandehi) applications",
      "Appeals, revisions, and reviews before Collector, Commissioner, and Board of Revenue",
      "Constitutional writ petitions challenging unlawful revenue orders before the High Court",
    ],
    clientRequirements: [
      "Challenging fraudulent or irregular land mutations before revenue forums",
      "Seeking legal partition or demarcation of jointly held agricultural holdings",
      "Rectifying clerical or substantive discrepancies in computerized land records (PLRA)",
      "Pursuing statutory appeals and revisions before the Board of Revenue Punjab",
    ],
    relatedSlugs: [
      "civil-property-litigation",
      "cooperative-housing-societies",
      "constitutional-writ-petitions",
    ],
  },
  {
    slug: "service-matters",
    title: "Service & Employment Matters",
    shortTitle: "Service Matters",
    iconName: "UserCog",
    summary:
      "Advocacy before Punjab & Federal Service Tribunals (PST/FST) and High Courts for promotions, seniority, PEEDA inquiries, regularization, and reinstatement.",
    description:
      "Public servants, departmental officers, and institutional employees rely on disciplined statutory remedies when career progression or tenure is affected. We represent civil servants and autonomous-body employees in departmental appeals, disciplinary inquiries, service tribunal proceedings, and writ petitions.",
    legalScope: [
      "Service appeals before the Punjab Service Tribunal (PST) and Federal Service Tribunal (FST)",
      "Defense in disciplinary inquiries and show-cause proceedings under PEEDA and E&D Rules",
      "Seniority, promotion, proforma promotion, and pay-scale fixation challenges",
      "Reinstatement petitions against wrongful dismissal, compulsory retirement, or transfer",
      "Pension, gratuity, regularization, and statutory service benefit claims",
    ],
    clientRequirements: [
      "Responding to departmental charge sheets, inquiries, or suspension orders",
      "Filing timely departmental representations and Service Tribunal appeals",
      "Securing constitutional relief where statutory service remedies are bypassed",
      "Protecting seniority lists, promotion eligibility, and post-retirement dues",
    ],
    relatedSlugs: [
      "constitutional-writ-petitions",
      "regulatory-business-advisory",
      "legal-advisory-drafting-vetting",
    ],
  },
  {
    slug: "legal-advisory-drafting-vetting",
    title: "Legal Advisory, Drafting, Vetting & Revocation",
    shortTitle: "Drafting, Vetting & Revocation",
    iconName: "FilePenLine",
    summary:
      "Retained legal advisors for departments, housing societies & enterprises — precision drafting, contract vetting, and legal revocation of deeds and powers of attorney.",
    description:
      "Sound documentation prevents costly litigation before disputes arise. Our chambers act as retained legal advisors to public departments, cooperative housing societies, corporations, and private clients — providing meticulous legal drafting, contract vetting, formal legal opinions, and lawful revocation or cancellation of legal instruments.",
    legalScope: [
      "Retainer-based legal advisory for public departments, housing societies, and businesses",
      "Drafting of sale deeds, lease agreements, MOUs, society bylaws, and commercial contracts",
      "Comprehensive legal vetting of tender documents, institutional policies, and agreements",
      "Lawful revocation and cancellation of General/Special Powers of Attorney, deeds, and allotments",
      "Issuance of statutory legal notices, formal written opinions, and compliance clearances",
    ],
    clientRequirements: [
      "Engaging experienced legal advisors for routine institutional opinions and vetting",
      "Revoking a Power of Attorney, gift deed, or authorization with full legal notice",
      "Having commercial agreements, property deeds, or departmental tenders professionally vetted",
      "Drafting airtight contracts, settlement deeds, and statutory notices tailored to Pakistani law",
    ],
    relatedSlugs: [
      "cooperative-housing-societies",
      "corporate-commercial-law",
      "civil-property-litigation",
    ],
  },
];

export function getPracticeAreaBySlug(slug: string): PracticeArea | undefined {
  return PRACTICE_AREAS.find((area) => area.slug === slug);
}

export const PRACTICE_AREA_NAMES = PRACTICE_AREAS.map((area) => area.title);
