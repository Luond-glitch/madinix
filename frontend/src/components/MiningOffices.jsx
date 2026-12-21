import OfficeMap from "./OfficeMap.jsx";
import { useI18n } from "../lib/i18n.jsx";

/**
 * Ministry of Mining & Petroleum — Regional Offices
 * Source: https://www.ministryofmines.co.ke/regional-offices.html
 * Coordinates are town centres / approximate locations.
 */
const MINING_OFFICES = [
  { id: "min-mombasa", name: "Mining Regional Office – Mombasa", county: "Mombasa",
    address: "Mvita House, Kwale Road, P.O Box 85420-80100, Mombasa",
    lat: -4.0547, lng: 39.6636,
    officers: ["Jurisdiction: Mombasa, Kilifi, Lamu & Lower Tana River"] },
  { id: "min-kwale", name: "Mining Office – Kwale", county: "Kwale",
    address: "Along Kwale–Kinango Road, P.O Box 203-80403, Kwale",
    lat: -4.1737, lng: 39.4521,
    officers: ["Jurisdiction: Kwale County"] },
  { id: "min-garissa", name: "Mining Office – Garissa", county: "Garissa",
    address: "Along Garissa–Hola Road, P.O Box 595-070100, Garissa",
    lat: -0.4536, lng: 39.6461,
    officers: ["Jurisdiction: Garissa, Wajir, Mandera & Upper Tana River"] },
  { id: "min-wundanyi", name: "Mining Office – Wundanyi", county: "Taita Taveta",
    address: "Voi Gem Centre, Opposite Voi Stadium, P.O Box 725-80300, Voi",
    email: "wundanyi.rmo@mining.go.ke", lat: -3.3960, lng: 38.5560,
    officers: ["Jurisdiction: Taita Taveta County"] },
  { id: "min-kitui", name: "Mining Office – Kitui", county: "Kitui",
    address: "Kitui County Commissioner's Compound, P.O Box 1443-90200, Kitui",
    email: "kitui.rmo@mining.go.ke", lat: -1.3670, lng: 38.0106,
    officers: ["Jurisdiction: Kitui & Makueni"] },
  { id: "min-embu", name: "Mining Office – Embu", county: "Embu",
    address: "Off Embu–Meru Highway, near Embu Catholic Church, P.O Box 689-60100, Embu",
    email: "embu.rmo@mining.go.ke", lat: -0.5310, lng: 37.4500,
    officers: ["Jurisdiction: Embu & Kirinyaga"] },
  { id: "min-chuka", name: "Mining Office – Chuka", county: "Tharaka Nithi",
    address: "Chuka, Tharaka–Nithi",
    email: "chuka.rmo@mining.go.ke", lat: -0.3333, lng: 37.6500,
    officers: ["Jurisdiction: Tharaka–Nithi & Meru"] },
  { id: "min-nyeri", name: "Mining Office – Nyeri", county: "Nyeri",
    address: "Nyeri Provincial Office, 3rd Floor Block B, Kamakwa, P.O Box 1411-10100, Nyeri",
    email: "nyeri.rmo@mining.go.ke", lat: -0.4169, lng: 36.9515,
    officers: ["Jurisdiction: Nyeri, Murang'a & Nyandarua"] },
  { id: "min-nanyuki", name: "Mining Office – Nanyuki", county: "Laikipia",
    address: "Along Sagana Road, off Nanyuki–Timau Highway, P.O Box 181-10400, Nanyuki",
    email: "nanyuki.rmo@mining.go.ke", lat: -0.0167, lng: 37.0731,
    officers: ["Jurisdiction: Laikipia, Samburu & Isiolo"] },
  { id: "min-marsabit", name: "Mining Office – Marsabit", county: "Marsabit",
    address: "County Commissioner's Compound, Marsabit",
    email: "marsabit.rmo@mining.go.ke", lat: 2.3344, lng: 37.9900,
    officers: ["Jurisdiction: Marsabit County"] },
  { id: "min-nakuru", name: "Mining Office – Nakuru", county: "Nakuru",
    address: "Ndimu House, Kenyatta Avenue, Nakuru",
    email: "nakuru.rmo@mining.go.ke", lat: -0.3031, lng: 36.0800,
    officers: ["Jurisdiction: Nakuru, Kericho & Bomet"] },
  { id: "min-baringo", name: "Mining Office – Baringo", county: "Baringo",
    address: "Baringo County",
    email: "baringo.rmo@mining.go.ke", lat: 0.4929, lng: 35.7430,
    officers: ["Jurisdiction: Baringo County"] },
  { id: "min-eldoret", name: "Mining Office – Eldoret", county: "Uasin Gishu",
    address: "Ministry of Water Compound, Eldoret",
    email: "eldoret.rmo@mining.go.ke", lat: 0.5143, lng: 35.2698,
    officers: ["Jurisdiction: Uasin Gishu, Nandi, Trans Nzoia & West Pokot"] },
  { id: "min-lodwar", name: "Mining Office – Lodwar", county: "Turkana",
    address: "Along Lodwar–Kitale Highway, near Turkwel Bridge, P.O Box 245-30500, Lodwar",
    email: "lodwar.rmo@mining.go.ke", lat: 3.1167, lng: 35.6000,
    officers: ["Jurisdiction: Turkana County"] },
  { id: "min-kakamega", name: "Mining Office – Kakamega", county: "Kakamega",
    address: "Hospital Road, Kakamega",
    email: "kakamega.rmo@mining.go.ke", lat: 0.2827, lng: 34.7519,
    officers: ["Jurisdiction: Kakamega, Vihiga, Busia & Bungoma"] },
  { id: "min-kisumu", name: "Mining Office – Kisumu", county: "Kisumu",
    address: "Ochieng Oneko Road, next to Kisumu County HQ, P.O Box 1337-40100, Kisumu",
    email: "kisumu.rmo@mining.go.ke", lat: -0.0917, lng: 34.7680,
    officers: ["Jurisdiction: Kisumu, Siaya & Nandi"] },
  { id: "min-migori", name: "Mining Office – Migori", county: "Migori",
    address: "Off Posta–Ngege Road, adjacent to Huduma Centre, Suna-Migori",
    email: "migori.rmo@mining.go.ke", lat: -1.0634, lng: 34.4731,
    officers: ["Jurisdiction: Migori, Homa Bay, Kisii, Nyamira & Narok"] },
  { id: "min-nairobi", name: "Mining Office – Nairobi", county: "Nairobi",
    address: "Madini House, Machakos Road, Industrial Area, P.O Box 30009-00100, Nairobi",
    email: "nairobi.rmo@mining.go.ke", lat: -1.2990, lng: 36.8300,
    officers: ["Jurisdiction: Nairobi County"] },
];

export default function MiningOffices() {
  const { t } = useI18n();
  return (
    <OfficeMap
      offices={MINING_OFFICES}
      title={t("Mining & Petroleum Regional Offices")}
      placeholder={t("Search by town, county or jurisdiction…")}
      emptyMsg={t("No office found.")}
    />
  );
}