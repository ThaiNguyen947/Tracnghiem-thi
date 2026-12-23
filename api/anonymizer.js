/**
 * anonymizer.js
 * Module ẩn danh tự động khi xuất câu hỏi thi (dùng trong api/exam.js hoặc app.js).
 * - Không sửa dữ liệu gốc trong 13 file JSON (giữ nguyên lọc trùng & _id Firebase).
 * - Chạy siêu nhanh (< 5ms cho 100 câu), không cần cài thêm thư viện ngoài.
 *
 * Cách tích hợp vào exam.js (chỉ cần thêm 2 chỗ):
 *   1) Đầu file exam.js:
 *      const { anonymizeQuestions } = require("./anonymizer");
 *   2) Ngay trước dòng trả kết quả res.status(200).json(...):
 *      questions = anonymizeQuestions(questions);
 */

const PROVINCES = [
  "Thành phố Hồ Chí Minh", "TP. Hồ Chí Minh", "TP Hồ Chí Minh", "Hồ Chí Minh",
  "Bà Rịa - Vũng Tàu", "Bà Rịa – Vũng Tàu", "Thừa Thiên Huế", "Thừa Thiên - Huế",
  "Đắk Nông", "Đắk Lắk", "Đăk Lăk", "Đăk Nông",
  "Hà Nội", "Hải Phòng", "Đà Nẵng", "Cần Thơ", "Huế",
  "An Giang", "Bắc Giang", "Bắc Kạn", "Bạc Liêu", "Bắc Ninh", "Bến Tre",
  "Bình Định", "Bình Dương", "Bình Phước", "Bình Thuận", "Cà Mau", "Cao Bằng",
  "Điện Biên", "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Giang", "Hà Nam",
  "Hà Tĩnh", "Hải Dương", "Hậu Giang", "Hòa Bình", "Hưng Yên", "Khánh Hòa",
  "Kiên Giang", "Kon Tum", "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai",
  "Long An", "Nam Định", "Nghệ An", "Ninh Bình", "Ninh Thuận", "Phú Thọ",
  "Phú Yên", "Quảng Bình", "Quảng Nam", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị",
  "Sóc Trăng", "Sơn La", "Tây Ninh", "Thái Bình", "Thái Nguyên", "Thanh Hóa",
  "Tiền Giang", "Trà Vinh", "Tuyên Quang", "Vĩnh Long", "Vĩnh Phúc", "Yên Bái"
].sort((a, b) => b.length - a.length);

const CITIES = new Set([
  "Hà Nội", "Hải Phòng", "Đà Nẵng", "Cần Thơ", "Huế",
  "Thành phố Hồ Chí Minh", "TP. Hồ Chí Minh", "TP Hồ Chí Minh", "Hồ Chí Minh"
]);

const STOP_PHRASES = [
  "Việt Nam", "Nhà nước", "Nhà Nước", "Chính phủ", "Chính Phủ", "Quốc hội", "Quốc Hội",
  "Ủy ban", "Hội đồng", "Tòa án", "Viện kiểm sát", "Sở Tư pháp", "Phòng Tư pháp",
  "Bộ Tư pháp", "Bộ Tài chính", "Bộ Công an", "Cục Thi hành án", "Chi cục Thi hành án",
  "Giấy chứng nhận", "Điều lệ", "Bộ luật", "Luật Công chứng", "Luật Đất đai",
  "Luật Nhà ở", "Luật Doanh nghiệp", "Luật Hôn nhân", "Luật Dân sự", "Luật Thương mại",
  "Nghị định", "Thông tư", "Quyết định", "Bản án", "Hợp đồng", "Di chúc",
  "Trưởng Văn phòng", "Phó Trưởng", "Công chứng viên", "Trung tâm đăng ký",
  "Văn phòng đăng ký", "Tổ chức hành nghề", "Đại hội đồng", "Ban Giám đốc",
  "Ban Kiểm soát", "Chủ sở hữu", "Chủ đầu tư", "Người yêu cầu", "Người đại diện",
  "Người thừa kế", "Người làm chứng", "Người phiên dịch", "Bằng độc quyền",
  "Ngân hàng Nhà nước", "Thừa phát lại", "Thừa hành viên", "Chấp hành viên",
  "Đấu giá viên", "Pháp lệnh", "Thành phố", "Phương án", "Công ty", "Công chứng"
];

const STOP_FIRST_WORDS = new Set([
  "Ủy", "Hội", "Tòa", "Viện", "Sở", "Phòng", "Bộ", "Cục", "Chi", "Giấy",
  "Điều", "Luật", "Nghị", "Thông", "Quyết", "Bản", "Hợp", "Di", "Văn", "Tổ",
  "Ban", "Chủ", "Người", "Bên", "Tháng", "Ngày", "Năm", "Khoản", "Điểm",
  "Nhận", "Cách", "Trình", "Căn", "Giải", "Đáp", "Ngân",
  "Doanh", "Tỉnh", "Quận", "Huyện", "Phường", "Xã", "Thị", "Nhà",
  "Chính", "Quốc", "Trung", "Bằng", "Chứng", "Hồ", "Thủ", "Việc", "Khi", "Nếu",
  "Trong", "Tại", "Theo", "Tuy", "Nhưng", "Sau", "Trước", "Do", "Vì", "Cả", "Hai",
  "Ba", "Bốn", "Một", "Các", "Mọi", "Không", "Chưa", "Chỉ", "Phải", "Được",
  "Và", "Hoặc", "Còn", "Để", "Với", "Từ", "Đến", "Về", "Trên", "Dưới",
  "Pháp", "Thừa", "Chấp", "Đấu", "Parkinson", "Alzheimer"
]);

const VN_SURNAMES = new Set([
  "Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ",
  "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý", "Đinh", "Trương",
  "Mai", "Lò", "Cao", "Đoàn", "Tạ", "Tô", "Trịnh", "Chu", "Hà", "Lưu",
  "Lâm", "Phùng", "Vương", "Kiều", "Thái", "Lương", "Châu", "Nghiêm", "Đào"
]);

const PERSON_LETTERS = ["A", "B", "C", "D", "E", "G", "H", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V"];
const ORG_LETTERS = ["X", "Y", "Z", "W", "K", "M", "N", "P", "Q", "R", "S", "T"];
const BANK_LETTERS = ["X", "Y", "Z", "M", "N", "P", "Q"];
const VPCC_LETTERS = ["X", "Y", "Z", "P", "Q", "R", "S"];
const LOC_LETTERS = ["L", "T", "H", "K", "M", "N", "P", "Q"];

const WB_L = "(?<![\\p{L}\\p{N}_])";
const WB_R = "(?![\\p{L}\\p{N}_])";
const CAP_WORD = "\\p{Lu}\\p{Ll}+(?:-[\\p{L}]+)?";
const CAP_OR_SINGLE = "(?:\\p{Lu}\\p{Ll}+(?:-[\\p{L}]+)?|\\p{Lu}(?![\\p{L}]))";
const LOW_WORD = "\\p{Ll}+";

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const RE_GEO_ALL = new RegExp(
  `${WB_L}(?:tỉnh|Tỉnh|thành phố|Thành phố|TP\\.?|tại|ở|đến|về|thuộc)\\s+(${PROVINCES.map(escapeRegExp).join("|")})${WB_R}`,
  "gu"
);

function getUsedSingleLetters(fullText) {
  const used = new Set();
  const re = new RegExp(
    `${WB_L}(?:ông|bà|anh|chị|cháu|công ty|ngân hàng|văn phòng công chứng|vpcc|tỉnh|thành phố|nước)\\s+(\\p{Lu})${WB_R}`,
    "giu"
  );
  let m;
  while ((m = re.exec(fullText)) !== null) {
    used.add(m[1].toUpperCase());
  }
  return used;
}

function pickLetter(pool, usedSet) {
  for (const ch of pool) {
    if (!usedSet.has(ch)) {
      usedSet.add(ch);
      return ch;
    }
  }
  let idx = 1;
  while (usedSet.has(`X${idx}`)) idx++;
  const label = `X${idx}`;
  usedSet.add(label);
  return label;
}

function isValidProperName(name) {
  if (!name) return false;
  const trimmed = name.trim();
  if (trimmed.length < 2) return false;
  const words = trimmed.split(/\s+/);
  if (words.length === 1 && words[0].length === 1) return false;
  if (STOP_FIRST_WORDS.has(words[0])) return false;
  for (const sp of STOP_PHRASES) {
    if (trimmed === sp || trimmed.startsWith(sp + " ")) return false;
  }
  return true;
}

function anonymizeQuestionItem(item) {
  if (!item || typeof item !== "object") return item;
  const fields = ["question", "a", "b", "c", "d", "explanation"];
  const combined = fields.map((f) => item[f] || "").join("\n");
  const usedLetters = getUsedSingleLetters(combined);

  const vpccMap = new Map();
  const bankMap = new Map();
  const companyMap = new Map();
  const companyAliases = new Set();
  const personMap = new Map();
  const locMap = new Map();

  // 1. Văn phòng công chứng / Phòng công chứng
  {
    const reVpcc = new RegExp(
      `${WB_L}(Văn phòng công chứng|VPCC|Phòng công chứng)\\s+(${CAP_WORD}(?:\\s+${CAP_WORD}){0,3}|số\\s+\\d+)${WB_R}`,
      "gu"
    );
    let m;
    while ((m = reVpcc.exec(combined)) !== null) {
      const rawName = m[2].trim();
      if (/^số\s+\d+$/i.test(rawName)) {
        if (!vpccMap.has(rawName)) vpccMap.set(rawName, pickLetter(VPCC_LETTERS, usedLetters));
        continue;
      }
      if (!isValidProperName(rawName)) continue;
      if (!vpccMap.has(rawName)) vpccMap.set(rawName, pickLetter(VPCC_LETTERS, usedLetters));
    }
  }

  // 2. Ngân hàng
  {
    const reBank = new RegExp(
      `${WB_L}(Ngân hàng(?:\\s+(?:thương mại cổ phần|TMCP|Thương mại cổ phần|Nông nghiệp|Đầu tư|Ngoại thương|Công thương))?)\\s+(${CAP_WORD}(?:\\s+${CAP_OR_SINGLE}){0,3})${WB_R}`,
      "gu"
    );
    let m;
    while ((m = reBank.exec(combined)) !== null) {
      const rawName = m[2].trim();
      if (!isValidProperName(rawName)) continue;
      if (!bankMap.has(rawName)) bankMap.set(rawName, pickLetter(BANK_LETTERS, usedLetters));
    }
  }

  // 3. Doanh nghiệp / Công ty
  {
    const reComp = new RegExp(
      `${WB_L}(Công ty(?:\\s+(?:cổ phần|CP|trách nhiệm hữu hạn|TNHH|hợp danh|tư nhân))?)\\s+((?:${CAP_WORD}(?:\\s+${LOW_WORD})?\\s+){0,2}${CAP_WORD}(?:\\s+${CAP_OR_SINGLE}){0,3})${WB_R}`,
      "gu"
    );
    let m;
    while ((m = reComp.exec(combined)) !== null) {
      const prefix = m[1];
      const rawName = m[2].trim();
      if (!isValidProperName(rawName)) continue;
      if (/^[A-Z]\b/.test(rawName) && rawName.length <= 2) continue;

      let alreadyAlias = false;
      for (const existing of companyMap.keys()) {
        if (existing !== rawName && existing.endsWith(" " + rawName)) {
          alreadyAlias = true;
          break;
        }
      }
      if (alreadyAlias) continue;

      if (!companyMap.has(rawName)) {
        const code = pickLetter(ORG_LETTERS, usedLetters);
        companyMap.set(rawName, { code, prefix });
        const words = rawName.split(/\s+/);
        if (words.length >= 2) {
          const last2 = words.slice(-2).join(" ");
          if (/^\p{Lu}/u.test(words[words.length - 2]) && /^\p{Lu}/u.test(words[words.length - 1])) {
            companyAliases.add(last2);
          }
        }
      }
    }
  }

  // 4. Nhân vật
  {
    const titlePat = "(?:ông|Ông|bà|Bà|anh|Anh|chị|Chị|cháu|Cháu|cô|Cô|chú|Chú|bác|Bác|cụ|Cụ|công chứng viên|Công chứng viên|đấu giá viên|Đấu giá viên|luật sư|Luật sư|giám đốc|Giám đốc|tổng giám đốc|Tổng giám đốc|phó tổng giám đốc|Phó tổng giám đốc|thành viên|Thành viên)";

    const reFullPerson = new RegExp(
      `${WB_L}(${titlePat})\\s+(${CAP_WORD}(?:\\s+${CAP_WORD}){1,3})${WB_R}`,
      "gu"
    );
    let m;
    while ((m = reFullPerson.exec(combined)) !== null) {
      const rawName = m[2].trim();
      if (!isValidProperName(rawName)) continue;
      if (PROVINCES.includes(rawName)) continue;
      if (vpccMap.has(rawName) || companyMap.has(rawName) || bankMap.has(rawName) || companyAliases.has(rawName)) continue;

      let isSubOfExisting = false;
      for (const existing of personMap.keys()) {
        if (existing !== rawName && existing.endsWith(" " + rawName)) {
          isSubOfExisting = true;
          break;
        }
      }
      if (isSubOfExisting) continue;

      if (!personMap.has(rawName)) personMap.set(rawName, pickLetter(PERSON_LETTERS, usedLetters));
    }

    const reShortPerson = new RegExp(
      `${WB_L}(${titlePat})\\s+(${CAP_WORD})(?!\\s+\\p{Lu})${WB_R}`,
      "gu"
    );
    while ((m = reShortPerson.exec(combined)) !== null) {
      const shortName = m[2].trim();
      if (shortName.length <= 1) continue;
      if (!isValidProperName(shortName)) continue;
      if (PROVINCES.includes(shortName)) continue;
      if (companyAliases.has(shortName)) continue;

      let matchedFull = false;
      for (const fullName of personMap.keys()) {
        const parts = fullName.split(/\s+/);
        if (parts[parts.length - 1] === shortName || parts[0] === shortName) {
          matchedFull = true;
          break;
        }
      }
      if (matchedFull) continue;
      if (!personMap.has(shortName)) personMap.set(shortName, pickLetter(PERSON_LETTERS, usedLetters));
    }
  }

  // 5. Địa danh (dùng 1 regex tổng hợp đã biên dịch sẵn)
  {
    let m;
    RE_GEO_ALL.lastIndex = 0;
    while ((m = RE_GEO_ALL.exec(combined)) !== null) {
      const prov = m[1];
      if (!locMap.has(prov)) locMap.set(prov, pickLetter(LOC_LETTERS, usedLetters));
    }
  }

  if (
    vpccMap.size === 0 &&
    bankMap.size === 0 &&
    companyMap.size === 0 &&
    personMap.size === 0 &&
    locMap.size === 0
  ) {
    return item;
  }

  const shortTitlePat = "(?:ông|Ông|bà|Bà|anh|Anh|chị|Chị|cháu|Cháu|cô|Cô|chú|Chú|bác|Bác|cụ|Cụ|công chứng viên|Công chứng viên)";
  const sortedPersons = [...personMap.entries()].sort((a, b) => b[0].length - a[0].length);
  const tokenCounts = new Map();
  for (const fullName of personMap.keys()) {
    const parts = fullName.split(/\s+/);
    const last = parts[parts.length - 1];
    tokenCounts.set(last, (tokenCounts.get(last) || 0) + 1);
    if (parts.length >= 2 && !VN_SURNAMES.has(parts[0])) {
      tokenCounts.set(parts[0], (tokenCounts.get(parts[0]) || 0) + 1);
    }
  }

  function applyToText(text) {
    if (!text) return text;
    let out = text;

    for (const [rawName, code] of [...vpccMap.entries()].sort((a, b) => b[0].length - a[0].length)) {
      const re = new RegExp(`${WB_L}(Văn phòng công chứng|VPCC|Phòng công chứng)\\s+${escapeRegExp(rawName)}${WB_R}`, "gu");
      out = out.replace(re, `$1 ${code}`);
    }

    for (const [rawName, code] of [...bankMap.entries()].sort((a, b) => b[0].length - a[0].length)) {
      const reFull = new RegExp(
        `${WB_L}(Ngân hàng(?:\\s+(?:thương mại cổ phần|TMCP|Thương mại cổ phần|Nông nghiệp|Đầu tư|Ngoại thương|Công thương))?)\\s+${escapeRegExp(rawName)}${WB_R}`,
        "gu"
      );
      out = out.replace(reFull, `$1 ${code}`);
    }

    for (const [rawName, info] of [...companyMap.entries()].sort((a, b) => b[0].length - a[0].length)) {
      const { code } = info;
      const reFull = new RegExp(
        `${WB_L}(Công ty(?:\\s+(?:cổ phần|CP|trách nhiệm hữu hạn|TNHH|hợp danh|tư nhân))?)\\s+${escapeRegExp(rawName)}${WB_R}`,
        "gu"
      );
      out = out.replace(reFull, `$1 ${code}`);

      const words = rawName.split(/\s+/);
      if (words.length >= 2) {
        const last2 = words.slice(-2).join(" ");
        if (/^\p{Lu}/u.test(words[words.length - 2]) && /^\p{Lu}/u.test(words[words.length - 1]) && isValidProperName(last2)) {
          const reCompShort = new RegExp(`${WB_L}(Công ty)\\s+${escapeRegExp(last2)}${WB_R}`, "gu");
          out = out.replace(reCompShort, `$1 ${code}`);
          if (!PROVINCES.includes(last2)) {
            const reBareShort = new RegExp(`${WB_L}${escapeRegExp(last2)}${WB_R}`, "gu");
            out = out.replace(reBareShort, `Công ty ${code}`);
          } else {
            const reNonGeo = new RegExp(`(?<!(?:tỉnh|Tỉnh|thành phố|Thành phố|TP\\.?)\\s+)${WB_L}${escapeRegExp(last2)}${WB_R}`, "gu");
            out = out.replace(reNonGeo, `Công ty ${code}`);
          }
        }
      }
    }

    for (const [fullName, code] of sortedPersons) {
      const reFull = new RegExp(`${WB_L}${escapeRegExp(fullName)}${WB_R}`, "gu");
      out = out.replace(reFull, code);
    }

    for (const [fullName, code] of sortedPersons) {
      const parts = fullName.split(/\s+/);
      if (parts.length >= 3) {
        const last2 = parts.slice(-2).join(" ");
        const reLast2 = new RegExp(`${WB_L}${escapeRegExp(last2)}${WB_R}`, "gu");
        out = out.replace(reLast2, code);
      }
      if (parts.length >= 2) {
        const cands = [parts[parts.length - 1]];
        if (!VN_SURNAMES.has(parts[0])) cands.push(parts[0]);
        for (const cand of cands) {
          if (tokenCounts.get(cand) === 1 && cand.length >= 2) {
            const reShort = new RegExp(`${WB_L}(${shortTitlePat})\\s+${escapeRegExp(cand)}${WB_R}`, "gu");
            out = out.replace(reShort, `$1 ${code}`);
          }
        }
      }
    }

    for (const [prov, code] of [...locMap.entries()].sort((a, b) => b[0].length - a[0].length)) {
      const rePrefixed = new RegExp(
        `${WB_L}(tỉnh|Tỉnh|thành phố|Thành phố|TP\\.?)\\s*${escapeRegExp(prov)}${WB_R}`,
        "gu"
      );
      out = out.replace(rePrefixed, (match, p1) => {
        if (/^(?:Thành phố|TP\.?)\s*Hồ Chí Minh$/i.test(prov)) return `thành phố ${code}`;
        return `${p1.trim()} ${code}`;
      });
      const reBare = new RegExp(`${WB_L}(tại|ở|đến|về|thuộc)\\s+${escapeRegExp(prov)}${WB_R}`, "gu");
      out = out.replace(reBare, (match, prep) => {
        return `${prep} ${CITIES.has(prov) ? "thành phố" : "tỉnh"} ${code}`;
      });
    }

    out = out.replace(/Công ty\s+Công ty\s+/g, "Công ty ");
    out = out.replace(/thành phố\s+thành phố\s+/gi, "thành phố ");
    out = out.replace(/tỉnh\s+tỉnh\s+/gi, "tỉnh ");
    return out;
  }

  const newItem = { ...item };
  for (const f of fields) {
    if (typeof item[f] === "string") {
      newItem[f] = applyToText(item[f]);
    }
  }
  return newItem;
}

function anonymizeQuestions(list) {
  if (!Array.isArray(list)) return list;
  return list.map(anonymizeQuestionItem);
}

// Hỗ trợ cả Node.js (api/exam.js) lẫn trình duyệt (app.js)
if (typeof module !== "undefined" && module.exports) {
  module.exports = { anonymizeQuestionItem, anonymizeQuestions };
}
if (typeof window !== "undefined") {
  window.anonymizeQuestionItem = anonymizeQuestionItem;
  window.anonymizeQuestions = anonymizeQuestions;
}