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

// Nhóm 2: Văn bản đã được SĐBS / sắp có hiệu lực trong Quý 1/2027 -> đề xuất gắn ghi chú đầu giải thích
const AMENDED_RULES = [
  {
    id: "amd_lcc_2024",
    label: "Luật Công chứng 2024 chưa dẫn Luật 04/2026/QH16 (hiệu lực 01/01/2027)",
    match: /(luật\s+công\s+chứng\s+(năm\s+)?2024|46\/2024\/qh15)/i,
    ignoreIf: /(04\/2026\/qh16|luật\s+sửa\s+đổi.*luật\s+công\s+chứng|\[lưu\s+ý:.*04\/2026)/i,
    note: "[LƯU Ý: Câu này đang dẫn Luật Công chứng 2024 chưa cập nhật sửa đổi. Từ 01/01/2027 áp dụng Luật sửa đổi, bổ sung một số điều của Luật Công chứng số 04/2026/QH16 (kiểm tra thẩm quyền Chủ tịch UBND cấp tỉnh, tập sự thống nhất 12 tháng, đào tạo 06 tháng diện đặc thù và lộ trình công chứng BĐS toàn quốc).]"
  },
  {
    id: "amd_nd_104_2025",
    label: "Nghị định 104/2025/NĐ-CP chưa dẫn Nghị định 413/2026/NĐ-CP (hiệu lực 01/01/2027)",
    match: /104\/2025\/nđ-cp/i,
    ignoreIf: /(413\/2026|\[lưu\s+ý:.*413\/2026)/i,
    note: "[LƯU Ý: Câu này đang dẫn Nghị định 104/2025/NĐ-CP chưa cập nhật sửa đổi. Từ 01/01/2027 áp dụng Nghị định 413/2026/NĐ-CP (bổ sung trường hợp công chứng ngoài trụ sở, quy định chuyển đổi văn bản giấy/điện tử và Điều 55a về ngăn chặn).]"
  },
  {
    id: "amd_tt_05_06_2025",
    label: "Thông tư 05/2025 hoặc 06/2025/TT-BTP chưa dẫn Thông tư 17/2026/TT-BTP (hiệu lực 01/01/2027)",
    match: /(05\/2025\/tt-btp|06\/2025\/tt-btp)/i,
    ignoreIf: /(17\/2026\/tt-btp|\[lưu\s+ý:.*17\/2026)/i,
    note: "[LƯU Ý: Câu này đang dẫn Thông tư 05/2025 hoặc 06/2025/TT-BTP chưa cập nhật sửa đổi. Từ 01/01/2027 áp dụng Thông tư 17/2026/TT-BTP (cho phép sổ điện tử hợp chuẩn, cấu trúc số công chứng CCGD/CCGDĐT, mẫu sổ TP-CC-33-sđ, TP-CC-34-sđ và quy định kiểm tra tập sự mới).]"
  },
  {
    id: "amd_blhs_360",
    label: "Điều 360 Bộ luật Hình sự 2015 -> chuyển Điều 352 BLHS 2026 từ 01/03/2027",
    match: /điều\s+360\b.*(hình\s+sự|blhs)/i,
    ignoreIf: /(điều\s+352|hình\s+sự\s+2026|\[lưu\s+ý:.*352)/i,
    note: "[LƯU Ý: Câu này đang dẫn Điều 360 Bộ luật Hình sự 2015 (ngưỡng thiệt hại tài sản từ 100 triệu đồng). Từ 01/03/2027 áp dụng Điều 352 Bộ luật Hình sự 2026 (nâng ngưỡng thiệt hại khoản 1 lên từ 200 triệu đến dưới 01 tỷ đồng).]"
  },
  {
    id: "amd_nd_23_2015",
    label: "Nghị định 23/2015/NĐ-CP chưa dẫn Nghị định 280/2025/NĐ-CP (hiệu lực 01/11/2025)",
    match: /23\/2015\/nđ-cp/i,
    ignoreIf: /(280\/2025|\[lưu\s+ý:.*280\/2025)/i,
    note: "[LƯU Ý: Câu này đang dẫn Nghị định 23/2015/NĐ-CP chưa ghi nhận sửa đổi. Hiện áp dụng bản sửa đổi, bổ sung bởi Nghị định 07/2025/NĐ-CP và Nghị định 280/2025/NĐ-CP (hiệu lực từ 01/11/2025).]"
  },
  {
    id: "amd_nd_168_2025",
    label: "Nghị định 168/2025/NĐ-CP chưa dẫn Nghị định 296/2026/NĐ-CP",
    match: /168\/2025\/nđ-cp/i,
    ignoreIf: /(296\/2026|\[lưu\s+ý:.*296\/2026)/i,
    note: "[LƯU Ý: Câu này đang dẫn Nghị định 168/2025/NĐ-CP chưa ghi nhận sửa đổi. Hiện áp dụng cùng Nghị định 296/2026/NĐ-CP (VBHN 29/2026/VBHN-NĐ-BTC).]"
  }
];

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

async function loadFiles(apiBase, branch, token, fileKeys) {
  const fileData = {};
  await Promise.all(
    fileKeys.map(async (key) => {
      const path = TOPIC_FILES[key];
      const resMeta = await ghFetch(`${apiBase}/contents/${path}?ref=${encodeURIComponent(branch)}`, token);
      const rawJson = resMeta.content
        ? Buffer.from(resMeta.content, "base64").toString("utf8")
        : await (await fetch(resMeta.download_url, { headers: { Authorization: `Bearer ${token}` } })).text();
      const arr = JSON.parse(rawJson);
      if (!Array.isArray(arr)) throw new Error(`File ${path} không phải mảng JSON`);
      fileData[key] = arr;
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

      const fileData = await loadFiles(apiBase, branch, token, keysToScan);
      const expiredMatches = [];
      const amendedMatches = [];
      let totalScanned = 0;
      let totalDisabledExisting = 0;

      const kw = (customKeyword || "").trim().toLowerCase();

      for (const key of keysToScan) {
        const arr = fileData[key];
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

          // Chế độ tự động: kiểm tra hết hiệu lực trước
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

          // Tiếp theo kiểm tra quy định SĐBS / sắp có hiệu lực
          const hitRules = [];
          for (const r of AMENDED_RULES) {
            if (r.match.test(fullText) && !(r.ignoreIf && r.ignoreIf.test(fullText))) {
              hitRules.push(r);
            }
          }
          if (hitRules.length > 0) {
            amendedMatches.push({
              file: key,
              index: idx,
              disabled: !!item.disabled,
              ruleId: hitRules.map(r => r.id).join("+"),
              ruleLabel: hitRules.map(r => r.label).join(" | "),
              question: item.question || "",
              answer: (item.answer || "").toUpperCase(),
              explanation: item.explanation || "",
              suggestedNote: hitRules.map(r => r.note).join("\n")
            });
          }
        }
      }

      return res.status(200).json({
        action: "scan",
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
            // Gắn ghi chú ngay ĐẦU phần giải thích để nhìn thấy ngay câu đang dẫn quy định chưa sửa đổi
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