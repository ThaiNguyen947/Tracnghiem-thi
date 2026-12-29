const crypto = require("crypto");
const { anonymizeQuestionItem } = require("./anonymizer");

const USERS = [
  { username: "mainguyen", password: "1234", role: "admin" },
  { username: "ALONG", password: "1112233", role: "user" },
  { username: "TEST", password: "11", role: "user" },
  { username: "CHINH@", password: "1112233", role: "user" },
  { username: "AHOANG@", password: "1112233", role: "user" },
  { username: "HOANG2@", password: "1112233", role: "user" },
  { username: "HOANG3@", password: "1112233", role: "user" }
];

const FIREBASE_URL = "https://thi-trac-nghiem-ce1d4-default-rtdb.asia-southeast1.firebasedatabase.app";
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const TOKEN_SECRET = process.env.SESSION_SECRET || crypto
  .createHash("sha256")
  .update(JSON.stringify(USERS) + "|tracnghiem-auth-v1")
  .digest("hex");

function signAuthToken(user) {
  const payloadObj = {
    u: user.username,
    r: user.role,
    iat: Date.now(),
    exp: user.role === "admin" ? null : (Date.now() + TOKEN_TTL_MS)
  };
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function verifyAuthToken(token, expectedUsername) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data || !data.u) return null;
    if (data.r !== "admin" && (!data.exp || Date.now() > data.exp)) return null;
    if (expectedUsername && data.u !== expectedUsername) return null;
    return USERS.find(x => x.username === data.u && x.role === data.r) || null;
  } catch (e) {
    return null;
  }
}

function safeEqualText(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// Ẩn danh tên riêng khi xuất câu hỏi & giải thích (không làm thay đổi dữ liệu gốc hay _id)
function anonymizeForDisplay(q) {
  try {
    const normalized = {
      ...q,
      question: q.question || q.cauhoi || "",
      a: q.a || q.A || q.Một || "",
      b: q.b || q.B || "",
      c: q.c || q.C || "",
      d: q.d || q.D || "",
      explanation: q.explanation || q.giảithích || ""
    };
    return anonymizeQuestionItem(normalized);
  } catch (e) {
    return q;
  }
}

function hasFullQuestionAccess(user) {
  if (!user) return false;
  return user.role === "admin" || user.username === "ALONG";
}

// Tỷ lệ lấy trên vùng 50% mặc định cố định của từng file cho các user thường khác
function getUserSubRatio(user) {
  if (!user || hasFullQuestionAccess(user)) return 1;
  const u = user.username || "";
  if (u.includes("1")) return 0.70; // 70% của vùng 50% mặc định
  if (u.includes("2")) return 0.55; // 55% của vùng 50% mặc định
  if (u.includes("3")) return 0.40; // 40% của vùng 50% mặc định
  return 1; // 100% của vùng 50% mặc định
}


// Không đảo thứ tự đáp án với các câu có tham chiếu chéo (ví dụ: "Cả a và b đều đúng", "Tất cả các đáp án trên"...)
function shouldKeepOptionOrder(options) {
  const combined = options.map(o => (o.text || "").toString().toLowerCase()).join(" | ");
  const refPatterns = [
    /(?:cả|tất cả|các|những|hai|ba|mọi)\s+(?:đáp án|phương án|ý|câu|trường hợp)\s*(?:trên|nêu trên|đều)/i,
    /\b(?:cả|chọn|gồm)\s*(?:hai|ba|2|3)?\s*(?:[abcd]\s*(?:,|và|hoặc|&|\/)\s*)+[abcd]\b/i,
    /\b[abcd]\s*(?:và|&|hoặc)\s*[abcd]\s+(?:đều|đúng|sai|là)\b/i,
    /\b(?:tất cả|cả\s*(?:hai|ba|2|3|bốn|4))\s+(?:đều\s+)?(?:đúng|sai)\b/i,
    /\b(?:đáp án|phương án|ý|lựa chọn)\s+(?:[abcd]|trên|khác)\b/i,
    /\bkhông\s+(?:có\s+)?(?:đáp án|phương án|ý|câu)\s+nào\b/i,
    /\b(?:a|b|c|d)\s*,\s*(?:b|c|d)\s*(?:,|và)\s*(?:c|d)\b/i
  ];
  return refPatterns.some(re => re.test(combined));
}

function shuffle(arr) {
  let a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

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

  if (!stem && opts.every(o => !o)) {
    return `__raw_${q._id}`;
  }
  return `${stem}||${opts.join("|")}`;
}

let CACHED_QUESTIONS = null;
let CACHED_DUPLICATE_REPORT = null;

function loadAllQuestions() {
  if (CACHED_QUESTIONS) return CACHED_QUESTIONS;

  const sources = {
    cong_chung_p1: require('./theo_chu_de/01_cong_chung_phan1.json'),
    cong_chung_p2: require('./theo_chu_de/01_cong_chung_phan2.json'),
    quy_tac_dao_duc: require('./theo_chu_de/02_quy_tac_dao_duc.json'),
    dan_su_p1: require('./theo_chu_de/03_dan_su_phan1.json'),
    dan_su_p2: require('./theo_chu_de/03_dan_su_phan2.json'),
    dat_dai_nha_o_p1: require('./theo_chu_de/04_dat_dai_nha_o_phan1.json'),
    dat_dai_nha_o_p2: require('./theo_chu_de/04_dat_dai_nha_o_phan2.json'),
    hon_nhan_gia_dinh: require('./theo_chu_de/05_hon_nhan_gia_dinh.json'),
    doanh_nghiep_tm: require('./theo_chu_de/06_doanh_nghiep_thuong_mai.json'),
    chung_thuc_ho_tich: require('./theo_chu_de/07_chung_thuc_ho_tich.json'),
    phi_thue_xu_phat: require('./theo_chu_de/08_phi_thue_xu_phat.json'),
    khac_p1: require('./theo_chu_de/09_khac_phan1.json'),
    khac_p2: require('./theo_chu_de/09_khac_phan2.json'),
    luat_moi_2025_2026: require('./theo_chu_de/luat_moi_2025-2026.json')
  };

  let allQuestions = [];
  for (const [fileTag, content] of Object.entries(sources)) {
    if (!Array.isArray(content)) continue;
    const validItems = content
      .filter(q => q && typeof q === "object")
      .map((q, idx) => ({
        ...q,
        _id: `${fileTag}_${idx}`,
        fileSource: fileTag
      }));
    allQuestions = allQuestions.concat(validItems);
  }

  const sigMap = new Map();
  const uniqueQuestions = [];
  let removedCount = 0;

  for (const q of allQuestions) {
    const sig = getQuestionSignature(q);
    if (sigMap.has(sig)) {
      sigMap.get(sig).daBo.push(q._id);
      removedCount++;
      continue;
    }
    sigMap.set(sig, {
      giuLai: q._id,
      daBo: [],
      cauHoi: (q.question || q.cauhoi || "").toString().slice(0, 100)
    });
    uniqueQuestions.push(q);
  }

  const duplicateList = [...sigMap.values()]
    .filter(item => item.daBo.length > 0)
    .map(item => ({
      "Giữ lại": item.giuLai,
      "Đã bỏ": item.daBo.join(", "),
      "Số bản trùng": item.daBo.length,
      "Nội dung": item.cauHoi
    }));

  CACHED_QUESTIONS = uniqueQuestions;
  CACHED_DUPLICATE_REPORT = {
    tongGoc: allQuestions.length,
    conLai: uniqueQuestions.length,
    daBo: removedCount,
    danhSach: duplicateList
  };

  return uniqueQuestions;
}

// Chuẩn hóa correctIds kể cả khi Firebase trả về dạng Object do khuyết index
function normalizeCorrectIds(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (typeof raw === "object") return Object.values(raw).filter(Boolean);
  return [];
}

// Đọc tiến độ Admin trực tiếp từ Firebase (KHÔNG nuốt lỗi về [] để tránh mất dữ liệu)
async function getAdminCloudProgress(username) {
  const key = encodeURIComponent(username).replace(/\./g, '%2E');
  const res = await fetch(`${FIREBASE_URL}/progress_v2/${key}.json`);
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Không đọc được dữ liệu Firebase (HTTP ${res.status}): ${errText}`);
  }
  const data = await res.json();
  if (!data) {
    return { correctIds: [], stats: {}, excludedIds: [] };
  }
  return {
    correctIds: normalizeCorrectIds(data.correctIds),
    stats: (data.stats && typeof data.stats === "object") ? data.stats : {},
    excludedIds: normalizeCorrectIds(data.excludedIds)
  };
}

// Ghi tiến độ Admin trực tiếp lên Firebase (kiểm tra res.ok đầy đủ, luôn bảo toàn excludedIds)
async function saveAdminCloudProgress(username, correctIds, stats, excludedIds = []) {
  const key = encodeURIComponent(username).replace(/\./g, '%2E');
  const res = await fetch(`${FIREBASE_URL}/progress_v2/${key}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      correctIds,
      stats,
      excludedIds: normalizeCorrectIds(excludedIds),
      updatedAt: Date.now()
    })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Không lưu được dữ liệu Firebase (HTTP ${res.status}): ${errText}`);
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { action, username, password, authToken, userStats = {}, correctPool = [], answers = {}, questionList = [], questionId, excluded } = req.body || {};

    let currentUser = null;
    let issuedToken = null;

    if (action === 'login') {
      currentUser = USERS.find(x => x.username === username && safeEqualText(x.password, password));
      if (!currentUser) return res.status(401).json({ error: "Sai tài khoản hoặc mật khẩu!" });
      issuedToken = signAuthToken(currentUser);
    } else {
      const headerToken = (req.headers && req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
      const tokenToVerify = authToken || headerToken;
      currentUser = verifyAuthToken(tokenToVerify, username);
      if (!currentUser) {
        return res.status(401).json({ error: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn! Vui lòng đăng nhập lại." });
      }
      issuedToken = signAuthToken(currentUser);
    }

    const allData = loadAllQuestions();
    if (allData.length === 0) {
      return res.status(500).json({ error: "Server không đọc được dữ liệu câu hỏi!" });
    }

    const fullAccess = hasFullQuestionAccess(currentUser);

    // Chỉ riêng ALONG (cùng admin) được truy cập toàn bộ bộ đề không giới hạn; các user khác giữ nguyên như cũ
    const accessibleData = fullAccess
      ? allData
      : allData.filter(q => !["pbd", "pdb"].includes((q.fileSource || "").toLowerCase()));

    const subRatio = getUserSubRatio(currentUser);
    let allowedData = [];
    const fileKeys = [...new Set(accessibleData.map(q => q.fileSource))];

    fileKeys.forEach(fileKey => {
      const fileAll = accessibleData.filter(q => q.fileSource === fileKey);
      if (fullAccess) {
        allowedData = allowedData.concat(fileAll);
        return;
      }

      // 1. Vùng 50% mặc định cố định đầu mỗi file (không bao giờ lấn sang 50% còn lại)
      const base50Count = Math.max(1, Math.floor(fileAll.length * 0.50));
      const base50Pool = fileAll.slice(0, base50Count);

      // 2. Lấy tỷ lệ (70% / 55% / 40% / 100%) ngay trong vùng 50% mặc định cố định
      const subCount = Math.max(1, Math.floor(base50Pool.length * subRatio));
      allowedData = allowedData.concat(base50Pool.slice(0, subCount));
    });

    // ================= ẨN VĨNH VIỄN CÂU HỎI (CHỈ ADMIN) =================
    if (action === 'toggleExclude') {
      if (currentUser.role !== "admin") {
        return res.status(403).json({ error: "Chỉ tài khoản Admin mới có quyền sử dụng chức năng này!" });
      }
      if (!questionId || typeof questionId !== "string") {
        return res.status(400).json({ error: "Thiếu mã câu hỏi cần cập nhật!" });
      }
      const cloud = await getAdminCloudProgress(currentUser.username);
      const excludedSet = new Set(cloud.excludedIds || []);
      const shouldExclude = Boolean(excluded);
      if (shouldExclude) excludedSet.add(questionId);
      else excludedSet.delete(questionId);

      const updatedExcludedIds = Array.from(excludedSet);
      await saveAdminCloudProgress(currentUser.username, cloud.correctIds, cloud.stats, updatedExcludedIds);

      return res.status(200).json({
        ok: true,
        questionId,
        excluded: shouldExclude,
        excludedCount: updatedExcludedIds.length,
        authToken: issuedToken
      });
    }

    // ================= BỐC ĐỀ =================
    if (action === 'start' || action === 'login') {
      let activeCorrectIds = [];
      let activeStats = {};
      let activeExcludedIds = [];

      // Nếu là Admin -> Lấy trực tiếp từ Firebase trên Server, không dùng dữ liệu cũ từ trình duyệt
      if (currentUser.role === "admin") {
        const cloud = await getAdminCloudProgress(currentUser.username);
        activeCorrectIds = cloud.correctIds;
        activeStats = cloud.stats;
        activeExcludedIds = cloud.excludedIds || [];
      } else {
        activeCorrectIds = Array.isArray(correctPool) ? [...correctPool] : [];
        activeStats = (userStats && typeof userStats === "object") ? userStats : {};
      }

      // Loại vĩnh viễn các câu Admin đã tích ẩn hoặc gắn disabled trong JSON (chỉ áp dụng cho Admin)
      const excludedSet = new Set(activeExcludedIds);
      if (currentUser.role === "admin") {
        allowedData = allowedData.filter(q => !q.disabled && !excludedSet.has(q._id));
      }

      const baseLimit = currentUser.role === "admin" ? 50 : 100;
      const targetLimit = Math.min(baseLimit, allowedData.length);

      const correctSet = new Set(activeCorrectIds);
      let poolCheck = allowedData.filter(q => !correctSet.has(q._id));
      let resetPool = false;

      if (poolCheck.length === 0 && allowedData.length > 0) {
        activeCorrectIds = [];
        activeStats = {};
        correctSet.clear();
        resetPool = true;
        if (currentUser.role === "admin") {
          // Reset vòng đề nhưng TUYỆT ĐỐI giữ nguyên danh sách câu đã ẩn vĩnh viễn
          await saveAdminCloudProgress(currentUser.username, [], {}, activeExcludedIds);
        }
      }

      const workingData = allowedData.map(q => {
        const st = activeStats[q._id] || {};
        return {
          ...q,
          weight: resetPool ? 1 : (st.w || 1),
          wrongCount: resetPool ? 0 : (st.wr || 0)
        };
      });

      const totalInStore = workingData.length || 1;
      let khoFile = {};
      let chiTieu = {};

      fileKeys.forEach(fileKey => {
        let tongKhoPhan = workingData.filter(q => q.fileSource === fileKey).length;
        let quota = Math.round((tongKhoPhan / totalInStore) * targetLimit);
        if (quota === 0 && tongKhoPhan > 0) quota = 1;
        chiTieu[fileKey] = quota;

        let fQs = shuffle(workingData.filter(q => q.fileSource === fileKey && !correctSet.has(q._id)));
        let wrongQs = fQs.filter(q => q.weight > 1 || q.wrongCount > 0);
        let normalQs = fQs.filter(q => !(q.weight > 1 || q.wrongCount > 0));
        khoFile[fileKey] = [...wrongQs, ...normalQs];
      });

      let selected = [];
      fileKeys.forEach((fileKey, i) => {
        let take = khoFile[fileKey].splice(0, chiTieu[fileKey]);
        selected = selected.concat(take);
        if (take.length < chiTieu[fileKey]) {
          let missing = chiTieu[fileKey] - take.length;
          let step = 1;
          while (missing > 0 && step < fileKeys.length) {
            let nextKey = fileKeys[(i + step) % fileKeys.length];
            if (khoFile[nextKey]?.length > 0) {
              let add = khoFile[nextKey].splice(0, Math.min(missing, khoFile[nextKey].length));
              selected = selected.concat(add);
              missing -= add.length;
            }
            step++;
          }
        }
      });

      if (selected.length < targetLimit) {
        let extraPool = [];
        fileKeys.forEach(k => extraPool = extraPool.concat(khoFile[k]));
        selected = selected.concat(shuffle(extraPool).slice(0, targetLimit - selected.length));
      }

      selected = shuffle(selected).slice(0, targetLimit);

      const clientQuestions = selected.map(q => {
        const displayQ = anonymizeForDisplay(q);
        let options = [
          { text: displayQ.a || displayQ.A || displayQ.Một || "", key: 'a' },
          { text: displayQ.b || displayQ.B || "", key: 'b' },
          { text: displayQ.c || displayQ.C || "", key: 'c' },
          { text: displayQ.d || displayQ.D || "", key: 'd' }
        ];
        let shuffledOpts = shouldKeepOptionOrder(options) ? options : shuffle(options);

        return {
          _id: q._id,
          question: displayQ.question || displayQ.cauhoi || "",
          optionOrder: shuffledOpts.map(o => o.key),
          optionsText: shuffledOpts.map(o => o.text),
          fileSource: currentUser.role === 'admin' ? q.fileSource : undefined
        };
      });

      let adminReport = null;
      if (currentUser.role === "admin") {
        adminReport = {};
        let tongLay = 0, tongSai = 0;
        fileKeys.forEach(fk => {
          const khoPhan = workingData.filter(q => q.fileSource === fk).length;
          const daLay = selected.filter(q => q.fileSource === fk);
          const soSai = daLay.filter(q => q.weight > 1 || q.wrongCount > 0).length;
          adminReport[fk] = {
            "Tổng kho (câu)": khoPhan,
            "Đã lấy (câu)": daLay.length,
            "Tỷ lệ trong đề": ((daLay.length / (clientQuestions.length || 1)) * 100).toFixed(1) + "%",
            "Tỷ lệ / kho phần": khoPhan ? ((daLay.length / khoPhan) * 100).toFixed(1) + "%" : "0.0%",
            "Câu sai làm lại": soSai
          };
          tongLay += daLay.length;
          tongSai += soSai;
        });
        adminReport["TỔNG CỘNG"] = {
          "Tổng kho (câu)": workingData.length,
          "Đã lấy (câu)": tongLay,
          "Tỷ lệ trong đề": "100%",
          "Tỷ lệ / kho phần": workingData.length ? ((tongLay / workingData.length) * 100).toFixed(1) + "%" : "0.0%",
          "Câu sai làm lại": tongSai
        };
      }

      const activeAllowedIds = new Set(allowedData.map(q => q._id));
      const effectiveCorrectCount = currentUser.role === "admin"
        ? Array.from(correctSet).filter(id => activeAllowedIds.has(id)).length
        : Array.from(correctSet).filter(id => !excludedSet.has(id)).length;

      return res.status(200).json({
        user: { username: currentUser.username, role: currentUser.role },
        authToken: issuedToken,
        questions: clientQuestions,
        totalAllowedCount: workingData.length,
        totalCorrectCount: effectiveCorrectCount,
        excludedCount: currentUser.role === "admin" ? excludedSet.size : 0,
        resetPool,
        adminReport,
        duplicateReport: currentUser.role === "admin" ? CACHED_DUPLICATE_REPORT : null
      });
    }

    // ================= NỘP BÀI & CHẤM ĐIỂM =================
    if (action === 'submit') {
      let correct = 0, wrong = 0, submittedCount = 0;
      const indexMap = { a: 0, b: 1, c: 2, d: 3 };

      const gradedResults = (Array.isArray(questionList) ? questionList : []).map((clientQ, idx) => {
        const originalQ = accessibleData.find(x => x._id === clientQ._id);
        if (!originalQ) return null;

        const displayOriginalQ = anonymizeForDisplay(originalQ);

        let rawCorrectKey = (originalQ.answer || originalQ.trảlời || "").toString().trim().toLowerCase();
        if (rawCorrectKey === "một") rawCorrectKey = "a";

        const newCorrectIdx = clientQ.optionOrder.indexOf(rawCorrectKey);
        const letters = ['a', 'b', 'c', 'd'];
        const correctLetter = letters[newCorrectIdx] || 'a';

        const userAns = ((answers && answers[idx]) || "").toString().trim().toLowerCase();
        const isDone = userAns !== "";
        const isCorrect = isDone && (userAns === correctLetter);

        if (isDone) {
          submittedCount++;
          if (isCorrect) correct++;
          else wrong++;
        } else {
          wrong++;
        }

        return {
          _id: clientQ._id,
          question: clientQ.question,
          fileSource: currentUser.role === 'admin' ? originalQ.fileSource : undefined,
          userAns,
          userAnsText: isDone ? `${userAns.toUpperCase()}. ${clientQ.optionsText[indexMap[userAns]]}` : "Chưa chọn đáp án",
          correctLetter,
          correctText: `${correctLetter.toUpperCase()}. ${clientQ.optionsText[newCorrectIdx]}`,
          isDone,
          isCorrect,
          explanation: displayOriginalQ.explanation || displayOriginalQ.giảithích || "Chưa có giải thích."
        };
      }).filter(Boolean);

      let totalCorrectInStore = 0;
      let effectiveAllowedCount = allowedData.length;
      let excludedCount = 0;

      // Nếu là Admin -> Server đọc bản mới nhất từ Firebase, cập nhật điểm và ghi lại ngay lập tức (giữ nguyên excludedIds)
      if (currentUser.role === "admin") {
        const cloud = await getAdminCloudProgress(currentUser.username);
        const correctSet = new Set(cloud.correctIds);
        const stats = cloud.stats || {};
        const excludedIds = cloud.excludedIds || [];
        const excludedSet = new Set(excludedIds);

        gradedResults.forEach(item => {
          if (!item.isDone) return;
          const qId = item._id;
          let st = stats[qId] || { w: 1, cr: 0, wr: 0 };

          if (item.isCorrect) {
            st.cr = (st.cr || 0) + 1;
            st.w = Math.max(1, Number(((st.w || 1) - 0.3).toFixed(2)));
            correctSet.add(qId);
          } else {
            st.wr = (st.wr || 0) + 1;
            st.w = Math.min(10, Number(((st.w || 1) + 1.2).toFixed(2)));
            correctSet.delete(qId);
          }
          stats[qId] = st;
        });

        const updatedCorrectIds = Array.from(correctSet);
        await saveAdminCloudProgress(currentUser.username, updatedCorrectIds, stats, excludedIds);

        const activeAllowed = allowedData.filter(q => !q.disabled && !excludedSet.has(q._id));
        effectiveAllowedCount = activeAllowed.length;
        const activeAllowedIds = new Set(activeAllowed.map(q => q._id));
        totalCorrectInStore = updatedCorrectIds.filter(id => activeAllowedIds.has(id)).length;
        excludedCount = excludedSet.size;
      }

      return res.status(200).json({
        correct,
        wrong,
        submittedCount,
        totalAllowedCount: effectiveAllowedCount,
        totalCorrectCount: totalCorrectInStore,
        excludedCount,
        results: gradedResults
      });
    }

    return res.status(400).json({ error: "Action không hợp lệ" });
  } catch (err) {
    return res.status(500).json({ error: "Lỗi xử lý server: " + err.message });
  }
};
