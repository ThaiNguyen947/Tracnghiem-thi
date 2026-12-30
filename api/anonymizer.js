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
  "Đấu giá viên", "Pháp lệnh", "Thành phố", "Phương án", "Công ty", "Công chứng",
  "Hiệp hội", "Liên đoàn", "Đoàn Luật sư", "Hội Công chứng viên"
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
  "Pháp", "Thừa", "Chấp", "Đấu", "Hiệp", "Sổ", "Bài", "Trưởng", "Phó", "Tổng", "Liên", "Đoàn", "Parkinson", "Alzheimer", "Đại", "Ngài", "Lãnh"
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
const PERSON_TITLE_PAT =
  "(?:(?:ông|Ông|bà|Bà|cụ|Cụ)(?:[ \t]+(?:nội|ngoại))?|anh|Anh|chị|Chị|cháu|Cháu|cô|Cô|chú|Chú|bác|Bác|" +
  "ngài|Ngài|công chứng viên|Công chứng viên|đấu giá viên|Đấu giá viên|luật sư|Luật sư|" +
  "thừa phát lại|Thừa phát lại|thừa hành viên|Thừa hành viên|chấp hành viên|Chấp hành viên|" +
  "kiểm sát viên|Kiểm sát viên|thẩm phán|Thẩm phán|bác sĩ|Bác sĩ|" +
  "phó trưởng văn phòng|Phó trưởng văn phòng|trưởng văn phòng|Trưởng văn phòng|trưởng phòng|Trưởng phòng|" +
  "phó tổng giám đốc|Phó tổng giám đốc|tổng giám đốc|Tổng giám đốc|phó giám đốc|Phó giám đốc|giám đốc|Giám đốc|" +
  "chủ tịch|Chủ tịch|thành viên|Thành viên|người tập sự|Người tập sự|" +
  "CCV|LS|TPL|THV|CHV|KSV|ĐGV|TGĐ|PGĐ|GĐ)";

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
    `${WB_L}(?:(?:ông|bà|cụ)(?:\\s+(?:nội|ngoại))?|anh|chị|cháu|cô|chú|bác|công chứng viên|ccv|luật sư|ls|đấu giá viên|đgv|thừa phát lại|tpl|thừa hành viên|thv|chấp hành viên|chv|kiểm sát viên|ksv|thẩm phán|bác sĩ|phó trưởng văn phòng|trưởng văn phòng|trưởng phòng|phó tổng giám đốc|tổng giám đốc|phó giám đốc|giám đốc|tgđ|pgđ|gđ|chủ tịch|thành viên|người tập sự|công ty|ngân hàng|văn phòng công chứng|vpcc|tỉnh|thành phố|nước)\\s+(\\p{Lu})${WB_R}`,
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

const SINGLE_TITLE_NAME_WHITELIST = new Set(["Chi", "An", "Bình", "Hòa", "Tín", "Lâm", "Sơn", "Hà", "Đức", "Anh"]);

function isValidProperName(name, allowTitledSingle = false) {
  if (!name) return false;
  const trimmed = name.trim();
  if (trimmed.length < 2) return false;
  const words = trimmed.split(/\s+/);
  if (words.length === 1 && words[0].length === 1) return false;
  if (STOP_FIRST_WORDS.has(words[0]) && !(allowTitledSingle && words.length === 1 && SINGLE_TITLE_NAME_WHITELIST.has(words[0]))) return false;
  for (const sp of STOP_PHRASES) {
    if (trimmed === sp || trimmed.startsWith(sp + " ")) return false;
  }
  return true;
}


// Bỏ trích dẫn số điểm/khoản/điều trong câu hỏi & đáp án (giữ nguyên tên Luật/Nghị định/Thông tư và giữ nguyên phần giải thích)
const LAW_DOC_HEAD = "(?:Bộ luật|Luật|Nghị định|Thông tư|Pháp lệnh|Nghị quyết|Quyết định|Hiến pháp|Điều lệ|Quy tắc)";
const CITATION_PREFIX =
  "(?:(?:điểm|Điểm)\\s+[a-zđ](?:\\s*(?:,|và|hoặc|đến|-)\\s*(?:điểm\\s+)?[a-zđ])*\\s*)?" +
  "(?:(?:khoản|Khoản)\\s+\\d+(?:\\s*(?:,|và|hoặc|đến|–|-)\\s*(?:khoản\\s+)?\\d+)*\\s*)?" +
  "(?:(?:điều|Điều)\\s+\\d+[a-z]?(?:\\s*(?:,|và|hoặc|đến|–|-)\\s*(?:điều|Điều)?\\s*\\d+[a-z]?)*)";

const RE_CITATION_BEFORE_LAW = new RegExp(
  `${WB_L}${CITATION_PREFIX}(?:\\s+của)?\\s+(?=${LAW_DOC_HEAD}${WB_R})`,
  "gu"
);

const RE_CITATION_PAREN = new RegExp(
  `\\s*\\(\\s*${CITATION_PREFIX}(?:\\s+(?:của\\s+)?${LAW_DOC_HEAD}[^)]*)?\\s*\\)`,
  "gu"
);

const RE_THEO_STANDALONE_CITATION = new RegExp(
  `${WB_L}(theo|Theo)\\s+${CITATION_PREFIX}${WB_R}(?!\\s+(?:của\\s+)?${LAW_DOC_HEAD})`,
  "gu"
);

const RE_TAI_STANDALONE_CITATION = new RegExp(
  `${WB_L}(tại|Tại|thuộc|Thuộc)\\s+${CITATION_PREFIX}${WB_R}(?!\\s+(?:của\\s+)?${LAW_DOC_HEAD})`,
  "gu"
);

const RE_BARE_STANDALONE_CITATION = new RegExp(
  `${WB_L}${CITATION_PREFIX}${WB_R}(?!\\s+(?:của\\s+)?${LAW_DOC_HEAD})`,
  "gu"
);

function shouldKeepCitations(item) {
  const q = (item.question || "").toLowerCase();
  if (/(?:điều nào|khoản nào|điểm nào|điều bao nhiêu|khoản mấy|chương nào|mục nào)/.test(q)) {
    return true;
  }
  const opts = [item.a, item.b, item.c, item.d].filter(Boolean);
  if (opts.length > 0 && opts.every(o => /^(?:điểm|khoản|điều|chương|mục)\s+/i.test(o.trim()) && o.trim().length < 45)) {
    return true;
  }
  return false;
}

function stripArticleCitations(text) {
  if (!text) return text;
  let out = text;

  // 1. Bỏ "Điểm ... Khoản ... Điều ... [của] Luật/Nghị định..." -> chỉ giữ lại tên Luật/Nghị định...
  out = out.replace(RE_CITATION_BEFORE_LAW, "");

  // 2. Bỏ trích dẫn trong ngoặc đơn như "(Khoản 1 Điều 52)"
  out = out.replace(RE_CITATION_PAREN, "");

  // 3. Bỏ "theo Điều 52" / "theo khoản 1 Điều 52" -> "theo quy định"
  out = out.replace(RE_THEO_STANDALONE_CITATION, "$1 quy định");

  // 4. Bỏ "tại Điều 52" / "thuộc khoản 1 Điều 621" -> "tại quy định pháp luật" / "thuộc quy định pháp luật"
  out = out.replace(RE_TAI_STANDALONE_CITATION, "$1 quy định pháp luật");

  // 5. Bỏ các cụm "Điều 52" đứng lẻ còn sót
  out = out.replace(RE_BARE_STANDALONE_CITATION, "quy định pháp luật");

  // Dọn khoảng trắng & lỗi lặp cụm "quy định"
  out = out.replace(/quy định pháp luật\s+quy định/gi, "quy định pháp luật");
  out = out.replace(/quy định\s+tại\s+quy định pháp luật/gi, "quy định pháp luật");
  out = out.replace(/(theo|Theo)\s+quy định\s+tại\s+(?=(?:Bộ luật|Luật|Nghị định|Thông tư|Pháp lệnh))/g, "$1 ");
  out = out.replace(/quy định\s+tại\s+(?=(?:Bộ luật|Luật|Nghị định|Thông tư|Pháp lệnh))/gi, "quy định của ");
  out = out.replace(/\s{2,}/g, " ").replace(/\s+([,.;:?])/g, "$1").trim();

  return out;
}

function anonymizeQuestionItem(item) {
  if (!item || typeof item !== "object") return item;
  const fields = ["question", "a", "b", "c", "d", "explanation"];
  const combined = fields.map((f) => item[f] || "").join(" ||| ");
  const usedLetters = getUsedSingleLetters(combined);

  const vpccMap = new Map();
  const bankMap = new Map();
  const companyMap = new Map();
  const companyAliases = new Set();
  const personMap = new Map();
  const bareSinglePersons = new Map();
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
    const titlePat = PERSON_TITLE_PAT;

    const NON_PERSON_FIRST_WORDS = new Set([
      "Nội", "Xác", "Quy", "Điều", "Khoản", "Điểm", "Luật", "Bộ", "Nghị", "Thông",
      "Giấy", "Hợp", "Văn", "Công", "Người", "Bên", "Chủ", "Trường", "Việc", "Phải",
      "Không", "Được", "Có", "Khi", "Trong", "Theo", "Tại", "Về", "Sau", "Trước",
      "Nếu", "Với", "Mọi", "Các", "Một", "Hai", "Ba", "Bốn", "Năm", "Sáu", "Tất",
      "Chỉ", "Cơ", "Tổ", "Pháp", "Thời", "Hình", "Mức", "Thủ", "Trình", "Năng",
      "Quyền", "Nghĩa", "Trách", "Hành", "Chữ", "Lời", "Bản", "Đơn", "Số", "Tổng",
      "Tài", "Tiền", "Đất", "Nhà", "Xe", "Di", "Thừa", "Kết", "Ly", "Đặt", "Mua",
      "Bán", "Tặng", "Chuyển", "Thế", "Cầm", "Bảo", "Ủy", "Thuê", "Mượn", "Vay",
      "Góp", "Ký", "Sửa", "Hủy", "Chấm", "Đình", "Tạm", "Từ", "Chấp", "Thu", "Phí",
      "Thù", "Thuế", "Phạt", "Xử", "Kiểm", "Thanh", "Giám", "Bồi", "Khiếu", "Tố",
      "Khởi", "Giải", "Cấp", "Đăng", "Lưu", "Chứng", "Sao", "Dịch", "Do", "Vì",
      "Tuy", "Hoặc", "Nhưng", "Nên", "Vẫn", "Cần", "Chưa", "Đã", "Đang", "Sẽ", "Đại", "Ngài", "Lãnh"
    ]);

    const reFullPerson = new RegExp(
      `${WB_L}(${titlePat})[ \\t]+(${CAP_WORD}(?:[ \\t]+${CAP_WORD}){1,3})${WB_R}`,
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

    // 4b. Họ tên đầy đủ 3–4 chữ không có danh xưng đứng trước (VD: "Võ Quốc Đạt", "Võ Mai Anh", "Võ Bảo Linh")
    const surnameAlt = [...VN_SURNAMES].sort((a, b) => b.length - a.length).map(escapeRegExp).join("|");
    const nonPersonBefore = "(?:tỉnh|Tỉnh|thành phố|Thành phố|TP\.?|quận|Quận|huyện|Huyện|phường|Phường|xã|Xã|đường|Đường|phố|Phố|ngân hàng|Ngân hàng|công ty|Công ty|văn phòng công chứng|Văn phòng công chứng|VPCC|phòng công chứng|Phòng công chứng)";
    const reBareFullVnPerson = new RegExp(
      `(?<!${nonPersonBefore}[ \t]+)${WB_L}((?:${surnameAlt})(?:[ \t]+${CAP_WORD}){2,3})${WB_R}`,
      "gu"
    );
    while ((m = reBareFullVnPerson.exec(combined)) !== null) {
      const rawName = m[1].trim();
      if (!isValidProperName(rawName)) continue;
      if (PROVINCES.includes(rawName)) continue;
      if (vpccMap.has(rawName) || companyMap.has(rawName) || bankMap.has(rawName) || companyAliases.has(rawName)) continue;
      if (!personMap.has(rawName)) personMap.set(rawName, pickLetter(PERSON_LETTERS, usedLetters));
    }

    const reShortPerson = new RegExp(
      `${WB_L}(${titlePat})[ \\t]+(${CAP_WORD})(?![ \\t]+\\p{Lu})${WB_R}`,
      "gu"
    );
    while ((m = reShortPerson.exec(combined)) !== null) {
      const shortName = m[2].trim();
      if (shortName.length <= 1) continue;
      if (NON_PERSON_FIRST_WORDS.has(shortName)) continue;
      if (!isValidProperName(shortName, true)) continue;
      if (PROVINCES.includes(shortName)) continue;
      if (companyAliases.has(shortName)) continue;
      const afterShort = combined.slice(m.index + m[0].length, m.index + m[0].length + 14).toLowerCase();
      if (/^[ \t]+(?:hội|đoàn|phòng|ban|bộ|sở|cục|vụ|viện|trường|điểm|mục|chương|điều|khoản|phần|bài|sổ|giải|dụng|ngưỡng|đẳng|pháp|luật|án|đồng|chức|nghiệp|hành|độ|sĩ|cục|nhánh|phí|trả|tiêu|sứ|biểu|diện|hội|lý|học|tướng)\b/.test(afterShort)) continue;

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

    // 4c. Tên đơn 1 chữ đứng trần không có danh xưng (VD: "Hòa bán nhà cho Tín... cho Hòa quyền... và Tín có quyền...")
    // Chỉ bắt khi xuất hiện GIỮA CÂU ngay sau giới từ/động từ hướng tới chủ thể người, không thuộc từ khóa pháp lý/địa danh/quốc gia
    const NON_BARE_SINGLE = new Set([
      "Việt", "Nam", "Bắc", "Trung", "Đông", "Tây", "Nhà", "Nước", "Tòa", "Viện",
      "Hội", "Đảng", "Quốc", "Pháp", "Luật", "Bộ", "Sở", "Phòng", "Ủy", "Cục",
      "Chi", "Ban", "Ngân", "Hàng", "Công", "Văn", "Giấy", "Hợp", "Điều", "Khoản",
      "Điểm", "Chương", "Mục", "Quy", "Nghị", "Thông", "Bản", "Án", "Đất", "Thừa",
      "Hôn", "Doanh", "Thương", "Dân", "Hình", "Hành", "Lao", "Thuế", "Phí", "Tài",
      "Tiền", "Tỉnh", "Thành", "Quận", "Huyện", "Phường", "Xã", "Thị", "Thôn", "Ấp",
      "Khu", "Phố", "Đường", "Số", "Ngày", "Tháng", "Năm", "Lần", "Đợt", "Đề",
      "Câu", "Phần", "Loại", "Mức", "Hạn", "Thời", "Trường", "Nội", "Xác", "Thống",
      "Nhất", "Cả", "Tất", "Mọi", "Các", "Những", "Bên", "Chủ", "Người",
      "Đức", "Mỹ", "Anh", "Nhật", "Hàn", "Nga", "Úc", "Thái", "Lào", "Ý", "Hoa", "Pháp", "Bỉ", "Ấn", "Trung", "Sing",
      "Tòa", "Viện", "Chính", "Phủ", "Cơ", "Tổ", "Chức", "Gia", "Đình", "Dự", "Án", "Nghị", "Công", "Đại", "Ngài", "Lãnh"
    ]);
    const BARE_PERSON_CUE = "(?:cho|của|với|và|cùng|giữa|bởi|từ|giao|bán|tặng|nhờ|thay|gửi|vay|mượn|thuê|đại diện|hỏi|báo|nhắn)";
    const reBareSingle = new RegExp(
      `(?<=\\p{Ll}[ \\t]+)${WB_L}(?:${BARE_PERSON_CUE})[ \t]+(${CAP_WORD})(?![ \\t]+\\p{Lu})${WB_R}`,
      "gu"
    );
    const bareCandidates = new Set();
    while ((m = reBareSingle.exec(combined)) !== null) {
      const cand = m[1].trim();
      if (cand.length < 2) continue;
      if (cand === cand.toUpperCase()) continue; // bỏ chữ viết tắt toàn hoa (UBND, CCV, TNHH...)
      if (NON_PERSON_FIRST_WORDS.has(cand) || STOP_FIRST_WORDS.has(cand) || NON_BARE_SINGLE.has(cand)) continue;
      if (!isValidProperName(cand)) continue;
      if (PROVINCES.includes(cand) || companyAliases.has(cand)) continue;
      // Tránh từ ghép thông dụng như "Hòa giải", "Tín dụng", "Tín ngưỡng", "Bình đẳng"
      const afterSlice = combined.slice(m.index + m[0].length, m.index + m[0].length + 12).toLowerCase();
      if (/^[ \t]+(?:hội|đoàn|phòng|ban|bộ|sở|cục|vụ|viện|trường|điểm|mục|chương|điều|khoản|phần|bài|sổ|giải|dụng|ngưỡng|đẳng|pháp|luật|án|đồng|chức|nghiệp|hành|độ|sĩ)\b/.test(afterSlice)) continue;

      let alreadyKnown = personMap.has(cand);
      if (!alreadyKnown) {
        for (const fullName of personMap.keys()) {
          const parts = fullName.split(/\s+/);
          if (parts[parts.length - 1] === cand || parts[0] === cand) {
            alreadyKnown = true;
            break;
          }
        }
      }
      if (!alreadyKnown) bareCandidates.add(cand);
    }

    // Sắp xếp theo vị trí xuất hiện đầu tiên trong câu để gán A, B, C đúng thứ tự tự nhiên
    const orderedBare = [...bareCandidates].sort((a, b) => {
      const ia = combined.search(new RegExp(`${WB_L}${escapeRegExp(a)}${WB_R}`, "u"));
      const ib = combined.search(new RegExp(`${WB_L}${escapeRegExp(b)}${WB_R}`, "u"));
      return ia - ib;
    });
    for (const name of orderedBare) {
      bareSinglePersons.set(name, pickLetter(PERSON_LETTERS, usedLetters));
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

  const keepCitations = shouldKeepCitations(item);
  if (
    vpccMap.size === 0 &&
    bankMap.size === 0 &&
    companyMap.size === 0 &&
    personMap.size === 0 &&
    bareSinglePersons.size === 0 &&
    locMap.size === 0
  ) {
    if (keepCitations) return item;
    const strippedOnly = { ...item };
    for (const f of ["question", "a", "b", "c", "d"]) {
      if (typeof item[f] === "string") {
        const res = stripArticleCitations(item[f]);
        strippedOnly[f] = res.length >= 6 ? res : item[f];
      }
    }
    return strippedOnly;
  }

  const shortTitlePat = PERSON_TITLE_PAT + "|(?:ong|Ong|ba|Ba|anh|Anh|chi|Chi|chau|Chau|co|Co|chu|Chu|bac|Bac|cu|Cu)(?:\\s+(?:nội|ngoại|noi|ngoai))?";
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
      const wordCount = fullName.split(/\s+/).length;
      if (wordCount >= 2) {
        const reFull = new RegExp(`${WB_L}${escapeRegExp(fullName)}${WB_R}`, "gu");
        out = out.replace(reFull, code);
      } else {
        // Tên 1 chữ: trước hết thay sau danh xưng (ông/bà/anh/chị/cháu/CCV...)
        const reTitledSingle = new RegExp(`${WB_L}(${shortTitlePat})[ \\t]+${escapeRegExp(fullName)}${WB_R}`, "gu");
        out = out.replace(reTitledSingle, `$1 ${code}`);
        // Khi tên 1 chữ đã được xác nhận là tên người trong cùng câu (có danh xưng như "Công chứng viên Tiến", "ông Nam"),
        // thay đồng bộ toàn bộ các vị trí đứng trần của tên đó (đầu câu, sau dấu phẩy, sau "nếu/để/cho...")
        // nhưng vẫn bảo vệ các cụm địa danh/từ ghép thông dụng (Việt Nam, miền Nam, Tiến hành, Tiến độ, Hòa giải, Tín dụng...)
        const reConfirmedBare = new RegExp(
          `${WB_L}${escapeRegExp(fullName)}${WB_R}(?![ \\t]+\\p{Lu})(?![ \\t]+(?:Nam|giải|dụng|ngưỡng|đẳng|pháp|luật|án|đồng|chức|nghiệp|hội|hành|độ|sĩ|bộ|cục|nhánh|phí|trả|tiêu)\\b)`,
          "gu"
        );
        out = out.replace(reConfirmedBare, (match, offset, fullStr) => {
          const before = fullStr.slice(Math.max(0, offset - 16), offset).toLowerCase();
          if (/(?:việt|miền|đông|tây|phía|người|tiếng|hiệp|liên|chủ tịch|phó chủ tịch|nước|quốc gia|đại sứ quán|lãnh sự quán)[ \t]+$/.test(before)) return match;
          return code;
        });
      }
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
            const reShort = new RegExp(`${WB_L}(${shortTitlePat})[ \\t]+${escapeRegExp(cand)}${WB_R}`, "gu");
            out = out.replace(reShort, `$1 ${code}`);
          }
        }
      }
    }

    for (const [bareName, code] of bareSinglePersons.entries()) {
      const reBareName = new RegExp(
        `${WB_L}${escapeRegExp(bareName)}${WB_R}(?![ \\t]+\\p{Lu})(?![ \\t]+(?:giải|dụng|ngưỡng|đẳng|sứ|biểu|diện|hội|lý|học|tướng|cục|nhánh)\\b)`,
        "gu"
      );
      out = out.replace(reBareName, (match, offset, fullStr) => {
        const before = fullStr.slice(Math.max(0, offset - 18), offset).toLowerCase();
        if (/(?:nước|quốc gia|đại sứ quán|lãnh sự quán)[ \t]+$/.test(before)) return match;
        return code;
      });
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
      let val = applyToText(item[f]);
      if (!keepCitations && f !== "explanation") {
        const stripped = stripArticleCitations(val);
        if (stripped.length >= 6) val = stripped;
      }
      newItem[f] = val;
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
