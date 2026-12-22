const DEFAULT_BRANCH = "main";
const BASE_DIR = "API/theo_chu_de";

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

const SPLIT_PAIRS = {
  cong_chung: ["cong_chung_p1", "cong_chung_p2"],
  dan_su: ["dan_su_p1", "dan_su_p2"],
  dat_dai_nha_o: ["dat_dai_nha_o_p1", "dat_dai_nha_o_p2"],
  khac: ["khac_p1", "khac_p2"]
};

function normalizeText(str) {
  return (str || "")
    .toString()
    .toLowerCase()
    .replace(/[.,;:!?()"'“”‘’–—-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getQuestionSignature(q) {
  const stem = normalizeText(q.question || q.cauhoi);
  const opts = [
    normalizeText(q.a || q.A || q.Một),
    normalizeText(q.b || q.B),
    normalizeText(q.c || q.C),
    normalizeText(q.d || q.D)
  ].sort();
  return `${stem}||${opts.join("|")}`;
}

function normalizeQuestionItem(q) {
  const ans = (q.answer || q.trảlời || "").toString().trim().toLowerCase();
  return {
    question: (q.question || q.cauhoi || "").toString().trim(),
    a: (q.a ?? q.A ?? q.Một ?? "").toString().trim(),
    b: (q.b ?? q.B ?? "").toString().trim(),
    c: (q.c ?? q.C ?? "").toString().trim(),
    d: (q.d ?? q.D ?? "").toString().trim(),
    answer: ans === "một" ? "a" : ans,
    explanation: (q.explanation || q.giảithích || "").toString().trim()
  };
}

function pickBalanced(pairKey, counts) {
  const [p1, p2] = SPLIT_PAIRS[pairKey];
  return (counts[p1] || 0) <= (counts[p2] || 0) ? p1 : p2;
}

function classifyQuestion(q, counts) {
  const text = `${q.question || ""} ${q.explanation || ""}`.toLowerCase();

  const rules = [
    {
      key: "quy_tac_dao_duc",
      words: [
        "quy tắc đạo đức", "148/qđ-hđccvtq", "đạo đức hành nghề", "cạnh tranh không lành mạnh",
        "hội đồng công chứng viên toàn quốc", "quan hệ với đồng nghiệp", "quảng cáo trên phương tiện"
      ]
    },
    {
      key: "phi_thue_xu_phat",
      words: [
        "nghị định 109/2026", "nghị định số 109/2026", "xử phạt vi phạm hành chính", "phạt tiền từ",
        "tước quyền sử dụng thẻ", "thuế thu nhập cá nhân", "lệ phí trước bạ", "phí công chứng",
        "thù lao công chứng", "253/2026", "339/2026", "123/2024/nđ-cp", "phòng, chống rửa tiền", "phí khai thác"
      ]
    },
    {
      key: "chung_thuc_ho_tich",
      words: [
        "luật hộ tịch", "chứng thực bản sao", "chứng thực chữ ký", "trích lục kết hôn",
        "trích lục khai sinh", "giấy chứng tử", "xác nhận tình trạng hôn nhân", "23/2015/nđ-cp",
        "khai sinh", "đăng ký khai tử"
      ]
    },
    {
      key: "hon_nhan_gia_dinh",
      words: [
        "luật hôn nhân và gia đình", "luật hngđ", "52/2014/qh13", "vợ chồng", "tài sản chung",
        "tài sản riêng", "thời kỳ hôn nhân", "ly hôn", "nuôi con nuôi", "nhu cầu thiết yếu",
        "cấp dưỡng", "chế độ tài sản của vợ chồng"
      ]
    },
    {
      key: "doanh_nghiep_tm",
      words: [
        "luật doanh nghiệp", "59/2020/qh14", "công ty cổ phần", "công ty trách nhiệm hữu hạn",
        "công ty tnhh", "hội đồng quản trị", "đại hội đồng cổ đông", "hội đồng thành viên",
        "hợp tác xã", "17/2023/qh15", "đại diện theo pháp luật", "người có liên quan", "cổ phần", "phần vốn góp"
      ]
    },
    {
      key: "dat_dai_nha_o",
      words: [
        "luật đất đai", "31/2024/qh15", "luật nhà ở", "27/2023/qh15", "kinh doanh bất động sản",
        "29/2023/qh15", "giấy chứng nhận quyền sử dụng đất", "thu hồi đất", "bồi thường về đất",
        "nhà ở xã hội", "hình thành trong tương lai", "căn hộ chung cư", "đăng ký biến động",
        "thuê đất", "hủy hoại đất", "bảng giá đất", "96/2024/nđ-cp", "đấu giá quyền sử dụng đất"
      ]
    },
    {
      key: "cong_chung",
      words: [
        "luật công chứng", "46/2024/qh15", "04/2026/qh16", "104/2025/nđ-cp", "413/2026/nđ-cp",
        "121/2025/nđ-cp", "công chứng viên", "văn phòng công chứng", "phòng công chứng",
        "công chứng điện tử", "người làm chứng", "người phiên dịch", "lưu trữ hồ sơ công chứng",
        "cơ sở dữ liệu công chứng", "chữ ký số", "tập sự hành nghề công chứng", "lời chứng",
        "văn bản công chứng", "hiệp hội công chứng viên", "bảo hiểm trách nhiệm nghề nghiệp"
      ]
    },
    {
      key: "dan_su",
      words: [
        "bộ luật dân sự", "blds", "91/2015/qh13", "di chúc", "thừa kế", "di sản", "thế chấp",
        "tặng cho", "ủy quyền", "đại diện", "bảo đảm thực hiện nghĩa vụ", "21/2021/nđ-cp",
        "99/2022/nđ-cp", "hợp đồng thuê", "hủy bỏ hợp đồng", "đơn phương chấm dứt",
        "quyền ưu tiên mua", "bất động sản liền kề", "sở hữu chung", "thời hiệu"
      ]
    }
  ];

  for (const rule of rules) {
    if (rule.words.some(w => text.includes(w))) {
      if (SPLIT_PAIRS[rule.key]) return pickBalanced(rule.key, counts);
      return rule.key;
    }
  }
  return pickBalanced("khac", counts);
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

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { username, password, questions, dryRun = false } = req.body || {};

    const adminUser = process.env.ADMIN_USERNAME || "mainguyen";
    const adminPass = process.env.ADMIN_PASSWORD || "1234";
    if (username !== adminUser || password !== adminPass) {
      return res.status(401).json({ error: "Chỉ admin mới có quyền upload câu hỏi!" });
    }

    const token = process.env.GITHUB_TOKEN;
    const repo = process.env.GITHUB_REPO; // vd: owner/Tracnghiem-thi
    const branch = process.env.GITHUB_BRANCH || DEFAULT_BRANCH;

    if (!token || !repo) {
      return res.status(500).json({ error: "Thiếu biến môi trường GITHUB_TOKEN hoặc GITHUB_REPO trên Vercel!" });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: "Danh sách câu hỏi trống hoặc không phải mảng JSON!" });
    }

    const apiBase = `https://api.github.com/repos/${repo}`;

    const refData = await ghFetch(`${apiBase}/git/ref/heads/${encodeURIComponent(branch)}`, token);
    const latestCommitSha = refData.object.sha;
    const commitData = await ghFetch(`${apiBase}/git/commits/${latestCommitSha}`, token);
    const baseTreeSha = commitData.tree.sha;

    const fileData = {};
    const counts = {};
    const existingSigs = new Set();

    await Promise.all(
      Object.entries(TOPIC_FILES).map(async ([key, path]) => {
        const resMeta = await ghFetch(`${apiBase}/contents/${path}?ref=${encodeURIComponent(branch)}`, token);
        const rawJson = resMeta.content
          ? Buffer.from(resMeta.content, "base64").toString("utf8")
          : await (await fetch(resMeta.download_url, { headers: { Authorization: `Bearer ${token}` } })).text();
        const arr = JSON.parse(rawJson);
        if (!Array.isArray(arr)) throw new Error(`File ${path} không phải mảng JSON`);
        fileData[key] = arr;
        counts[key] = arr.length;
        for (const item of arr) {
          existingSigs.add(getQuestionSignature(item));
        }
      })
    );

    const addedByFile = {};
    const preview = [];
    let dupCount = 0;
    let invalidCount = 0;
    const seenNew = new Set();

    for (const rawQ of questions) {
      if (!rawQ || typeof rawQ !== "object") {
        invalidCount++;
        continue;
      }
      const q = normalizeQuestionItem(rawQ);
      if (!q.question || !q.a || !q.b || !["a", "b", "c", "d"].includes(q.answer)) {
        invalidCount++;
        continue;
      }
      const sig = getQuestionSignature(q);
      if (existingSigs.has(sig) || seenNew.has(sig)) {
        dupCount++;
        continue;
      }
      seenNew.add(sig);

      const targetKey = classifyQuestion(q, counts);
      fileData[targetKey].push(q);
      counts[targetKey] = (counts[targetKey] || 0) + 1;
      addedByFile[targetKey] = (addedByFile[targetKey] || 0) + 1;

      if (preview.length < 100) {
        preview.push({
          file: targetKey,
          answer: q.answer.toUpperCase(),
          question: q.question.slice(0, 120)
        });
      }
    }

    const totalAdded = Object.values(addedByFile).reduce((a, b) => a + b, 0);

    if (dryRun || totalAdded === 0) {
      return res.status(200).json({
        dryRun: true,
        inputCount: questions.length,
        totalAdded,
        dupCount,
        invalidCount,
        addedByFile,
        preview
      });
    }

    const treeItems = [];
    for (const key of Object.keys(addedByFile)) {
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

    const summary = Object.entries(addedByFile).map(([k, v]) => `${k}:+${v}`).join(", ");
    const newCommit = await ghFetch(`${apiBase}/git/commits`, token, {
      method: "POST",
      body: JSON.stringify({
        message: `Thêm ${totalAdded} câu hỏi mới (${summary})`,
        tree: newTree.sha,
        parents: [latestCommitSha]
      })
    });

    await ghFetch(`${apiBase}/git/refs/heads/${encodeURIComponent(branch)}`, token, {
      method: "PATCH",
      body: JSON.stringify({ sha: newCommit.sha })
    });

    return res.status(200).json({
      dryRun: false,
      inputCount: questions.length,
      totalAdded,
      dupCount,
      invalidCount,
      addedByFile,
      commitSha: newCommit.sha,
      commitUrl: `https://github.com/${repo}/commit/${newCommit.sha}`
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
