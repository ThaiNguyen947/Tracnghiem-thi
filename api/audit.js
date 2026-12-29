const DEFAULT_BRANCH = "main";
const BASE_DIR = "api/theo_chu_de";

const TOPIC_FILES = {
  cong_chung_p1: `${BASE_DIR}/01_cong_chung_phan1.json`,
  cong_chung_p2: `${BASE_DIR}/01_cong_chung_phan2.json`,
  quy_tac_dao_duc: `${BASE_DIR}/02_quy_tac_dao_duc.json`,
  dan_su_p1: `${BASE_DIR}/03_dan_su_phan1.json`,
  dan_su_p2: `${BASE_DIR}/03_dan_su_phan2.json`,
  dat_dai_nha_o_p1: `${BASE_DIR}/04_dat_dai_nha_o_phan1.json`,
  dat_dai_nha_o_p2: `${BASE_DIR}/04_dat_dai_nha_o_phan2.json`,
  hon_nhan_gia_dinh: `${BASE_DIR}/05_hon_nhan_gia_dinh.json`,
  doanh_nghiep_tm: `${BASE_DIR}/06_doanh_nghiep_thuong_mai.json`,
  chung_thuc_ho_tich: `${BASE_DIR}/07_chung_thuc_ho_tich.json`,
  phi_thue_xu_phat: `${BASE_DIR}/08_phi_thue_xu_phat.json`,
  khac_p1: `${BASE_DIR}/09_khac_phan1.json`,
  khac_p2: `${BASE_DIR}/09_khac_phan2.json`
};

// File luật mới dùng thêm làm nguồn đối chiếu (nếu tồn tại trong repo)
const EXTRA_SOURCE_FILES = {
  luat_moi_2025_2026: `${BASE_DIR}/luat_moi_2025-2026.json`
};

// Nhóm 1: Văn bản đã hết hiệu lực / bị thay thế -> đề xuất ẩn/bỏ khỏi đề (disabled: true)
const EXPIRED_RULES = [
  {
    id: "exp_lcc_2014",
    label: "Luật Công chứng 2014 (hết hiệu lực, thay bằng LCC 2024 & Luật 04/2026/QH16)",
    match: /(luật\s+công\s+chứng\s+(năm\s+)?2014|53\/2014\/qh13)/i,
    ignoreIf: /(luật\s+công\s+chứng\s+(năm\s+)?2024|46\/2024\/qh15|04\/2026\/qh16)/i
  },
  {
    id: "exp_nd_29_2015",
    label: "Nghị định 29/2015/NĐ-CP (hết hiệu lực, thay bằng NĐ 104/2025 & NĐ 413/2026)",
    match: /29\/2015\/nđ-cp/i,
    ignoreIf: /(104\/2025|413\/2026)/i
  },
  {
    id: "exp_tt_01_2021",
    label: "Thông tư 01/2021, 04/2015, 08/2023/TT-BTP (thay bằng TT 05/2025, 06/2025 & TT 17/2026)",
    match: /(01\/2021\/tt-btp|04\/2015\/tt-btp|08\/2023\/tt-btp)/i,
    ignoreIf: /(05\/2025\/tt-btp|06\/2025\/tt-btp|17\/2026\/tt-btp)/i
  },
  {
    id: "exp_nd_82_2020",
    label: "Nghị định 82/2020/NĐ-CP (hết hiệu lực, thay bằng NĐ 109/2026/NĐ-CP từ 18/05/2026)",
    match: /82\/2020\/nđ-cp/i,
    ignoreIf: /109\/2026/i
  },
  {
    id: "exp_ldd_2013",
    label: "Luật Đất đai 2013 (hết hiệu lực, thay bằng Luật Đất đai 2024)",
    match: /(luật\s+đất\s+đai\s+(năm\s+)?2013|45\/2013\/qh13)/i,
    ignoreIf: /(luật\s+đất\s+đai\s+(năm\s+)?2024|31\/2024\/qh15)/i
  },
  {
    id: "exp_lno_2014",
    label: "Luật Nhà ở 2014 (hết hiệu lực, thay bằng Luật Nhà ở 2023)",
    match: /(luật\s+nhà\s+ở\s+(năm\s+)?2014|65\/2014\/qh13)/i,
    ignoreIf: /(luật\s+nhà\s+ở\s+(năm\s+)?2023|27\/2023\/qh15)/i
  },
  {
    id: "exp_lkdbds_2014",
    label: "Luật Kinh doanh BĐS 2014 (hết hiệu lực, thay bằng Luật KDBĐS 2023)",
    match: /(luật\s+kinh\s+doanh\s+bất\s+động\s+sản\s+(năm\s+)?2014|66\/2014\/qh13)/i,
    ignoreIf: /(29\/2023\/qh15|kinh\s+doanh\s+bất\s+động\s+sản\s+(năm\s+)?2023)/i
  },
  {
    id: "exp_nd_01_2021",
    label: "Nghị định 01/2021/NĐ-CP (hết hiệu lực, thay bằng NĐ 168/2025/NĐ-CP)",
    match: /01\/2021\/nđ-cp/i,
    ignoreIf: /168\/2025/i
  }
];

// Nhóm 2 (chế độ auto): CHỈ bắt đúng Điều / Khoản / Điểm thực sự bị SĐBS
const AMENDED_RULES = [
  {
    id: "amd_lcc_2024",
    statuteName: "Luật Công chứng 2024",
    amendedBy: "Luật số 04/2026/QH16 (hiệu lực từ 01/01/2027)",
    statuteMatch: /(luật\s+công\s+chứng\s+(năm\s+)?2024|46\/2024\/qh15)/gi,
    ignoreIf: /(04\/2026\/qh16|luật\s+sửa\s+đổi.*luật\s+công\s+chứng|\[lưu\s+ý:.*04\/2026)/i,
    provisions: [
      { dieu: "2", khoan: ["1", "2"], desc: "khoản 1, 2 Điều 2" },
      { dieu: "3", desc: "Điều 3" },
      { dieu: "11", khoan: ["6"], desc: "khoản 6 Điều 11" },
      { dieu: "13", khoan: ["1"], desc: "khoản 1 Điều 13" },
      { dieu: "16", khoan: ["3"], desc: "khoản 3 Điều 16" },
      { dieu: "17", khoan: ["4"], desc: "khoản 4 Điều 17" },
      { dieu: "19", desc: "Điều 19" },
      { dieu: "20", khoan: ["2"], diem: ["a"], desc: "điểm a khoản 2 Điều 20" },
      { dieu: "20", khoan: ["4"], desc: "khoản 4 Điều 20" },
      { dieu: "21", khoan: ["1"], desc: "khoản 1 Điều 21" },
      { dieu: "23", khoan: ["1"], desc: "khoản 1 Điều 23" },
      { dieu: "24", khoan: ["2"], diem: ["d"], desc: "điểm d khoản 2 Điều 24" },
      { dieu: "26", khoan: ["1", "2"], desc: "khoản 1, 2 Điều 26" },
      { dieu: "29", khoan: ["1"], desc: "khoản 1 Điều 29" },
      { dieu: "41", khoan: ["1"], desc: "khoản 1 Điều 41" },
      { dieu: "42", khoan: ["1", "7"], desc: "khoản 1, 7 (bổ sung 7a) Điều 42" },
      { dieu: "43", khoan: ["3"], desc: "khoản 3 Điều 43" },
      { dieu: "44", desc: "Điều 44" },
      { dieu: "50", khoan: ["4"], desc: "khoản 4 Điều 50" },
      { dieu: "57", desc: "Điều 57" },
      { dieu: "66", desc: "Điều 66" },
      { dieu: "68", khoan: ["3", "5"], desc: "khoản 3, 5 Điều 68" }
    ]
  },
  {
    id: "amd_nd_104_2025",
    statuteName: "Nghị định 104/2025/NĐ-CP",
    amendedBy: "Nghị định 413/2026/NĐ-CP (hiệu lực từ 01/01/2027)",
    statuteMatch: /104\/2025\/nđ-cp/gi,
    ignoreIf: /(413\/2026|\[lưu\s+ý:.*413\/2026)/i,
    provisions: [
      { dieu: "4", desc: "Điều 4 (bổ nhiệm CCV)" },
      { dieu: "5", desc: "Điều 5 (miễn nhiệm CCV)" },
      { dieu: "6", desc: "Điều 6 (bổ nhiệm lại CCV)" },
      { dieu: "7", desc: "Điều 7" },
      { dieu: "9", desc: "Điều 9 (bổ sung khoản 2a chi phí chuyển đổi PCC)" },
      { dieu: "10", desc: "Điều 10 (chuyển đổi PCC)" },
      { dieu: "43", khoan: ["1"], diem: ["đ"], desc: "điểm đ khoản 1 Điều 43 (bổ sung trường hợp công chứng ngoài trụ sở)" },
      { dieu: "43", khoan: ["3", "4"], desc: "khoản 3, 4 Điều 43 (bổ sung quy định công chứng ngoài trụ sở)" },
      { dieu: "45", khoan: ["3"], diem: ["b"], desc: "điểm b khoản 3 Điều 45 (công bố di chúc)" },
      { dieu: "46", khoan: ["5"], desc: "khoản 5 Điều 46 (ảnh chụp ký văn bản công chứng)" },
      { dieu: "48", desc: "Điều 48 (công chứng điện tử)" },
      { dieu: "49", desc: "Điều 49 (công chứng điện tử)" },
      { dieu: "50", desc: "Điều 50 (chuyển đổi văn bản công chứng giấy/điện tử)" },
      { dieu: "51", desc: "Điều 51 (nền tảng công chứng điện tử)" }
    ]
  },
  {
    id: "amd_tt_05_2025",
    statuteName: "Thông tư 05/2025/TT-BTP",
    amendedBy: "Thông tư 17/2026/TT-BTP (hiệu lực từ 01/01/2027)",
    statuteMatch: /05\/2025\/tt-btp/gi,
    ignoreIf: /(17\/2026\/tt-btp|\[lưu\s+ý:.*17\/2026)/i,
    provisions: [
      { dieu: "4", khoan: ["2", "3"], desc: "khoản 2, 3 Điều 4" },
      { dieu: "6", khoan: ["3"], desc: "khoản 3 Điều 6" },
      { dieu: "20", desc: "Điều 20 (sổ công chứng & cấu trúc số công chứng CCGD/CCGDĐT)" },
      { dieu: "21", desc: "Điều 21 (lập, quản lý, sử dụng sổ điện tử)" },
      { dieu: "23", desc: "Điều 23 (kiểm tra chấp hành pháp luật công chứng)" },
      { dieu: "24", khoan: ["1", "2", "3", "4"], desc: "khoản 1, 2, 3, 4 Điều 24" }
    ],
    extraMatch: /tp-cc-3[345]\b/i,
    extraDesc: "Mẫu TP-CC-33/34/35"
  },
  {
    id: "amd_tt_06_2025",
    statuteName: "Thông tư 06/2025/TT-BTP",
    amendedBy: "Thông tư 17/2026/TT-BTP (hiệu lực từ 01/01/2027)",
    statuteMatch: /06\/2025\/tt-btp/gi,
    ignoreIf: /(17\/2026\/tt-btp|\[lưu\s+ý:.*17\/2026)/i,
    provisions: [
      { dieu: "15", khoan: ["2"], desc: "khoản 2 Điều 15" },
      { dieu: "19", khoan: ["3"], desc: "khoản 3 Điều 19" },
      { dieu: "20", khoan: ["1", "5", "6", "9"], desc: "khoản 1, 5, 6, 9 Điều 20" },
      { dieu: "21", khoan: ["1"], diem: ["d", "đ"], desc: "điểm d, đ khoản 1 Điều 21" },
      { dieu: "23", khoan: ["2"], diem: ["d", "đ"], desc: "điểm d, đ khoản 2 Điều 23" },
      { dieu: "24", khoan: ["2", "3"], desc: "khoản 2, 3 Điều 24" },
      { dieu: "29", desc: "Điều 29 (bộ câu hỏi & đề kiểm tra trắc nghiệm)" },
      { dieu: "30", desc: "Điều 30 (điều kiện đạt yêu cầu kỳ kiểm tra)" },
      { dieu: "31", desc: "Điều 31 (quản lý kết quả kiểm tra)" },
      { dieu: "38", khoan: ["5"], desc: "khoản 5 (bổ sung 5a) Điều 38" }
    ]
  },
  {
    id: "amd_blhs_360",
    statuteName: "Bộ luật Hình sự 2015",
    amendedBy: "Điều 352 Bộ luật Hình sự 2026 (hiệu lực từ 01/03/2027, nâng ngưỡng thiệt hại khoản 1 lên 200 triệu đến dưới 01 tỷ đồng)",
    statuteMatch: /(bộ\s+luật\s+hình\s+sự(\s+(năm\s+)?2015)?|\bblhs\b)/gi,
    ignoreIf: /(điều\s+352|hình\s+sự\s+2026|\[lưu\s+ý:.*352)/i,
    provisions: [
      { dieu: "360", desc: "Điều 360" }
    ]
  },
  {
    id: "amd_nd_23_2015",
    statuteName: "Nghị định 23/2015/NĐ-CP",
    amendedBy: "Nghị định 07/2025/NĐ-CP và Nghị định 280/2025/NĐ-CP (hiệu lực từ 01/11/2025)",
    statuteMatch: /23\/2015\/nđ-cp/gi,
    ignoreIf: /(280\/2025|\[lưu\s+ý:.*280\/2025)/i,
    provisions: [
      { dieu: "2", khoan: ["2", "3", "4", "9"], desc: "khoản 2, 3, 4, 9 Điều 2" },
      { dieu: "5", desc: "Điều 5 (thẩm quyền, trách nhiệm chứng thực)" },
      { dieu: "6", desc: "Điều 6" },
      { dieu: "9", desc: "Điều 9" },
      { dieu: "16", desc: "Điều 16" },
      { dieu: "17", desc: "Điều 17" },
      { dieu: "19", desc: "Điều 19" },
      { dieu: "20", desc: "Điều 20" },
      { dieu: "24", desc: "Điều 24" },
      { dieu: "27", desc: "Điều 27" },
      { dieu: "28", desc: "Điều 28" },
      { dieu: "31", desc: "Điều 31" },
      { dieu: "36", desc: "Điều 36" },
      { dieu: "42", desc: "Điều 42" },
      { dieu: "43", desc: "Điều 43" },
      { dieu: "44", desc: "Điều 44" }
    ]
  },
  {
    id: "amd_nd_168_2025",
    statuteName: "Nghị định 168/2025/NĐ-CP",
    amendedBy: "Nghị định 296/2026/NĐ-CP (VBHN 29/2026/VBHN-NĐ-BTC)",
    statuteMatch: /168\/2025\/nđ-cp/gi,
    ignoreIf: /(296\/2026|\[lưu\s+ý:.*296\/2026)/i,
    provisions: [
      { dieu: "4", khoan: ["1", "7", "8"], desc: "khoản 1 (bổ sung khoản 7, 8) Điều 4" },
      { dieu: "12", khoan: ["5"], desc: "khoản 5 Điều 12" },
      { dieu: "17", desc: "Điều 17 (chủ sở hữu hưởng lợi)" },
      { dieu: "18", desc: "Điều 18 (kê khai chủ sở hữu hưởng lợi)" },
      { dieu: "20", khoan: ["2"], desc: "khoản 2 Điều 20" },
      { dieu: "21", khoan: ["8a"], desc: "bổ sung khoản 8a Điều 21" },
      { dieu: "24", khoan: ["6"], desc: "bổ sung khoản 6 Điều 24" },
      { dieu: "38", khoan: ["1"], desc: "khoản 1 Điều 38" },
      { dieu: "38", khoan: ["2"], diem: ["a", "d"], desc: "điểm a, d khoản 2 Điều 38" },
      { dieu: "39", desc: "Điều 39 (đăng ký doanh nghiệp qua mạng)" },
      { dieu: "51", khoan: ["1"], diem: ["c"], desc: "điểm c khoản 1 Điều 51" },
      { dieu: "60", khoan: ["1", "7", "8"], desc: "khoản 1 (bổ sung khoản 7, 8) Điều 60" },
      { dieu: "60", khoan: ["2"], diem: ["a"], desc: "điểm a khoản 2 Điều 60" }
    ]
  }
];

// Danh mục chuẩn hóa tên văn bản để đối chiếu chéo giữa các câu trong chính bộ đề
const CANONICAL_STATUTES = [
  { key: "LCC_2024", name: "Luật Công chứng 2024", re: /(luật\s+công\s+chứng\s+(năm\s+)?2024|46\/2024\/qh15)/i },
  { key: "ND_104_2025", name: "Nghị định 104/2025/NĐ-CP", re: /104\/2025\/nđ-cp/i },
  { key: "TT_05_2025", name: "Thông tư 05/2025/TT-BTP", re: /05\/2025\/tt-btp/i },
  { key: "TT_06_2025", name: "Thông tư 06/2025/TT-BTP", re: /06\/2025\/tt-btp/i },
  { key: "ND_23_2015", name: "Nghị định 23/2015/NĐ-CP", re: /23\/2015\/nđ-cp/i },
  { key: "ND_168_2025", name: "Nghị định 168/2025/NĐ-CP", re: /168\/2025\/nđ-cp/i },
  { key: "LDD_2024", name: "Luật Đất đai 2024", re: /(luật\s+đất\s+đai\s+(năm\s+)?2024|31\/2024\/qh15)/i },
  { key: "LNO_2023", name: "Luật Nhà ở 2023", re: /(luật\s+nhà\s+ở\s+(năm\s+)?2023|27\/2023\/qh15)/i },
  { key: "LKDBDS_2023", name: "Luật Kinh doanh BĐS 2023", re: /(luật\s+kinh\s+doanh\s+bất\s+động\s+sản\s+(năm\s+)?2023|29\/2023\/qh15)/i },
  { key: "LDN_2020", name: "Luật Doanh nghiệp 2020", re: /(luật\s+doanh\s+nghiệp(\s+(năm\s+)?2020)?|59\/2020\/qh14)/i },
  { key: "BLDS_2015", name: "Bộ luật Dân sự 2015", re: /(bộ\s+luật\s+dân\s+sự(\s+(năm\s+)?2015)?|\bblds\b)/i },
  { key: "BLHS_2015", name: "Bộ luật Hình sự 2015", re: /(bộ\s+luật\s+hình\s+sự(\s+(năm\s+)?2015)?|\bblhs\b)/i },
  { key: "LHNGD_2014", name: "Luật Hôn nhân và gia đình 2014", re: /(luật\s+hôn\s+nhân\s+và\s+gia\s+đình|52\/2014\/qh13)/i }
];

const AMENDMENT_MARKER_RE = /(sửa\s+đổi,\s*bổ\s+sung|được\s+sửa\s+đổi|sửa\s+đổi\s+bởi|bổ\s+sung\s+bởi|bổ\s+sung\s+theo|04\/2026\/qh16|413\/2026\/nđ-cp|17\/2026\/tt-btp|280\/2025\/nđ-cp|296\/2026\/nđ-cp|109\/2026\/nđ-cp|76\/2025\/qh15|hình\s+sự\s+2026)/i;

// Tách các câu/mệnh đề có chứa tên văn bản để tránh bắt nhầm Điều của luật khác trong cùng câu hỏi
function getStatuteWindows(text, statuteRegex) {
  const segments = text.split(/(?<=[.;\n])|\n+/);
  const windows = [];
  for (const seg of segments) {
    statuteRegex.lastIndex = 0;
    if (statuteRegex.test(seg)) windows.push(seg);
  }
  return windows;
}

// Trích các số khoản đứng ngay trước "Điều X"
function extractCitedKhoans(prefix) {
  const cleaned = prefix.replace(/^.*(?:điều\s+\d+[a-z]?|[.;:])/i, "");
  const khoanBlock = cleaned.match(/khoản\s+([0-9a-z,\s–—\-và]+)/i);
  if (!khoanBlock) return [];
  const raw = khoanBlock[1];
  const result = new Set();

  const rangeRe = /(\d+)\s*[–—-]\s*(\d+)/g;
  let rm;
  while ((rm = rangeRe.exec(raw)) !== null) {
    const a = Number(rm[1]);
    const b = Number(rm[2]);
    if (b >= a && b - a <= 10) {
      for (let n = a; n <= b; n++) result.add(String(n));
    }
  }
  const numRe = /\b(\d+[a-z]?)\b/gi;
  let nm;
  while ((nm = numRe.exec(raw)) !== null) {
    result.add(nm[1].toLowerCase());
  }
  return [...result];
}

// Trích các chữ cái điểm đứng ngay trước "khoản ... Điều X"
function extractCitedDiems(prefix) {
  const cleaned = prefix.replace(/^.*(?:điều\s+\d+[a-z]?|[.;:])/i, "");
  const diemBlock = cleaned.match(/điểm\s+([a-zđ,\s]+?)(?=\s+khoản|\s+điều|$)/i);
  if (!diemBlock) return [];
  const raw = diemBlock[1].toLowerCase().replace(/\bvà\b/g, " ");
  const matches = raw.match(/[a-zđ]/g) || [];
  return [...new Set(matches)];
}

// Rút trích toàn bộ dẫn chiếu (văn bản + Điều + khoản + điểm) trong 1 câu hỏi
function extractCitationsFromText(fullText) {
  const citations = [];
  const segments = fullText.split(/(?<=[.;\n])|\n+/);

  for (const seg of segments) {
    const statutesInSeg = [];
    for (const st of CANONICAL_STATUTES) {
      if (st.re.test(seg)) statutesInSeg.push(st);
    }
    const genericRe = /\b(\d{1,3}\/20\d{2}\/(?:qh\d+|nđ-cp|tt-[a-zđ]+))\b/gi;
    let gm;
    while ((gm = genericRe.exec(seg)) !== null) {
      const code = gm[1].toUpperCase();
      if (!statutesInSeg.some(s => s.name.toUpperCase().includes(code))) {
        statutesInSeg.push({ key: `CODE_${code}`, name: code });
      }
    }
    if (statutesInSeg.length === 0) continue;

    const amendedByMatch = seg.match(/(?:sửa\s+đổi|bổ\s+sung)[^.;\n]{0,45}?(?:luật|nghị\s+định|thông\s+tư)[^.;\n]{0,35}?\d{1,3}\/20\d{2}\/[a-zđ0-9-]+/i);
    const amendingRef = amendedByMatch ? amendedByMatch[0].trim() : "";

    const dieuRe = /điều\s+(\d+[a-z]?)(?![0-9a-z])/gi;
    let m;
    while ((m = dieuRe.exec(seg)) !== null) {
      const dieu = m[1].toLowerCase();
      const prefix = seg.slice(Math.max(0, m.index - 70), m.index);
      const khoans = extractCitedKhoans(prefix);
      const diems = extractCitedDiems(prefix);

      let targetStatute = statutesInSeg[0];
      const afterText = seg.slice(m.index);
      let bestPos = Infinity;
      for (const st of statutesInSeg) {
        const pos = st.re ? afterText.search(st.re) : afterText.toUpperCase().indexOf(st.name.toUpperCase());
        if (pos >= 0 && pos < bestPos) {
          bestPos = pos;
          targetStatute = st;
        }
      }

      citations.push({
        statuteKey: targetStatute.key,
        statuteName: targetStatute.name,
        dieu,
        khoans,
        diems,
        amendingRef
      });
    }
  }
  return citations;
}

function formatCitationLabel(c) {
  const parts = [];
  if (c.diems && c.diems.length) parts.push(`điểm ${c.diems.join(", ")}`);
  if (c.khoans && c.khoans.length) parts.push(`khoản ${c.khoans.join(", ")}`);
  parts.push(`Điều ${c.dieu}`);
  return `${parts.join(" ")} ${c.statuteName}`;
}

// Đối chiếu 2 trích dẫn cùng văn bản & cùng Điều xem có trùng khoản/điểm hay không
function isCitationOverlap(oldCite, newCite) {
  if (oldCite.statuteKey !== newCite.statuteKey || oldCite.dieu !== newCite.dieu) return false;
  if (newCite.khoans.length > 0 && oldCite.khoans.length > 0) {
    if (!oldCite.khoans.some(k => newCite.khoans.includes(k))) return false;
  }
  if (newCite.diems.length > 0 && oldCite.diems.length > 0) {
    if (!oldCite.diems.some(d => newCite.diems.includes(d))) return false;
  }
  return true;
}

// Kiểm tra ở chế độ auto (dựa trên danh sách điều khoản SĐBS chuẩn)
function findMatchedProvisions(fullText, rule) {
  if (rule.ignoreIf && rule.ignoreIf.test(fullText)) return [];
  const windows = getStatuteWindows(fullText, rule.statuteMatch);
  if (windows.length === 0) return [];

  const matched = [];
  for (const win of windows) {
    if (rule.extraMatch && rule.extraMatch.test(win)) {
      if (!matched.includes(rule.extraDesc)) matched.push(rule.extraDesc);
    }

    for (const prov of rule.provisions) {
      const dieuRe = new RegExp(`điều\\s+${prov.dieu}(?![0-9a-z])`, "gi");
      let m;
      while ((m = dieuRe.exec(win)) !== null) {
        const prefix = win.slice(Math.max(0, m.index - 70), m.index);

        if (prov.khoan && prov.khoan.length > 0) {
          const citedKhoans = extractCitedKhoans(prefix);
          if (citedKhoans.length > 0) {
            const hasKhoanHit = citedKhoans.some(k => prov.khoan.includes(k));
            if (!hasKhoanHit) continue;
          }
        }

        if (prov.diem && prov.diem.length > 0) {
          const citedDiems = extractCitedDiems(prefix);
          if (citedDiems.length > 0) {
            const hasDiemHit = citedDiems.some(d => prov.diem.includes(d));
            if (!hasDiemHit) continue;
          }
        }

        if (!matched.includes(prov.desc)) matched.push(prov.desc);
        break;
      }
    }
  }
  return matched;
}

async function ghFetch(url, token, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`GitHub API HTTP ${res.status}: ${errText}`);
  }
  return res.json();
}

async function loadFiles(apiBase, branch, token, fileKeys, optionalMap = {}) {
  const fileData = {};
  await Promise.all(
    fileKeys.map(async (key) => {
      const path = TOPIC_FILES[key] || optionalMap[key];
      if (!path) return;
      try {
        const resMeta = await ghFetch(`${apiBase}/contents/${path}?ref=${encodeURIComponent(branch)}`, token);
        const rawJson = resMeta.content
          ? Buffer.from(resMeta.content, "base64").toString("utf8")
          : await (await fetch(resMeta.download_url, { headers: { Authorization: `Bearer ${token}` } })).text();
        const arr = JSON.parse(rawJson);
        if (Array.isArray(arr)) fileData[key] = arr;
      } catch (e) {
        if (!optionalMap[key]) throw e;
      }
    })
  );
  return fileData;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const {
      username,
      password,
      action = "scan",
      targetFile = "ALL",
      mode = "cross",
      customKeyword = "",
      customNote = "",
      includeDisabled = false,
      operations = []
    } = req.body || {};

    const adminUser = process.env.ADMIN_USERNAME || "mainguyen";
    const adminPass = process.env.ADMIN_PASSWORD || "1234";
    if (username !== adminUser || password !== adminPass) {
      return res.status(401).json({ error: "Chỉ admin mới có quyền rà soát bộ đề!" });
    }

    const token = process.env.GITHUB_TOKEN;
    const repo = process.env.GITHUB_REPO;
    const branch = process.env.GITHUB_BRANCH || DEFAULT_BRANCH;
    if (!token || !repo) {
      return res.status(500).json({ error: "Thiếu biến môi trường GITHUB_TOKEN hoặc GITHUB_REPO trên Vercel!" });
    }

    const apiBase = `https://api.github.com/repos/${repo}`;

    // ==================== ACTION 1: SCAN (CHỈ ĐỌC, KHÔNG SỬA GITHUB) ====================
    if (action === "scan") {
      const keysToScan = targetFile === "ALL"
        ? Object.keys(TOPIC_FILES)
        : (TOPIC_FILES[targetFile] ? [targetFile] : []);
      if (keysToScan.length === 0) {
        return res.status(400).json({ error: "Chuyên đề được chọn không hợp lệ!" });
      }

      const keysToLoad = mode === "cross"
        ? [...new Set([...Object.keys(TOPIC_FILES), ...Object.keys(EXTRA_SOURCE_FILES)])]
        : keysToScan;

      const fileData = await loadFiles(apiBase, branch, token, keysToLoad, EXTRA_SOURCE_FILES);
      const expiredMatches = [];
      const amendedMatches = [];
      let totalScanned = 0;
      let totalDisabledExisting = 0;

      // Tự học danh sách điểm/khoản/điều có ghi sửa đổi từ chính các câu luật mới trong bộ đề
      const learnedMap = new Map();
      let learnedSourceCount = 0;

      if (mode === "cross") {
        for (const [srcKey, arr] of Object.entries(fileData)) {
          if (!Array.isArray(arr)) continue;
          for (let i = 0; i < arr.length; i++) {
            const it = arr[i];
            if (!it || typeof it !== "object" || it.disabled) continue;
            const expText = (it.explanation || "").toString();
            if (/^\[lưu\s+ý:/i.test(expText.trim())) continue;

            const txt = `${it.question || ""}\n${expText}`;
            const isAmendedSource = (srcKey in EXTRA_SOURCE_FILES) || AMENDMENT_MARKER_RE.test(txt);
            if (!isAmendedSource) continue;

            const cites = extractCitationsFromText(txt);
            if (cites.length === 0) continue;
            learnedSourceCount++;

            for (const c of cites) {
              const mapKey = `${c.statuteKey}|d${c.dieu}`;
              if (!learnedMap.has(mapKey)) learnedMap.set(mapKey, []);
              learnedMap.get(mapKey).push({
                ...c,
                sourceRef: `${srcKey} #${i + 1}`,
                citeLabel: formatCitationLabel(c)
              });
            }
          }
        }
      }

      const kw = (customKeyword || "").trim().toLowerCase();

      for (const key of keysToScan) {
        const arr = fileData[key];
        if (!Array.isArray(arr)) continue;

        for (let idx = 0; idx < arr.length; idx++) {
          const item = arr[idx];
          if (!item || typeof item !== "object") continue;
          totalScanned++;
          if (item.disabled) {
            totalDisabledExisting++;
            if (!includeDisabled) continue;
          }

          const fullText = `${item.question || ""}\n${item.a || ""}\n${item.b || ""}\n${item.c || ""}\n${item.d || ""}\n${item.explanation || ""}`;

          if (mode === "custom") {
            if (!kw) return res.status(400).json({ error: "Vui lòng nhập từ khóa hoặc điều luật cần lọc!" });
            if (fullText.toLowerCase().includes(kw)) {
              const noteText = (customNote || "").trim() || `[LƯU Ý: Câu này đang dẫn nội dung liên quan "${customKeyword.trim()}" cần đối chiếu quy định mới.]`;
              amendedMatches.push({
                file: key,
                index: idx,
                disabled: !!item.disabled,
                ruleId: "custom",
                ruleLabel: `Khớp từ khóa "${customKeyword.trim()}"`,
                question: item.question || "",
                answer: (item.answer || "").toUpperCase(),
                explanation: item.explanation || "",
                suggestedNote: noteText
              });
            }
            continue;
          }

          // Luôn kiểm tra văn bản hết hiệu lực trước
          let matchedExpired = false;
          for (const r of EXPIRED_RULES) {
            if (r.match.test(fullText) && !(r.ignoreIf && r.ignoreIf.test(fullText))) {
              expiredMatches.push({
                file: key,
                index: idx,
                disabled: !!item.disabled,
                ruleId: r.id,
                ruleLabel: r.label,
                question: item.question || "",
                answer: (item.answer || "").toUpperCase(),
                explanation: item.explanation || ""
              });
              matchedExpired = true;
              break;
            }
          }
          if (matchedExpired) continue;

          // ===== CHẾ ĐỘ CROSS: ĐỐI CHIẾU CHÉO TỪ CHÍNH CÂU CÓ SỬA ĐỔI TRONG BỘ ĐỀ =====
          if (mode === "cross") {
            const expText = (item.explanation || "").toString();
            if (/\[lưu\s+ý:/i.test(expText) || AMENDMENT_MARKER_RE.test(fullText)) continue;

            const oldCites = extractCitationsFromText(fullText);
            if (oldCites.length === 0) continue;

            const hitDescs = [];
            const hitNotes = [];

            for (const oc of oldCites) {
              const mapKey = `${oc.statuteKey}|d${oc.dieu}`;
              const candidates = learnedMap.get(mapKey);
              if (!candidates) continue;

              const matchedSrc = candidates.find(nc =>
                nc.sourceRef !== `${key} #${idx + 1}` && isCitationOverlap(oc, nc)
              );
              if (!matchedSrc) continue;

              const oldLabel = formatCitationLabel(oc);
              const desc = `${oldLabel} (trùng câu mới: ${matchedSrc.sourceRef})`;
              if (!hitDescs.includes(desc)) {
                hitDescs.push(desc);
                const refSuffix = matchedSrc.amendingRef
                  ? ` (${matchedSrc.amendingRef})`
                  : ` (đã có câu cập nhật mới tại ${matchedSrc.sourceRef})`;
                hitNotes.push(`[LƯU Ý: Câu này đang dẫn ${oldLabel} chưa ghi nhận sửa đổi${refSuffix}. Cần đối chiếu quy định mới.]`);
              }
            }

            if (hitDescs.length > 0) {
              amendedMatches.push({
                file: key,
                index: idx,
                disabled: !!item.disabled,
                ruleId: "cross_bank",
                ruleLabel: hitDescs.join(" | "),
                question: item.question || "",
                answer: (item.answer || "").toUpperCase(),
                explanation: item.explanation || "",
                suggestedNote: hitNotes.join("\n")
              });
            }
            continue;
          }

          // ===== CHẾ ĐỘ AUTO: LỌC THEO DANH SÁCH ĐIỀU KHOẢN SĐBS MỐC QUÝ 1/2027 =====
          const hitLabels = [];
          const hitNotes = [];
          const hitIds = [];

          for (const r of AMENDED_RULES) {
            const matchedProvs = findMatchedProvisions(fullText, r);
            if (matchedProvs.length > 0) {
              const provList = matchedProvs.join("; ");
              hitIds.push(r.id);
              hitLabels.push(`${r.statuteName}: ${provList}`);
              hitNotes.push(`[LƯU Ý: Câu này đang dẫn ${provList} ${r.statuteName} — quy định này đã được sửa đổi, bổ sung bởi ${r.amendedBy}.]`);
            }
          }

          if (hitIds.length > 0) {
            amendedMatches.push({
              file: key,
              index: idx,
              disabled: !!item.disabled,
              ruleId: hitIds.join("+"),
              ruleLabel: hitLabels.join(" | "),
              question: item.question || "",
              answer: (item.answer || "").toUpperCase(),
              explanation: item.explanation || "",
              suggestedNote: hitNotes.join("\n")
            });
          }
        }
      }

      return res.status(200).json({
        action: "scan",
        mode,
        learnedSourceCount,
        learnedProvisionCount: learnedMap.size,
        totalScanned,
        totalDisabledExisting,
        expiredCount: expiredMatches.length,
        amendedCount: amendedMatches.length,
        expiredMatches,
        amendedMatches
      });
    }

    // ==================== ACTION 2: APPLY (CHỈ SỬA CÁC CÂU ADMIN ĐÃ TICK) ====================
    if (action === "apply") {
      if (!Array.isArray(operations) || operations.length === 0) {
        return res.status(400).json({ error: "Bạn chưa chọn câu hỏi nào để cập nhật!" });
      }

      const affectedKeys = [...new Set(operations.map(o => o.file).filter(k => TOPIC_FILES[k]))];
      if (affectedKeys.length === 0) {
        return res.status(400).json({ error: "Không có file chuyên đề hợp lệ trong danh sách cập nhật!" });
      }

      const refData = await ghFetch(`${apiBase}/git/ref/heads/${encodeURIComponent(branch)}`, token);
      const latestCommitSha = refData.object.sha;
      const commitData = await ghFetch(`${apiBase}/git/commits/${latestCommitSha}`, token);
      const baseTreeSha = commitData.tree.sha;

      const fileData = await loadFiles(apiBase, branch, token, affectedKeys);
      const touchedFiles = new Set();
      let disabledCount = 0;
      let restoredCount = 0;
      let annotatedCount = 0;

      for (const op of operations) {
        const arr = fileData[op.file];
        if (!arr || typeof op.index !== "number" || op.index < 0 || op.index >= arr.length) continue;
        const item = arr[op.index];
        if (!item) continue;

        if (op.op === "disable") {
          if (!item.disabled) {
            item.disabled = true;
            if (op.reason) item.disabledReason = String(op.reason).trim();
            disabledCount++;
            touchedFiles.add(op.file);
          }
        } else if (op.op === "restore") {
          if (item.disabled) {
            delete item.disabled;
            delete item.disabledReason;
            restoredCount++;
            touchedFiles.add(op.file);
          }
        } else if (op.op === "annotate") {
          const note = (op.note || "").toString().trim();
          if (!note) continue;
          const curExp = (item.explanation || "").toString().trim();
          if (!curExp.includes(note)) {
            item.explanation = curExp ? `${note}\n\n${curExp}` : note;
            annotatedCount++;
            touchedFiles.add(op.file);
          }
        }
      }

      if (touchedFiles.size === 0) {
        return res.status(200).json({
          action: "apply",
          changed: false,
          disabledCount: 0,
          restoredCount: 0,
          annotatedCount: 0,
          message: "Không có thay đổi mới nào cần commit."
        });
      }

      const treeItems = [];
      for (const key of touchedFiles) {
        const content = JSON.stringify(fileData[key], null, 2);
        const blob = await ghFetch(`${apiBase}/git/blobs`, token, {
          method: "POST",
          body: JSON.stringify({ content, encoding: "utf-8" })
        });
        treeItems.push({
          path: TOPIC_FILES[key],
          mode: "100644",
          type: "blob",
          sha: blob.sha
        });
      }

      const newTree = await ghFetch(`${apiBase}/git/trees`, token, {
        method: "POST",
        body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems })
      });

      const parts = [];
      if (disabledCount) parts.push(`ẩn ${disabledCount} câu hết hiệu lực`);
      if (annotatedCount) parts.push(`ghi chú ${annotatedCount} câu SĐBS`);
      if (restoredCount) parts.push(`khôi phục ${restoredCount} câu`);

      const newCommit = await ghFetch(`${apiBase}/git/commits`, token, {
        method: "POST",
        body: JSON.stringify({
          message: `Rà soát luật: ${parts.join(", ")}`,
          tree: newTree.sha,
          parents: [latestCommitSha]
        })
      });

      await ghFetch(`${apiBase}/git/refs/heads/${encodeURIComponent(branch)}`, token, {
        method: "PATCH",
        body: JSON.stringify({ sha: newCommit.sha })
      });

      return res.status(200).json({
        action: "apply",
        changed: true,
        disabledCount,
        restoredCount,
        annotatedCount,
        filesUpdated: [...touchedFiles],
        commitSha: newCommit.sha,
        commitUrl: `https://github.com/${repo}/commit/${newCommit.sha}`
      });
    }

    return res.status(400).json({ error: "Action không hợp lệ (chỉ hỗ trợ scan hoặc apply)." });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
