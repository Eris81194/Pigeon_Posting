import countries from "i18n-iso-countries";
import en from "i18n-iso-countries/langs/en.json";
import ISO6391 from "iso-639-1";

// 國家清單來自 ISO 3166（約 250 個國家與地區），語言清單來自 ISO 639-1（約 180 種）
// 存進資料庫的是下面這些英文名稱：Users.location 最長 50 字、Users.language 最長 20 字，目前都沒超過
countries.registerLocale(en);

// ISO 官方全名太長或不常用，改成一般人習慣的名稱
const COUNTRY_NAME_OVERRIDES: Record<string, string> = {
  TW: "Taiwan",
  CN: "China",
  RU: "Russia",
  IR: "Iran",
  SY: "Syria",
  LA: "Laos",
  TZ: "Tanzania",
  PS: "Palestine",
  US: "United States",
  MK: "North Macedonia",
  MD: "Moldova",
  FM: "Micronesia",
  GM: "Gambia",
  VA: "Vatican City",
  CZ: "Czechia",
  FK: "Falkland Islands",
  VG: "British Virgin Islands",
  VI: "U.S. Virgin Islands",
};

// 沒有常住居民的地區，不放進選單
const EXCLUDED_COUNTRIES = new Set(["AQ", "BV", "HM", "TF", "UM", "GS", "IO"]);

// 不再日常使用的語言（拉丁文、教會斯拉夫語、阿維斯陀語、沃拉普克語）
const EXCLUDED_LANGUAGES = new Set(["la", "cu", "ae", "vo"]);

const byName = (a: string, b: string) => a.localeCompare(b, "en");

export const COUNTRIES: string[] = Object.entries(
  countries.getNames("en", { select: "official" })
)
  .filter(([code]) => !EXCLUDED_COUNTRIES.has(code))
  .map(([code, name]) => COUNTRY_NAME_OVERRIDES[code] ?? name)
  .sort(byName);

export const LANGUAGES: string[] = ISO6391.getAllCodes()
  .filter((code) => !EXCLUDED_LANGUAGES.has(code))
  .map((code) => ISO6391.getName(code))
  .sort(byName);

// Users.gender 原本設計最長 10 個字，選項都控制在 10 字以內
export const GENDERS: string[] = ["Male", "Female", "Non-binary", "Other"];
