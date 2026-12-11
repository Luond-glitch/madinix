export const PORTALS = {
  miner: {
    path: "miner", label: "Mineral miner", blurb: "Learn the rules, find an EIA expert and mine safely.",
    idLabel: "Username", idType: "text", bg: "/images/miner-bg.png",
    register: [
      ["username", "Username", "text", true], ["phone", "Phone number", "tel", true],
    ],
    nav: ["Home", "EIA Experts", "Environmental Regulations",  "My Requests", "Authorities", "Map", "Mining Safety","Suggest a Law",
          "Environmental Protection", "Self-Assessment", "Rehabilitation Log", "Mining Education",     "NEMA County Offices",
          "Mining Regional Offices", "Community Stories", "Share Your Story", "Contact and Support", "WhatsApp"],
  },
  expert: {
    path: "expert", label: "Environmental expert", blurb: "Offer EIA and compliance services to mining communities.",
    idLabel: "Email address", idType: "text", bg: "/images/expert-bg.jpg",
    register: [
      ["full_name", "Full name", "text", true], ["email", "Professional email", "email", true],
      ["firm_name", "Consultancy or firm name (if any)", "text", false], ["phone", "Phone number", "tel", true],
      ["location", "Physical location", "text", true], ["county", "County", "text", true],
      ["eia_licence_no", "EIA licence number", "text", true], ["qualifications", "Professional qualifications", "text", false],
      ["expertise", "Areas of expertise", "text", false], ["years_experience", "Years of experience", "number", false],
    ],
    nav: ["Dashboard", "My Profile", "Environmental Regulations", "Suggest a Law", "Available Clients", "Consultation Requests",
          "Messages", "WhatsApp", "Map", "Community Stories", "Share Your Story", "My Services",     "NEMA County Offices",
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
    nav: ["Home","Mining Topics", "Suggest a Law","Contact and Support","EIA Experts", "Research Library",    "NEMA County Offices",
      "Mining Regional Offices", "Community Stories", "Map",
          "Share Your Story", "Research Discussions", "Environmental Education", "WhatsApp"],
  },
  admin: { path: "admin", label: "Administrator", blurb: "", idLabel: "Admin email", idType: "text", bg: "/images/expert-bg.jpg", register: [], nav: [] },
};
