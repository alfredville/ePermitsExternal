import type { ApplicationType, ApplicationStatus, NotificationType } from "./types";

export const APPLICATION_TYPES: ApplicationType[] = [
  "Development Permit",
  "Certificate of Registration and License to Sell",
  "Temporary License to Sell",
  "Alteration of Plan",
  "Application for Balanced Housing",
  "Application for COC",
  "Application for Additional Period of Time to Complete Project",
];

export const APPLICATION_TYPE_SLUGS: Record<ApplicationType, string> = {
  "Development Permit": "development-permit",
  "Certificate of Registration and License to Sell": "crls",
  "Temporary License to Sell": "temporary-license-to-sell",
  "Alteration of Plan": "alteration-of-plan",
  "Application for Balanced Housing": "balanced-housing",
  "Application for COC": "coc",
  "Application for Additional Period of Time to Complete Project": "extension",
};

export const SLUG_TO_APPLICATION_TYPE: Record<string, ApplicationType> = {
  "development-permit": "Development Permit",
  crls: "Certificate of Registration and License to Sell",
  "temporary-license-to-sell": "Temporary License to Sell",
  "alteration-of-plan": "Alteration of Plan",
  "balanced-housing": "Application for Balanced Housing",
  coc: "Application for COC",
  extension: "Application for Additional Period of Time to Complete Project",
};

export const APPLICATION_TYPE_SHORT: Record<ApplicationType, string> = {
  "Development Permit": "DP",
  "Certificate of Registration and License to Sell": "CR/LS",
  "Temporary License to Sell": "Temporary LTS",
  "Alteration of Plan": "Alteration of Plan",
  "Application for Balanced Housing": "Balanced Housing",
  "Application for COC": "COC",
  "Application for Additional Period of Time to Complete Project": "Extension",
};

export const REQUIREMENTS_MAP: Record<ApplicationType, string[]> = {
  "Development Permit": [
    "Duly accomplished application form",
    "Proof of ownership or authority",
    "Project plans and specifications",
    "Others (if applicable)",
  ],
  "Certificate of Registration and License to Sell": [
    "Duly accomplished application form",
    "Proof of ownership or authority",
    "Project Description",
    "Others (if applicable)",
  ],
  "Temporary License to Sell": [
    "Duly accomplished application form",
    "Proof of ownership or authority",
    "Project Description",
    "Location Map",
    "Others (if applicable)",
  ],
  "Alteration of Plan": [
    "Plan showing the proposed alteration duly signed and sealed by a licensed architect, environmental planner, civil engineer, or geodetic engineer (2 copies)",
    "Letter stating the reason for the proposed alteration/conversion",
    "Written conformity/consent of duly organized HOA or majority of lot buyers (when applicable)",
    "If LS already issued — Written consent from simple majority of registered owners (RA 7899)",
    "If LS already issued — Proof of prior written notification to all registered owners and fully paid buyers",
    "Tabulated Summary of alterations including affected area in square meters",
    "Compliance with Sec. 18 of RA 7279 as amended by RA 108884 (for alterations increasing total project area/cost)",
    "Approved and Amended Master Deeds with Declaration of Registration and Declaration of Restriction (MDDR) corresponding to Building Permit",
    "Latest Sales Status Report",
  ],
  "Application for Balanced Housing": [
    "Copy of Development Permit of the SHCP (Socialized Housing Compliance Project)",
    "Certified true copy of notarized fact sheet for the SHCP",
    "Summary of Areas of Socialized Housing Units, Main Project Units, and Commercial Units (if any)",
    "Signed Notarized Application Form",
    "Copy of Development Permit / CRLS of the proposed SHCP (or certified true copy if issued by another RO)",
    "Certified True Copy of Title of the Compliance Project",
    "Joint Venture Agreement covering the proposed SHCP with specific amount of contribution",
    "Affidavit of Allocation of Socialized Housing Units",
    "Geo-tagging of Compliance Project",
    "Certified true copy of notarized fact sheet for the proposed SHCP",
    "Bill of Materials (BOM)",
    "Building Area Tabulation signed by the Project Architect/Engineer",
    "Published BIR Zonal Value effective at time of application for License to Sell",
    "Latest Tax Declaration and Proof of Payment of Real Property Tax (RPT)",
    "Copy of Accreditation of SHCP and approved production cost",
    "Certified True Copy of License to Sell of the Accredited SHCP with updated annotations of utilization",
    "Establishment of Trust/Escrow Account",
    "Draft Escrow Agreement",
    "Copy of MOA between DHSUD and Developer authorizing direct participation",
    "Latest Percentage of Completion Report issued by the Regional Office",
    "Proof of Actual Payment/Disbursement (Copy of Official Receipts)",
    "Copy of MOA between developer and authorized representative of homeowners association",
    "SHFC certification that the project is under the CMP",
    "Proof of purchase or subscription of approved asset-backed securities and/or bonds",
    "Signed notarized application form indicating manner/mode of compliance",
    "Copy of the Development Permit of the main project",
    "Certified true copy of notarized fact sheet for the Main Project",
    "Bill of Materials (BOM)",
    "Building Floor Area and Land Area Tabulation signed by the Project Architect/Engineer",
    "Published BIR Zonal Valuation effective at time of filing License to Sell application",
    "Latest Tax Declaration and Proof of Payment of Real Property Tax (RPT)",
  ],
  "Application for COC": [
    "Duly accomplished application form",
    "As-built plans",
    "Photographs of completed project",
    "Others (if applicable)",
  ],
  "Application for Additional Period of Time to Complete Project": [
    "Duly accomplished application form",
    "Justification for extension",
    "Updated work program",
    "Others (if applicable)",
  ],
};

export const APPLICATION_FEES: Record<ApplicationType, number> = {
  "Development Permit": 700,
  "Certificate of Registration and License to Sell": 1500,
  "Temporary License to Sell": 1000,
  "Alteration of Plan": 500,
  "Application for Balanced Housing": 500,
  "Application for COC": 1000,
  "Application for Additional Period of Time to Complete Project": 500,
};

export const STATUS_LIST: ApplicationStatus[] = [
  "Draft",
  "For Payment",
  "Received",
  "Ongoing Evaluation",
  "Ongoing Inspection",
  "Ongoing Approval",
  "Released",
  "Disapproved",
];

export const REGIONS = [
  "NCR",
  "CAR",
  "NIR",
  "RO1",
  "RO2",
  "RO3",
  "RO4A",
  "RO4B",
  "RO5",
  "RO6",
  "RO7",
  "RO8",
  "RO9",
  "RO10",
  "RO11",
  "RO12",
  "RO13",
];

export const PROJECT_CLASSIFICATIONS = [
  "Condominium",
  "Columbarium",
  "Both",
  "Other",
];

export const APPLICANT_TYPES = [
  "Individual",
  "Corporation",
  "Partnership",
  "Cooperative",
];

export const NOTIFICATION_TYPE_COLORS: Record<NotificationType, string> = {
  "application_update": "bg-green-100 text-green-700",
  "payment_reminder": "bg-yellow-100 text-yellow-700",
  "result_ready": "bg-blue-100 text-blue-700",
  "new_message": "bg-blue-100 text-blue-700",
};

export const APPLICATION_TYPE_COLORS: Record<ApplicationType, { bg: string; icon: string }> = {
  "Development Permit": { bg: "bg-blue-100", icon: "text-blue-600" },
  "Certificate of Registration and License to Sell": { bg: "bg-green-100", icon: "text-green-600" },
  "Temporary License to Sell": { bg: "bg-orange-100", icon: "text-orange-600" },
  "Alteration of Plan": { bg: "bg-purple-100", icon: "text-purple-600" },
  "Application for Balanced Housing": { bg: "bg-teal-100", icon: "text-teal-600" },
  "Application for COC": { bg: "bg-red-100", icon: "text-red-600" },
  "Application for Additional Period of Time to Complete Project": { bg: "bg-blue-100", icon: "text-blue-600" },
};
