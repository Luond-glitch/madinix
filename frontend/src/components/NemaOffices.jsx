import OfficeMap from "./OfficeMap.jsx";
import { useI18n } from "../lib/i18n.jsx";

/**
 * NEMA County Offices — all 47 counties.
 * Coordinates are town-centre approximations based on official station descriptions.
 * Source: https://nema.go.ke/county-offices/
 */
const NEMA_OFFICES = [
  { id: "nema-baringo", name: "NEMA Baringo", county: "Baringo",
    address: "County Commissioner's Complex, 2nd Floor, Wing B, Kabarnet",
    lat: 0.4929, lng: 35.7430,
    officers: ["Hesbon Monda (CDE)", "Cycliff Ochieng (EO)", "Boaz Kerich (Driver)"] },

  { id: "nema-bomet", name: "NEMA Bomet", county: "Bomet",
    address: "Next to County Social Devt. Office, Bomet",
    lat: -0.7898, lng: 35.3414,
    officers: ["Richard Kering (CDE)", "Joshua Nkutusoi (EO)", "Edward Kipkiror (Driver)"] },

  { id: "nema-bungoma", name: "NEMA Bungoma", county: "Bungoma",
    address: "County Commissioner's Compound, Information Block, Bungoma",
    lat: 0.5635, lng: 34.5605,
    officers: ["Vincent Mahiva (CDE)", "Derrick Omondi (EO)"] },

  { id: "nema-busia", name: "NEMA Busia", county: "Busia",
    address: "P.O. Box 111, Busia",
    lat: 0.4608, lng: 34.1115,
    officers: ["Joel Rop (CDE)"] },

  { id: "nema-elgeyo", name: "NEMA Elgeyo Marakwet", county: "Elgeyo Marakwet",
    address: "Green Point, Elgeyo, Iten",
    lat: 0.6703, lng: 35.5085,
    officers: ["Stephen Kimutu (CDE)", "Sharon Chemutai (EO)", "Mercy Kagwa (OA)"] },

  { id: "nema-embu", name: "NEMA Embu", county: "Embu",
    address: "Kaunda Estate, Off Embu–Meru Highway, Embu",
    lat: -0.5310, lng: 37.4500,
    officers: ["Joseph Kamau (CDE)", "Glory Gakii (EO)", "Simon Gatuhi (EA)"] },

  { id: "nema-garissa", name: "NEMA Garissa", county: "Garissa",
    address: "Garissa–Lamu Rd, Opp. Young Muslim Sec. Sch., Garissa",
    lat: -0.4536, lng: 39.6461,
    officers: ["Jackson Muturo (CDE)"] },

  { id: "nema-homabay", name: "NEMA Homa Bay", county: "Homa Bay",
    address: "County Commissioner's Compound, Land Registry Block A, Homa Bay",
    lat: -0.5273, lng: 34.4571,
    officers: ["Jacob Asembo (CDE)", "Joshua Kolondo (EO)"] },

  { id: "nema-isiolo", name: "NEMA Isiolo", county: "Isiolo",
    address: "Isiolo Green Point, Behind Isiolo Ardhi House, Isiolo",
    lat: 0.3546, lng: 37.5822, phone: "020 2317450",
    officers: ["Francis Irungu (CDE)", "Meshack Kalungu (EO)"] },

  { id: "nema-kajiado", name: "NEMA Kajiado", county: "Kajiado",
    address: "NEMA Office Block, opposite County Commissioner's Residence, Kajiado",
    lat: -1.8521, lng: 36.7768,
    officers: ["Mark Angwenyi (CDE)", "Grace Maina (EO)", "Alice Siantei (EO)"] },

  { id: "nema-kakamega", name: "NEMA Kakamega", county: "Kakamega",
    address: "County Commissioner's Compound, Next to IEBC Regional Offices, Kakamega",
    lat: 0.2827, lng: 34.7519,
    officers: ["Johana Reuben Ouma (CDE)", "Cycliff Ochieng (EO)", "Maureen Okongo (EA)"] },

  { id: "nema-kericho", name: "NEMA Kericho", county: "Kericho",
    address: "Lake Victoria South Water Services Board Offices, Cereal Road, Kericho",
    lat: -0.3689, lng: 35.2863,
    officers: ["Moses Morintant (CDE)", "Florence Were (EO)"] },

  { id: "nema-kiambu", name: "NEMA Kiambu", county: "Kiambu",
    address: "Mapa House, 5th Floor, Kiambu Town",
    lat: -1.1714, lng: 36.8356,
    officers: ["John Maniafu (CDE)", "Saadia Mohamed (EO)", "Ann Muriungi (EO)"] },

  { id: "nema-kilifi", name: "NEMA Kilifi", county: "Kilifi",
    address: "KFS Building, off Bofa Rd, Kilifi",
    lat: -3.6305, lng: 39.8499,
    officers: ["William Opiyo (CDE)", "Agnes Wambua (EO)", "Jacinta Khisa (EO)"] },

  { id: "nema-kirinyaga", name: "NEMA Kirinyaga", county: "Kirinyaga",
    address: "Kerugoya, Kirinyaga",
    lat: -0.4993, lng: 37.2814,
    officers: ["Beatrice Kanani (CDE)", "Charity Mwangi (EA)"] },

  { id: "nema-kisii", name: "NEMA Kisii", county: "Kisii",
    address: "District Commissioner's Compound, Kisii",
    lat: -0.6817, lng: 34.7667,
    officers: ["Simon Tonui (CDE)", "Brian Otiende (EO)"] },

  { id: "nema-kisumu", name: "NEMA Kisumu", county: "Kisumu",
    address: "Off Kisumu–Kakamega Rd, LBDA Residential Houses, Kisumu",
    lat: -0.0917, lng: 34.7680,
    officers: ["Leonard Ofula (CDE)", "Cynthia Akoth (EO)", "Moses Ombogo (EO)"] },

  { id: "nema-kitui", name: "NEMA Kitui", county: "Kitui",
    address: "County Commissioner's Compound, next to National Registration Office, Kitui",
    lat: -1.3670, lng: 38.0106,
    officers: ["Catherine Atieno (CDE)", "Titus Nyongesa (EA)"] },

  { id: "nema-kwale", name: "NEMA Kwale", county: "Kwale",
    address: "County HQ, Water Offices, Kwale",
    lat: -4.1737, lng: 39.4521,
    officers: ["Edith Kalo (CDE)", "Duncan Ombul (EO)", "Isaiah Saitoti Sunkuyia (EA)"] },

  { id: "nema-laikipia", name: "NEMA Laikipia", county: "Laikipia",
    address: "Nanyuki NEMA Block, DC's Compound, Nanyuki",
    lat: -0.0167, lng: 37.0731,
    officers: ["Sarah Waruo (CDE)", "Kenneth Njiru Njagi (EO)", "John Simei Tinkoi (EO)"] },

  { id: "nema-lamu", name: "NEMA Lamu", county: "Lamu",
    address: "KFS Building, Seafront, Lamu",
    lat: -2.2717, lng: 40.9020,
    officers: ["Edward Menza (CDE)", "Micah Maliti (EA)"] },

  { id: "nema-machakos", name: "NEMA Machakos", county: "Machakos",
    address: "KFS Machakos Office Complex, Machakos–Kathiani Rd, Machakos",
    lat: -1.5177, lng: 37.2634,
    officers: ["Oloo Vincent (CDE)", "Kelvin Muhunyo (EO)", "Keziah Shivachi (EO)"] },

  { id: "nema-makueni", name: "NEMA Makueni", county: "Makueni",
    address: "District Commissioner's Building, Wote",
    lat: -1.7809, lng: 37.6283,
    officers: ["Jimmy Owiti (CDE)", "Boniface Wanga (EO)"] },

  { id: "nema-mandera", name: "NEMA Mandera", county: "Mandera",
    address: "Water Offices, P.O. Box 65, Mandera",
    lat: 3.9366, lng: 41.8670,
    officers: ["Boniface Wanga (CDE)", "Muktar Chiwe (EO)"] },

  { id: "nema-marsabit", name: "NEMA Marsabit", county: "Marsabit",
    address: "Marsabit County Probation Office, next to County Commissioner's Office, Marsabit",
    lat: 2.3344, lng: 37.9900,
    officers: ["Moses Ombogo (CDE)", "Dub Sharamo (EO)", "Lomitu Lenguris (EO)"] },

  { id: "nema-meru", name: "NEMA Meru", county: "Meru",
    address: "Meru County Commissioner's Office Compound, next to IEBC, Meru",
    lat: 0.0500, lng: 37.6500,
    officers: ["Jessica Kahura (CDE)", "Gabriel Goyu Boru (EO)", "Diba Roba Reqis (EA)"] },

  { id: "nema-mombasa", name: "NEMA Mombasa", county: "Mombasa",
    address: "Mvita House, Kwale Rd, Kizingo, Mombasa",
    phone: "020-2023534 / 020-2023535", lat: -4.0547, lng: 39.6636,
    officers: ["Fanuel Mosago (CDE)", "Catherine Ouma (EO)", "James Mutinda (EO)"] },

  { id: "nema-muranga", name: "NEMA Murang'a", county: "Murang'a",
    address: "DO Kiharu Offices, Murang'a",
    lat: -0.7210, lng: 37.1525,
    officers: ["Catherine Thaithi (CDE)", "James Macharia (EO)"] },

  { id: "nema-nairobi", name: "NEMA Nairobi", county: "Nairobi",
    address: "Nyayo House, 16th Floor, Nairobi",
    lat: -1.2885, lng: 36.8203,
    officers: ["Samuel Lopokoit (CDE)", "Job Ng'eno (SEO)", "Mary Ngila (SEO)"] },

  { id: "nema-nakuru", name: "NEMA Nakuru", county: "Nakuru",
    address: "PC's Building, Block B, 2nd Floor Room 12, Nakuru",
    lat: -0.3031, lng: 36.0800,
    officers: ["Joseph Kopejo (CDE)", "Simat Naikumi (EO)", "Herrony Osiemo (EO)"] },

  { id: "nema-nandi", name: "NEMA Nandi", county: "Nandi",
    address: "District Commissioner's Complex, 1st Floor Room 147, Kapsabet",
    lat: 0.2030, lng: 35.1050,
    officers: ["Gilbert Magut (CDE)", "Wilson Sigalai (EO)", "Hellen Chelangat (EO)"] },

  { id: "nema-narok", name: "NEMA Narok", county: "Narok",
    address: "Narok Town, Narok",
    lat: -1.0784, lng: 35.8711,
    officers: ["Isaac Kimitei (CDE)", "Alice Siantei (EO)", "Brian Ochieng' (EO)"] },

  { id: "nema-nyamira", name: "NEMA Nyamira", county: "Nyamira",
    address: "District Commissioner's Compound, Nyamira",
    lat: -0.5667, lng: 34.9333,
    officers: ["Kenneth Angaluki (CDE)", "James Mogambi (EO)"] },

  { id: "nema-nyandarua", name: "NEMA Nyandarua", county: "Nyandarua",
    address: "District Commissioner's Complex, 1st Floor RM 10, Nyahururu",
    lat: -0.0376, lng: 36.3634,
    officers: ["Joshua Nyandoro (CDE)", "Samuel Hunyu (EO)", "Jecinta Wanjiru (EA)"] },

  { id: "nema-nyeri", name: "NEMA Nyeri", county: "Nyeri",
    address: "Regional Commissioner's Block B, Room 306, Nyeri",
    phone: "061-2032344 / 020-3515919", lat: -0.4169, lng: 36.9515,
    officers: ["Samuel Kivuti (CDE)", "Daisy Maina (EO)", "Elizabeth Ngotho (EO)"] },

  { id: "nema-samburu", name: "NEMA Samburu", county: "Samburu",
    address: "Maralal, Samburu",
    lat: 1.0968, lng: 36.7006,
    officers: ["Antonella Dokhe (CDE)", "Geoffrey Cheptai (EO)"] },

  { id: "nema-siaya", name: "NEMA Siaya", county: "Siaya",
    address: "County Commissioner's Office Compound, Siaya",
    lat: 0.0607, lng: 34.2881,
    officers: ["Joel Roph (CDE)", "Josephat Cheruiyot (EO)"] },

  { id: "nema-taita", name: "NEMA Taita Taveta", county: "Taita Taveta",
    address: "KFS Offices / NEMA Green Point, Wundanyi",
    lat: -3.3960, lng: 38.3583,
    officers: ["George Oyoo (CDE)", "Calvin Obonyo (EO)"] },

  { id: "nema-tana", name: "NEMA Tana River", county: "Tana River",
    address: "Probation Building, Hola",
    lat: -1.4983, lng: 40.0289,
    officers: ["Huga Adhi Gedho (CDE)", "Raphael Kibett (EO)"] },

  { id: "nema-tharaka", name: "NEMA Tharaka Nithi", county: "Tharaka Nithi",
    address: "Near District Commissioner's residence, District Information Office Block, Chuka",
    lat: -0.3333, lng: 37.6500,
    officers: ["James Siaji (CDE)", "Arnold Muriithi (EO)"] },

  { id: "nema-transnzoia", name: "NEMA Trans Nzoia", county: "Trans Nzoia",
    address: "Ministry of Information Building, opposite County Government offices, Kitale",
    lat: 1.0154, lng: 35.0062,
    officers: ["Sally Tirimba (CDE)", "Janet Songok (EO)"] },

  { id: "nema-turkana", name: "NEMA Turkana", county: "Turkana",
    address: "Lodwar Post Office Building, next to Orange Shop, Lodwar",
    lat: 3.1167, lng: 35.6000,
    officers: ["Edward Wawire (CDE)", "Francis Emanikor (EO)"] },

  { id: "nema-uasin", name: "NEMA Uasin Gishu", county: "Uasin Gishu",
    address: "Kenya Forest Service Offices, Farmers Street off Uganda Road, Eldoret",
    lat: 0.5143, lng: 35.2698,
    officers: ["Solomon Kihiu (CDE)", "Richard Kering (EO)", "Clement Kokaten (EO)"] },

  { id: "nema-vihiga", name: "NEMA Vihiga", county: "Vihiga",
    address: "County Commissioner's Complex, 3rd Floor, Room 33, Vihiga",
    lat: 0.0500, lng: 34.7167,
    officers: ["Fred Nambisia (CDE)", "Caroline Obura (EO)"] },

  { id: "nema-wajir", name: "NEMA Wajir", county: "Wajir",
    address: "Wajir Town, Wajir County",
    lat: 1.7471, lng: 40.0573,
    officers: [] },

  { id: "nema-westpokot", name: "NEMA West Pokot", county: "West Pokot",
    address: "Kapenguria, West Pokot County",
    lat: 1.2389, lng: 35.1119,
    officers: [] },
];

export default function NemaOffices() {
  const { t } = useI18n();
  return (
    <OfficeMap
      offices={NEMA_OFFICES}
      title={t("NEMA County Offices")}
      placeholder={t("Search by county, town or officer…")}
      emptyMsg={t("No office found.")}
    />
  );
}