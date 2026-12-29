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

// Nhóm 2 (danh sách gốc chính xác từng điểm/khoản/Điều thực sự bị SĐBS mốc Quý 1/2027)
// Dùng làm chuẩn kiểm chứng cho cả chế độ auto và chế độ cross để KHÔNG BAO GIỜ bắt nhầm khoản không sửa
const AMENDED_RULES = [
  {
    id: "amd_lcc_2024",
    statuteKey: "LCC_2024",
    statuteName: "Luật Công chứng 2024",
    amendedBy: "Luật 04/2026/QH16 (từ 01/01/2027)",
    statuteMatch: /(luật\s+công\s+chứng\s+(năm\s+)?2024|46\/2024\/qh15)/gi,
    ignoreIf: /(04\/2026\/qh16|luật\s+sửa\s+đổi.*luật\s+công\s+chứng|\[lưu\s+ý|\[đã\s+sđbs)/i,
    provisions: [
      { dieu: "2", khoan: ["1"], desc: "khoản 1 Điều 2", diff: "khoản 1 Điều 1 Luật 04/2026/QH16: bỏ cụm 'luật giao Chính phủ quy định phải công chứng', chỉ còn 'giao dịch bằng văn bản phải công chứng hoặc tự nguyện yêu cầu'" },
      { dieu: "2", khoan: ["2"], desc: "khoản 2 Điều 2", diff: "khoản 1 Điều 1 Luật 04/2026/QH16: thẩm quyền bổ nhiệm CCV chuyển sang Chủ tịch UBND cấp tỉnh" },
      { dieu: "3", desc: "Điều 3", diff: "khoản 2 Điều 1 Luật 04/2026/QH16: sửa đổi quy định về giao dịch phải công chứng" },
      { dieu: "11", khoan: ["6"], desc: "khoản 6 Điều 11", diff: "khoản 3 Điều 1 Luật 04/2026/QH16: tập sự thống nhất 12 tháng (đào tạo 06 tháng diện đặc thù)" },
      { dieu: "13", khoan: ["1"], desc: "khoản 1 Điều 13", diff: "khoản 4 Điều 1 Luật 04/2026/QH16: thẩm quyền bổ nhiệm CCV thuộc Chủ tịch UBND cấp tỉnh" },
      { dieu: "16", khoan: ["3"], desc: "khoản 3 Điều 16", diff: "khoản 5 Điều 1 Luật 04/2026/QH16: thẩm quyền miễn nhiệm CCV thuộc Chủ tịch UBND cấp tỉnh" },
      { dieu: "17", khoan: ["4"], desc: "khoản 4 Điều 17", diff: "khoản 6 Điều 1 Luật 04/2026/QH16: thẩm quyền bổ nhiệm lại CCV thuộc Chủ tịch UBND cấp tỉnh" },
      { dieu: "19", desc: "Điều 19", diff: "khoản 7 Điều 1 Luật 04/2026/QH16: sửa đổi quy định về tổ chức hành nghề công chứng" },
      { dieu: "20", khoan: ["2"], diem: ["a"], desc: "điểm a khoản 2 Điều 20", diff: "điểm d khoản 18 Điều 1 Luật 04/2026/QH16: đổi 'địa bàn cấp huyện' thành 'địa bàn cấp xã'" },
      { dieu: "20", khoan: ["4"], desc: "khoản 4 Điều 20", diff: "điểm đ khoản 18 Điều 1 Luật 04/2026/QH16: đổi 'tỉnh, thành phố trực thuộc trung ương' thành 'tỉnh, thành phố'" },
      { dieu: "21", khoan: ["1"], desc: "khoản 1 Điều 21", diff: "điểm d khoản 18 Điều 1 Luật 04/2026/QH16: đổi 'địa bàn cấp huyện' thành 'địa bàn cấp xã'" },
      { dieu: "23", khoan: ["1"], desc: "khoản 1 Điều 23", diff: "khoản 8 Điều 1 Luật 04/2026/QH16: sửa đổi quy định thành lập, tổ chức Văn phòng công chứng" },
      { dieu: "24", khoan: ["2"], diem: ["d"], desc: "điểm d khoản 2 Điều 24", diff: "khoản 9 Điều 1 Luật 04/2026/QH16: sửa đổi quy định giấy tờ trong hồ sơ thành lập VPCC" },
      { dieu: "26", khoan: ["1", "2"], desc: "khoản 1, 2 Điều 26", diff: "khoản 10 Điều 1 Luật 04/2026/QH16: đăng ký thay đổi nội dung hoạt động VPCC trong 10 ngày tại Sở Tư pháp" },
      { dieu: "29", khoan: ["1"], desc: "khoản 1 Điều 29", diff: "điểm đ khoản 18 Điều 1 Luật 04/2026/QH16: đổi 'tỉnh, thành phố trực thuộc trung ương' thành 'tỉnh, thành phố'" },
      { dieu: "41", khoan: ["1"], desc: "khoản 1 Điều 41", diff: "điểm đ khoản 18 Điều 1 Luật 04/2026/QH16: đổi 'tỉnh, thành phố trực thuộc trung ương' thành 'tỉnh, thành phố'" },
      { dieu: "42", khoan: ["1", "7"], desc: "khoản 1, 7 (bổ sung 7a) Điều 42", diff: "khoản 11 Điều 1 Luật 04/2026/QH16: nộp hồ sơ trực tiếp/trực tuyến/bưu chính; chấp nhận bản sao điện tử hoặc bản chính điện tử" },
      { dieu: "43", khoan: ["3"], desc: "khoản 3 Điều 43", diff: "khoản 12 Điều 1 Luật 04/2026/QH16: sửa đổi quy định soạn thảo, kiểm tra dự thảo giao dịch" },
      { dieu: "44", desc: "Điều 44", diff: "khoản 13 Điều 1 Luật 04/2026/QH16: mở rộng thẩm quyền công chứng BĐS theo lộ trình toàn quốc (từ 31/12/2028)" },
      { dieu: "50", khoan: ["4"], desc: "khoản 4 Điều 50", diff: "khoản 14 Điều 1 Luật 04/2026/QH16: sửa đổi thủ tục sửa lỗi kỹ thuật (thông báo trong 05 ngày làm việc)" },
      { dieu: "57", khoan: ["1"], desc: "khoản 1 Điều 57", diff: "khoản 15 Điều 1 Luật 04/2026/QH16: hợp đồng ủy quyền hai nơi bằng văn bản công chứng điện tử phải có chữ ký số của CCV, TCHNCC và mã QR/mã số tham chiếu" },
      { dieu: "57", khoan: ["3"], desc: "khoản 3 Điều 57", diff: "khoản 15 Điều 1 Luật 04/2026/QH16: thời hạn thông báo sửa lỗi kỹ thuật hợp đồng ủy quyền hai nơi tăng từ 03 ngày lên 05 ngày làm việc" },
      { dieu: "66", desc: "Điều 66", diff: "khoản 16 Điều 1 Luật 04/2026/QH16: sửa đổi quy định lưu trữ hồ sơ công chứng" },
      { dieu: "68", khoan: ["5"], desc: "khoản 5 Điều 68", diff: "điểm đ khoản 18 Điều 1 Luật 04/2026/QH16: chỉ đổi cụm 'tỉnh, thành phố trực thuộc trung ương' thành 'tỉnh, thành phố' (kinh phí lưu trữ do ngân sách địa phương bảo đảm không đổi)" }
    ]
  },
  {
    id: "amd_nd_104_2025",
    statuteKey: "ND_104_2025",
    statuteName: "Nghị định 104/2025/NĐ-CP",
    amendedBy: "Nghị định 413/2026/NĐ-CP (từ 01/01/2027)",
    statuteMatch: /104\/2025\/nđ-cp/gi,
    ignoreIf: /(413\/2026|\[lưu\s+ý|\[đã\s+sđbs)/i,
    provisions: [
      { dieu: "4", desc: "Điều 4", diff: "NĐ 413/2026/NĐ-CP: Chủ tịch UBND cấp tỉnh bổ nhiệm trong 07 ngày làm việc (cũ 10 ngày); giấy khám sức khỏe giá trị 12 tháng (cũ 06 tháng)" },
      { dieu: "5", desc: "Điều 5", diff: "NĐ 413/2026/NĐ-CP: Chủ tịch UBND cấp tỉnh miễn nhiệm trong 07 ngày làm việc (Sở Tư pháp đề nghị trong 05 ngày làm việc)" },
      { dieu: "6", desc: "Điều 6", diff: "NĐ 413/2026/NĐ-CP: phân cấp thẩm quyền bổ nhiệm lại CCV cho Chủ tịch UBND cấp tỉnh" },
      { dieu: "7", desc: "Điều 7", diff: "NĐ 413/2026/NĐ-CP: điều chỉnh thủ tục nộp hồ sơ trực tuyến trên Cổng DVC quốc gia" },
      { dieu: "9", desc: "Điều 9", diff: "NĐ 413/2026/NĐ-CP: bổ sung khoản 2a quy định chi phí chuyển đổi PCC thành VPCC" },
      { dieu: "10", desc: "Điều 10", diff: "NĐ 413/2026/NĐ-CP: ưu tiên giao quyền nhận chuyển đổi PCC cho CCV đang làm việc tại PCC đó" },
      { dieu: "17", desc: "Điều 17", diff: "NĐ 413/2026/NĐ-CP: sửa đổi điều kiện, thủ tục chuyển đổi VPCC doanh nghiệp tư nhân sang công ty hợp danh" },
      { dieu: "43", khoan: ["1"], diem: ["đ"], desc: "điểm đ khoản 1 Điều 43", diff: "NĐ 413/2026/NĐ-CP: bổ sung lý do chính đáng công chứng ngoài trụ sở khi ký đồng thời bàn giao tài sản/giấy tờ/thanh toán tiền" },
      { dieu: "43", khoan: ["3", "4"], desc: "khoản 3, 4 Điều 43", diff: "NĐ 413/2026/NĐ-CP: cho phép các bên còn lại đến cùng địa điểm ngoài trụ sở nếu có 01 người thuộc diện công chứng ngoài trụ sở" },
      { dieu: "45", khoan: ["3"], diem: ["b"], desc: "điểm b khoản 3 Điều 45", diff: "Điều 14 NĐ 413/2026/NĐ-CP: niêm yết thông báo công bố di chúc phải tuân thủ đúng thời hạn, thủ tục tại Điều 44" },
      { dieu: "46", khoan: ["5"], desc: "khoản 5 Điều 46", diff: "Điều 15 NĐ 413/2026/NĐ-CP: công chứng điện tử thì dữ liệu điện tử của ảnh chụp được lưu trữ, đồng bộ cùng hồ sơ điện tử" },
      { dieu: "48", desc: "Điều 48", diff: "NĐ 413/2026/NĐ-CP: sửa đổi quy định văn bản công chứng điện tử" },
      { dieu: "49", desc: "Điều 49", diff: "NĐ 413/2026/NĐ-CP: sửa đổi phạm vi công chứng điện tử trực tuyến (trừ di chúc...)" },
      { dieu: "50", desc: "Điều 50", diff: "NĐ 413/2026/NĐ-CP: bổ sung quy định chuyển đổi giữa văn bản công chứng giấy và điện tử" },
      { dieu: "51", desc: "Điều 51", diff: "NĐ 413/2026/NĐ-CP: sửa đổi yêu cầu nền tảng công chứng điện tử" }
    ]
  },
  {
    id: "amd_tt_05_2025",
    statuteKey: "TT_05_2025",
    statuteName: "Thông tư 05/2025/TT-BTP",
    amendedBy: "Thông tư 17/2026/TT-BTP (từ 01/01/2027)",
    statuteMatch: /05\/2025\/tt-btp/gi,
    ignoreIf: /(17\/2026\/tt-btp|\[lưu\s+ý|\[đã\s+sđbs)/i,
    provisions: [
      { dieu: "4", khoan: ["2", "3"], desc: "khoản 2, 3 Điều 4", diff: "Điều 1 TT 17/2026/TT-BTP: sửa đổi quy định về thủ tục hành chính công chứng" },
      { dieu: "6", khoan: ["3"], desc: "khoản 3 Điều 6", diff: "Điều 2 TT 17/2026/TT-BTP: sửa đổi quy định quản lý tổ chức hành nghề công chứng" },
      { dieu: "20", desc: "Điều 20", diff: "Điều 3 TT 17/2026/TT-BTP: chuẩn hóa cấu trúc số công chứng CCGD/CCGDĐT, không tự ý thêm ký tự" },
      { dieu: "21", desc: "Điều 21", diff: "Điều 4 TT 17/2026/TT-BTP: cho phép lập sổ điện tử hợp chuẩn có ký số và theo dõi lịch sử thay đổi" },
      { dieu: "23", desc: "Điều 23", diff: "Điều 5 TT 17/2026/TT-BTP: sửa đổi quy định kiểm tra chấp hành pháp luật công chứng" },
      { dieu: "24", khoan: ["1", "2", "3", "4"], desc: "khoản 1–4 Điều 24", diff: "Điều 6 TT 17/2026/TT-BTP: sửa đổi chế độ báo cáo định kỳ" }
    ],
    extraMatch: /tp-cc-3[345]\b/i,
    extraDesc: "Mẫu TP-CC-33/34/35",
    extraDiff: "Điều 7, 8 TT 17/2026/TT-BTP: thay bằng Mẫu TP-CC-33-sđ, TP-CC-34-sđ và bãi bỏ Mẫu TP-CC-35"
  },
  {
    id: "amd_tt_06_2025",
    statuteKey: "TT_06_2025",
    statuteName: "Thông tư 06/2025/TT-BTP",
    amendedBy: "Thông tư 17/2026/TT-BTP (từ 01/01/2027)",
    statuteMatch: /06\/2025\/tt-btp/gi,
    ignoreIf: /(17\/2026\/tt-btp|\[lưu\s+ý|\[đã\s+sđbs)/i,
    provisions: [
      { dieu: "15", khoan: ["2"], desc: "khoản 2 Điều 15", diff: "Điều 9 TT 17/2026/TT-BTP: sửa đổi quy định về kiểm tra kết quả tập sự" },
      { dieu: "19", khoan: ["3"], desc: "khoản 3 Điều 19", diff: "Điều 10 TT 17/2026/TT-BTP: sửa đổi hình thức thi gồm 02 bài trắc nghiệm trên máy vi tính" },
      { dieu: "20", khoan: ["1", "5", "6", "9"], desc: "khoản 1, 5, 6, 9 Điều 20", diff: "Điều 11 TT 17/2026/TT-BTP: sửa đổi quy định Hội đồng kiểm tra tập sự" },
      { dieu: "21", khoan: ["1"], diem: ["d", "đ"], desc: "điểm d, đ khoản 1 Điều 21", diff: "Điều 12 TT 17/2026/TT-BTP: sửa đổi nhiệm vụ của Hội đồng kiểm tra" },
      { dieu: "23", khoan: ["2"], diem: ["d", "đ"], desc: "điểm d, đ khoản 2 Điều 23", diff: "Điều 13 TT 17/2026/TT-BTP: sửa đổi quy định ban đề kiểm tra" },
      { dieu: "24", khoan: ["2", "3"], desc: "khoản 2, 3 Điều 24", diff: "Điều 14 TT 17/2026/TT-BTP: sửa đổi tổ chức coi thi trên máy vi tính" },
      { dieu: "29", desc: "Điều 29", diff: "Điều 15 TT 17/2026/TT-BTP: sửa đổi quy định bộ câu hỏi và đề kiểm tra trắc nghiệm" },
      { dieu: "30", desc: "Điều 30", diff: "Điều 16 TT 17/2026/TT-BTP: sửa đổi điều kiện đạt yêu cầu của kỳ kiểm tra" },
      { dieu: "31", desc: "Điều 31", diff: "Điều 17 TT 17/2026/TT-BTP: công bố kết quả trong 15 ngày làm việc trên Cổng TTĐT Bộ Tư pháp" },
      { dieu: "38", khoan: ["5"], desc: "khoản 5 (bổ sung 5a) Điều 38", diff: "Điều 18 TT 17/2026/TT-BTP: sửa đổi và bổ sung khoản 5a Điều 38" }
    ]
  },
  {
    id: "amd_blhs_360",
    statuteKey: "BLHS_2015",
    statuteName: "Bộ luật Hình sự 2015",
    amendedBy: "Bộ luật Hình sự 2026 (từ 01/03/2027)",
    statuteMatch: /(bộ\s+luật\s+hình\s+sự(\s+(năm\s+)?2015)?|\bblhs\b)/gi,
    ignoreIf: /(điều\s+352|hình\s+sự\s+2026|\[lưu\s+ý|\[đã\s+sđbs)/i,
    provisions: [
      { dieu: "360", desc: "Điều 360", diff: "chuyển thành Điều 352 BLHS 2026 (từ 01/03/2027): nâng ngưỡng thiệt hại tài sản khoản 1 từ 100 triệu lên từ 200 triệu đến dưới 01 tỷ đồng" }
    ]
  },
  {
    id: "amd_nd_23_2015",
    statuteKey: "ND_23_2015",
    statuteName: "Nghị định 23/2015/NĐ-CP",
    amendedBy: "Nghị định 280/2025/NĐ-CP (từ 01/11/2025)",
    statuteMatch: /23\/2015\/nđ-cp/gi,
    ignoreIf: /(280\/2025|\[lưu\s+ý|\[đã\s+sđbs)/i,
    provisions: [
      { dieu: "2", khoan: ["2", "3", "4", "9"], desc: "khoản 2, 3, 4, 9 Điều 2", diff: "khoản 1 Điều 1 NĐ 280/2025/NĐ-CP: người thực hiện chứng thực là Chủ tịch UBND cấp xã (xã, phường, đặc khu), người được ủy quyền/phân công, CCV, viên chức ngoại giao/lãnh sự" },
      { dieu: "5", desc: "Điều 5", diff: "NĐ 280/2025/NĐ-CP: bỏ Phòng Tư pháp cấp huyện; chuyển thẩm quyền chứng thực giao dịch, chữ ký người dịch về Chủ tịch UBND cấp xã và CCV" },
      { dieu: "6", desc: "Điều 6", diff: "NĐ 280/2025/NĐ-CP: không yêu cầu nộp bản sao chứng thực nếu pháp luật không bắt buộc, chấp nhận bản sao điện tử" },
      { dieu: "9", desc: "Điều 9", diff: "NĐ 280/2025/NĐ-CP: cập nhật trách nhiệm người thực hiện chứng thực" },
      { dieu: "16", desc: "Điều 16", diff: "NĐ 280/2025/NĐ-CP: cập nhật thủ tục cấp bản sao từ sổ gốc" },
      { dieu: "17", desc: "Điều 17", diff: "NĐ 280/2025/NĐ-CP: cập nhật quy định cấp bản sao từ sổ gốc" },
      { dieu: "19", desc: "Điều 19", diff: "NĐ 280/2025/NĐ-CP: cập nhật quy định chứng thực bản sao từ bản chính" },
      { dieu: "20", desc: "Điều 20", diff: "NĐ 280/2025/NĐ-CP: sửa đổi trách nhiệm người yêu cầu & người thực hiện chứng thực bản sao" },
      { dieu: "24", desc: "Điều 24", diff: "NĐ 280/2025/NĐ-CP: cập nhật thủ tục chứng thực chữ ký" },
      { dieu: "27", desc: "Điều 27", diff: "NĐ 280/2025/NĐ-CP: cập nhật quy định cộng tác viên dịch thuật tại UBND cấp xã / TCHNCC" },
      { dieu: "28", desc: "Điều 28", diff: "NĐ 280/2025/NĐ-CP: cập nhật đăng ký chữ ký mẫu cộng tác viên dịch thuật" },
      { dieu: "31", desc: "Điều 31", diff: "NĐ 280/2025/NĐ-CP: cập nhật thủ tục chứng thực chữ ký người dịch" },
      { dieu: "36", desc: "Điều 36", diff: "NĐ 280/2025/NĐ-CP: cập nhật thủ tục chứng thực giao dịch" },
      { dieu: "42", desc: "Điều 42", diff: "NĐ 280/2025/NĐ-CP: cập nhật trách nhiệm quản lý nhà nước của UBND cấp tỉnh" },
      { dieu: "43", desc: "Điều 43", diff: "NĐ 280/2025/NĐ-CP: cập nhật trách nhiệm quản lý nhà nước về chứng thực của UBND cấp xã" },
      { dieu: "44", desc: "Điều 44", diff: "NĐ 280/2025/NĐ-CP: cập nhật chế độ báo cáo, kiểm tra chứng thực" }
    ]
  },
  {
    id: "amd_nd_168_2025",
    statuteKey: "ND_168_2025",
    statuteName: "Nghị định 168/2025/NĐ-CP",
    amendedBy: "Nghị định 296/2026/NĐ-CP (từ 23/07/2026)",
    statuteMatch: /168\/2025\/nđ-cp/gi,
    ignoreIf: /(296\/2026|\[lưu\s+ý|\[đã\s+sđbs)/i,
    provisions: [
      { dieu: "4", khoan: ["1", "7", "8"], desc: "khoản 1 (bổ sung khoản 7, 8) Điều 4", diff: "Điều 1 NĐ 296/2026/NĐ-CP: cấm đứng tên thay góp vốn; cơ quan ĐKKD tự khai thác CSDL không bắt nộp lại bản sao giấy tờ đã có" },
      { dieu: "12", khoan: ["5"], desc: "khoản 5 Điều 12", diff: "Điều 2 NĐ 296/2026/NĐ-CP: người ủy quyền và người được ủy quyền ĐKDN phải xác thực điện tử" },
      { dieu: "17", desc: "Điều 17", diff: "Điều 3 NĐ 296/2026/NĐ-CP: sửa đổi tiêu chí xác định chủ sở hữu hưởng lợi (sở hữu từ 25% hoặc quyền kiểm soát thực tế)" },
      { dieu: "18", desc: "Điều 18", diff: "Điều 4 NĐ 296/2026/NĐ-CP: sửa đổi trình tự kê khai, thông báo chủ sở hữu hưởng lợi" },
      { dieu: "20", khoan: ["2"], desc: "khoản 2 Điều 20", diff: "Điều 5 NĐ 296/2026/NĐ-CP: cơ quan ĐKKD cấp xã là phòng chuyên môn thuộc UBND cấp xã (hoặc UBND cấp xã nếu không lập phòng)" },
      { dieu: "21", khoan: ["8a"], desc: "khoản 8a Điều 21", diff: "Điều 6 NĐ 296/2026/NĐ-CP: lưu trữ thông tin cổ đông công ty cổ phần chưa niêm yết trong 06 năm sau giải thể" },
      { dieu: "24", khoan: ["6"], desc: "khoản 6 Điều 24", diff: "Điều 7 NĐ 296/2026/NĐ-CP: NĐT nước ngoài thành lập DN trước khi cấp IRC không phải nộp bản sao IRC, kèm cam kết tiếp cận thị trường" },
      { dieu: "38", khoan: ["1"], desc: "khoản 1 Điều 38", diff: "Điều 8 NĐ 296/2026/NĐ-CP: hồ sơ ĐKDN qua mạng có giá trị pháp lý tương đương bản giấy" },
      { dieu: "38", khoan: ["2"], diem: ["a", "d"], desc: "điểm a, d khoản 2 Điều 38", diff: "Điều 8 NĐ 296/2026/NĐ-CP: cập nhật yêu cầu dữ liệu điện tử và ủy quyền ĐKDN qua mạng" },
      { dieu: "39", desc: "Điều 39", diff: "Điều 9 NĐ 296/2026/NĐ-CP: đăng nhập bằng tài khoản định danh điện tử; người ký văn bản không phải ký số lại giấy đề nghị đã kê khai trực tuyến" },
      { dieu: "51", khoan: ["1"], diem: ["c"], desc: "điểm c khoản 1 Điều 51", diff: "Điều 10 NĐ 296/2026/NĐ-CP: bổ sung hợp đồng tặng cho cổ phần vào thành phần hồ sơ" },
      { dieu: "60", khoan: ["1", "7", "8"], desc: "khoản 1 (bổ sung khoản 7, 8) Điều 60", diff: "Điều 11 NĐ 296/2026/NĐ-CP: tổng thời gian tạm ngừng kinh doanh liên tiếp tối đa 24 tháng; phải xác nhận hoạt động trở lại trong 05 ngày làm việc" },
      { dieu: "60", khoan: ["2"], diem: ["a"], desc: "điểm a khoản 2 Điều 60", diff: "Điều 11 NĐ 296/2026/NĐ-CP: thông báo tạm ngừng phải ghi số điện thoại và email của người đại diện theo pháp luật" }
    ]
  }
];

const AMENDED_BY_STATUTE_KEY = Object.fromEntries(AMENDED_RULES.map(r => [r.statuteKey, r]));

// level: "law" (chỉ bị sửa bởi Luật/Nghị quyết), "decree" (chỉ bị sửa bởi Nghị định), "circular" (chỉ bị sửa bởi Thông tư)
const CANONICAL_STATUTES = [
  { key: "LCC_2024", level: "law", name: "Luật Công chứng 2024", re: /(luật\s+công\s+chứng\s+(năm\s+)?2024|46\/2024\/qh15)/i },
  { key: "ND_104_2025", level: "decree", name: "Nghị định 104/2025/NĐ-CP", re: /104\/2025\/nđ-cp/i },
  { key: "TT_05_2025", level: "circular", name: "Thông tư 05/2025/TT-BTP", re: /05\/2025\/tt-btp/i },
  { key: "TT_06_2025", level: "circular", name: "Thông tư 06/2025/TT-BTP", re: /06\/2025\/tt-btp/i },
  { key: "ND_23_2015", level: "decree", name: "Nghị định 23/2015/NĐ-CP", re: /23\/2015\/nđ-cp/i },
  { key: "ND_168_2025", level: "decree", name: "Nghị định 168/2025/NĐ-CP", re: /168\/2025\/nđ-cp/i },
  { key: "LDD_2024", level: "law", name: "Luật Đất đai 2024", re: /(luật\s+đất\s+đai\s+(năm\s+)?2024|31\/2024\/qh15)/i },
  { key: "LNO_2023", level: "law", name: "Luật Nhà ở 2023", re: /(luật\s+nhà\s+ở\s+(năm\s+)?2023|27\/2023\/qh15)/i },
  { key: "LKDBDS_2023", level: "law", name: "Luật Kinh doanh BĐS 2023", re: /(luật\s+kinh\s+doanh\s+bất\s+động\s+sản\s+(năm\s+)?2023|29\/2023\/qh15)/i },
  { key: "LDN_2020", level: "law", name: "Luật Doanh nghiệp 2020", re: /(luật\s+doanh\s+nghiệp(\s+(năm\s+)?2020)?|59\/2020\/qh14)/i },
  { key: "BLHS_2015", level: "law", name: "Bộ luật Hình sự 2015", re: /(bộ\s+luật\s+hình\s+sự(\s+(năm\s+)?2015)?|\bblhs\b)/i }
];

const ALREADY_UPDATED_RE = /(04\/2026\/qh16|413\/2026|17\/2026\/tt-btp|280\/2025|296\/2026|109\/2026|hình\s+sự\s+2026|sửa\s+đổi,\s*bổ\s+sung|được\s+sửa\s+đổi|\[lưu\s+ý|\[đã\s+sđbs)/i;

function getStatuteWindows(text, statuteRegex) {
  const segments = text.split(/(?<=[.;\n])|\n+/);
  const windows = [];
  for (const seg of segments) {
    statuteRegex.lastIndex = 0;
    if (statuteRegex.test(seg)) windows.push(seg);
  }
  return windows;
}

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

function extractCitedDiems(prefix) {
  const cleaned = prefix.replace(/^.*(?:điều\s+\d+[a-z]?|[.;:])/i, "");
  const diemBlock = cleaned.match(/điểm\s+([a-zđ,\s]+?)(?=\s+khoản|\s+điều|$)/i);
  if (!diemBlock) return [];
  const raw = diemBlock[1].toLowerCase().replace(/\bvà\b/g, " ");
  const matches = raw.match(/[a-zđ]/g) || [];
  return [...new Set(matches)];
}

// Kiểm tra 1 trích dẫn (statuteKey, dieu, khoans, diems) có khớp đúng điều khoản bị sửa trong AMENDED_RULES hay không
function matchWhitelistProvision(cite) {
  const rule = AMENDED_BY_STATUTE_KEY[cite.statuteKey];
  if (!rule) return { controlled: false, prov: null, rule: null };

  for (const prov of rule.provisions) {
    if (prov.dieu !== cite.dieu) continue;

    if (prov.khoan && prov.khoan.length > 0) {
      if (cite.khoans.length > 0) {
        if (!cite.khoans.some(k => prov.khoan.includes(k))) continue;
      }
    }
    if (prov.diem && prov.diem.length > 0) {
      if (cite.diems.length > 0) {
        if (!cite.diems.some(d => prov.diem.includes(d))) continue;
      }
    }
    return { controlled: true, prov, rule };
  }
  // Văn bản nằm trong 7 văn bản đã kiểm chứng, nhưng điều/khoản/điểm này KHÔNG bị sửa -> chặn tuyệt đối!
  return { controlled: true, prov: null, rule };
}

function isCompatibleAmendingLevel(targetLevel, amendingText) {
  const t = (amendingText || "").toLowerCase();
  if (targetLevel === "law") {
    if (/(nghị\s+định|nđ-cp|thông\s+tư|tt-)/i.test(t) && !/(luật|qh15|qh16|nghị\s+quyết)/i.test(t)) return false;
  }
  if (targetLevel === "decree") {
    if (/(thông\s+tư|tt-)/i.test(t) && !/(nghị\s+định|nđ-cp)/i.test(t)) return false;
  }
  return true;
}

function getCorrectAnswerText(item) {
  const key = (item.answer || item.trảlời || "").toString().trim().toLowerCase();
  const map = { a: item.a || item.A || "", b: item.b || item.B || "", c: item.c || item.C || "", d: item.d || item.D || "" };
  return (map[key] || "").toString().trim();
}

function extractShortSummaryFromNewQuestion(item) {
  const ansText = getCorrectAnswerText(item);
  if (ansText && ansText.length <= 160) return ansText;
  const exp = (item.explanation || "").toString().replace(/\s+/g, " ").trim();
  const colonIdx = exp.indexOf(":");
  const core = (colonIdx > 0 && colonIdx < 90) ? exp.slice(colonIdx + 1).trim() : exp;
  return core.length > 160 ? core.slice(0, 157) + "..." : core;
}

function extractCitationsFromText(fullText, onlyAmendedClauses = false) {
  const citations = [];
  const segments = fullText.split(/(?<=[.;\n])|\n+/);

  for (const seg of segments) {
    const statutesInSeg = [];
    for (const st of CANONICAL_STATUTES) {
      if (st.re.test(seg)) statutesInSeg.push(st);
    }
    if (statutesInSeg.length === 0) continue;

    const dieuRe = /điều\s+(\d+[a-z]?)(?![0-9a-z])/gi;
    let m;
    while ((m = dieuRe.exec(seg)) !== null) {
      const dieu = m[1].toLowerCase();
      const prefix = seg.slice(Math.max(0, m.index - 70), m.index);
      const khoans = extractCitedKhoans(prefix);
      const diems = extractCitedDiems(prefix);

      let targetStatute = null;
      let statuteEndPos = -1;
      const afterText = seg.slice(m.index, m.index + 100);
      let bestPos = Infinity;
      for (const st of statutesInSeg) {
        const matchObj = afterText.match(st.re);
        if (matchObj && matchObj.index < bestPos) {
          bestPos = matchObj.index;
          targetStatute = st;
          statuteEndPos = m.index + matchObj.index + matchObj[0].length;
        }
      }
      if (!targetStatute) continue;

      let amendingRef = "";
      if (onlyAmendedClauses) {
        // Chỉ lấy cụm "được sửa đổi/bổ sung bởi..." nằm SÁT NGAY SAU tên văn bản (trong 85 ký tự) hoặc ngay trước Điều
        const rightAfter = seg.slice(statuteEndPos, statuteEndPos + 110);
        const directMatch = rightAfter.match(/^\s*[\(\[,]?\s*(?:đã\s+)?(?:được\s+)?(?:sửa\s+đổi|bổ\s+sung|bãi\s+bỏ)[^.;\n\)]{0,85}/i);
        const beforeMatch = prefix.match(/(?:sửa\s+đổi|bổ\s+sung|bãi\s+bỏ)\s+(?:điểm|khoản|điều)[^.;\n]{0,40}$/i);

        if (!directMatch && !beforeMatch) continue;
        amendingRef = directMatch ? directMatch[0].replace(/^[\s\(\[,]+/, "").trim() : "";

        // Ràng buộc thứ bậc văn bản: Nghị định không được gán sửa Luật; Thông tư không được gán sửa Nghị định/Luật
        if (amendingRef && !isCompatibleAmendingLevel(targetStatute.level, amendingRef)) continue;
      }

      const cite = {
        statuteKey: targetStatute.key,
        statuteName: targetStatute.name,
        dieu,
        khoans,
        diems,
        amendingRef
      };

      // Nếu là 1 trong 7 văn bản đã có bảng điều khoản chuẩn -> chỉ chấp nhận nếu đúng điều/khoản/điểm thực sự bị sửa
      if (onlyAmendedClauses) {
        const wl = matchWhitelistProvision(cite);
        if (wl.controlled && !wl.prov) continue;
      }

      citations.push(cite);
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

function isStrictCitationOverlap(oldCite, newCite) {
  if (oldCite.statuteKey !== newCite.statuteKey || oldCite.dieu !== newCite.dieu) return false;
  if (oldCite.khoans.length > 0) {
    if (newCite.khoans.length === 0) return false;
    if (!oldCite.khoans.some(k => newCite.khoans.includes(k))) return false;
  }
  if (oldCite.diems.length > 0) {
    if (newCite.diems.length === 0) return false;
    if (!oldCite.diems.some(d => newCite.diems.includes(d))) return false;
  }
  return true;
}

function findMatchedProvisions(fullText, rule) {
  if (rule.ignoreIf && rule.ignoreIf.test(fullText)) return [];
  const windows = getStatuteWindows(fullText, rule.statuteMatch);
  if (windows.length === 0) return [];

  const matched = [];
  for (const win of windows) {
    if (rule.extraMatch && rule.extraMatch.test(win)) {
      if (!matched.some(x => x.desc === rule.extraDesc)) {
        matched.push({ desc: rule.extraDesc, diff: rule.extraDiff || rule.amendedBy });
      }
    }

    for (const prov of rule.provisions) {
      const dieuRe = new RegExp(`điều\\s+${prov.dieu}(?![0-9a-z])`, "gi");
      let m;
      while ((m = dieuRe.exec(win)) !== null) {
        const prefix = win.slice(Math.max(0, m.index - 70), m.index);

        if (prov.khoan && prov.khoan.length > 0) {
          const citedKhoans = extractCitedKhoans(prefix);
          if (citedKhoans.length > 0) {
            if (!citedKhoans.some(k => prov.khoan.includes(k))) continue;
          }
        }

        if (prov.diem && prov.diem.length > 0) {
          const citedDiems = extractCitedDiems(prefix);
          if (citedDiems.length > 0) {
            if (!citedDiems.some(d => prov.diem.includes(d))) continue;
          }
        }

        if (!matched.some(x => x.desc === prov.desc)) {
          matched.push({ desc: prov.desc, diff: prov.diff || rule.amendedBy });
        }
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
      mode = "auto",
      conciseNote = true,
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

      const learnedMap = new Map();
      let learnedSourceCount = 0;

      if (mode === "cross") {
        for (const [srcKey, arr] of Object.entries(fileData)) {
          if (!Array.isArray(arr)) continue;
          for (let i = 0; i < arr.length; i++) {
            const it = arr[i];
            if (!it || typeof it !== "object" || it.disabled) continue;
            const expText = (it.explanation || "").toString();
            if (/^\[(lưu\s+ý|đã\s+sđbs)/i.test(expText.trim())) continue;

            const txt = `${it.question || ""}\n${expText}`;
            const cites = extractCitationsFromText(txt, true);
            if (cites.length === 0) continue;
            learnedSourceCount++;

            const shortNewRule = extractShortSummaryFromNewQuestion(it);
            for (const c of cites) {
              const mapKey = `${c.statuteKey}|d${c.dieu}`;
              if (!learnedMap.has(mapKey)) learnedMap.set(mapKey, []);
              learnedMap.get(mapKey).push({
                ...c,
                sourceRef: `${srcKey} #${i + 1}`,
                citeLabel: formatCitationLabel(c),
                shortNewRule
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
              const noteText = (customNote || "").trim() || `[ĐÃ SĐBS: Quy định liên quan "${customKeyword.trim()}" đã sửa đổi — cần đối chiếu quy định mới.]`;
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

          if (mode === "cross") {
            if (ALREADY_UPDATED_RE.test(fullText)) continue;

            const oldCites = extractCitationsFromText(fullText, false);
            if (oldCites.length === 0) continue;

            const hitDescs = [];
            const hitNotes = [];
            const diffHints = [];

            for (const oc of oldCites) {
              // Chốt chặn quan trọng: nếu câu cũ dẫn khoản/điểm KHÔNG bị sửa trong 7 văn bản chuẩn -> bỏ qua ngay
              const wl = matchWhitelistProvision(oc);
              if (wl.controlled && !wl.prov) continue;

              const mapKey = `${oc.statuteKey}|d${oc.dieu}`;
              const candidates = learnedMap.get(mapKey);
              if (!candidates) continue;

              const matchedSrc = candidates.find(nc =>
                nc.sourceRef !== `${key} #${idx + 1}` && isStrictCitationOverlap(oc, nc)
              );
              if (!matchedSrc) continue;

              const oldLabel = formatCitationLabel(oc);
              const desc = `${oldLabel} (khớp câu mới: ${matchedSrc.sourceRef})`;
              if (!hitDescs.includes(desc)) {
                hitDescs.push(desc);
                const where = wl.prov ? wl.rule.amendedBy : (matchedSrc.amendingRef || `câu mới ${matchedSrc.sourceRef}`);
                const changeText = wl.prov ? wl.prov.diff : matchedSrc.shortNewRule;
                if (conciseNote && changeText) {
                  hitNotes.push(`[ĐÃ SĐBS — ${oldLabel} (${changeText}).]`);
                } else {
                  hitNotes.push(`[LƯU Ý: Câu này đang dẫn ${oldLabel} — đã sửa đổi bởi ${where}. Cần đối chiếu quy định mới.]`);
                }
                if (matchedSrc.shortNewRule) {
                  diffHints.push(`Câu mới (${matchedSrc.sourceRef}): ${matchedSrc.shortNewRule}`);
                }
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
                diffHint: diffHints.join("\n"),
                suggestedNote: hitNotes.join("\n")
              });
            }
            continue;
          }

          // Chế độ auto: ghi chú ngắn gọn đích danh điều sửa đổi & điểm mới thay đổi
          const hitLabels = [];
          const hitNotes = [];
          const hitIds = [];
          const diffHints = [];

          for (const r of AMENDED_RULES) {
            const matchedProvs = findMatchedProvisions(fullText, r);
            if (matchedProvs.length > 0) {
              hitIds.push(r.id);
              hitLabels.push(`${r.statuteName}: ${matchedProvs.map(p => p.desc).join("; ")}`);
              for (const p of matchedProvs) {
                if (conciseNote) {
                  hitNotes.push(`[ĐÃ SĐBS — ${p.desc} ${r.statuteName} (${p.diff}).]`);
                } else {
                  hitNotes.push(`[LƯU Ý: Câu này đang dẫn ${p.desc} ${r.statuteName} — đã sửa đổi, bổ sung bởi ${r.amendedBy}: ${p.diff}.]`);
                }
                diffHints.push(`${p.desc}: ${p.diff}`);
              }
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
              diffHint: diffHints.join("\n"),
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
        commitUrl: `https://github.com/${repo}/commit/${newCommit.sha}`
      });
    }

    return res.status(400).json({ error: "Action không hợp lệ (chỉ hỗ trợ scan hoặc apply)." });
  } catch (err) {
    console.error("Audit API error:", err);
    return res.status(500).json({ error: err.message || "Lỗi hệ thống khi rà soát bộ đề" });
  }
};
