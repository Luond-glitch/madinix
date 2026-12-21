export const EXPERT_LEVELS = ["Lead", "Associate", "Firm"];

export const PORTALS = {
  miner: {
    path: "miner", label: "Mineral miner", blurb: "Learn the rules, find an EIA expert and mine safely.",
    idLabel: "Username", idType: "text", bg: "/images/miner-bg.png",
    register: [
      ["username", "Username", "text", true], ["phone", "Phone number", "tel", true],
    ],
    nav: ["Home", "EIA Experts", "Contact and Support", "WhatsApp", "Environmental Regulations", "My Requests", "Authorities", "Map", "Mining Safety", "Suggest a Law",
          "Environmental Protection", "Self-Assessment", "Rehabilitation Log", "Mining Education", "NEMA County Offices",
          "Mining Regional Offices", "Community Stories", "Share Your Story"],
  },
  expert: {
    path: "expert", label: "Environmental expert", blurb: "Offer EIA and compliance services to mining communities.",
    idLabel: "Professional email address", idType: "email", bg: "/images/expert-bg.jpg",
    register: [
      ["full_name", "Expert Name / Firm Name", "text", true],
      ["email", "Professional email", "email", true],
      ["location", "Physical location / address", "text", true],
      ["county", "County", "text", true],
      ["phone", "Phone number", "tel", true],
      ["eia_licence_no", "Expert license number", "text", true],
    ],
    expertLevels: EXPERT_LEVELS,
    nav: ["Dashboard", "My Profile", "Environmental Regulations", "Suggest a Law", "Available Clients", "Consultation Requests",
          "Messages", "WhatsApp", "Map", "Community Stories", "Share Your Story", "My Services", "NEMA County Offices",
          "Mining Regional Offices", "Professional Resources", "Reports and Records"],
  },
  researcher: {
    path: "researcher", label: "Student or researcher", blurb: "Study, discuss and share mining and environment research.",
    idLabel: "Email address", idType: "text", bg: "/images/researcher-bg.jpg",
    register: [
      ["full_name", "Full name", "text", true], ["email", "Email address", "email", true],
      ["institution", "Institution or university", "text", false], ["discipline", "Course or discipline", "text", false],
      ["interests", "Research interests", "text", false], ["county", "County or location", "text", false],
      ["phone", "Phone number (optional, for password reset)", "tel", false],
    ],
    nav: ["Home", "Mining Topics", "Suggest a Law", "Contact and Support", "WhatsApp", "EIA Experts", "Research Library", "NEMA County Offices",
      "Mining Regional Offices", "Community Stories", "Map","Environmental Regulations",
          "Share Your Story", "Research Discussions", "Environmental Education"],
  },
  investor: {
    path: "investor", label: "Investor", blurb: "Track mining investments, compliance and ESG performance.",
    idLabel: "Email address", idType: "text", bg: "/images/investor-bg.jpg",
    register: [
      ["full_name", "Full name", "text", true], ["email", "Email address", "email", true],
      ["organisation", "Organisation or company", "text", false],
      ["investor_type", "Investor type (local or international)", "text", false],
      ["country", "Country or county", "text", false],
      ["phone", "Phone number (optional, for password reset)", "tel", false],
    ],
    nav: ["Home", "My Investments", "ESG & Compliance", "Map", "EIA Experts",
          "Environmental Regulations", "Mining Education", "Suggest a Law",
          "NEMA County Offices", "Mining Regional Offices",
          "Community Stories", "Contact and Support", "WhatsApp"],
  },
  admin: { path: "admin", label: "Administrator", blurb: "", idLabel: "Admin email", idType: "text", bg: "/images/expert-bg.jpg", register: [], nav: [] },
};