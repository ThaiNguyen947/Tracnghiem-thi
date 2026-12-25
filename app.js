(function () {
  let questions = [];
  let gradedResults = [];
  let totalAllowedInStore = 0;
  let adminExcludedIds = new Set();
  let adminExcludedCount = 0;

  let index = 0;
  let answers = {};
  let timer;
  let inactivityChecker;
  let time = 60 * 60;
  let currentFilter = 'all';
  let isProtectionEnabled = false;
  let devToolsWatcher = null;
  let devToolsViolationCount = 0;
  let isDevToolsOpenState = false;
  let isDevToolsHardLocked = false;

  const app = document.getElementById("app");
  const FIREBASE_URL = "https://thi-trac-nghiem-ce1d4-default-rtdb.asia-southeast1.firebasedatabase.app";
  const API_URL = "/api/exam";
  const INACTIVITY_LIMIT_MS = 12 * 60 * 60 * 1000;

  // ================= CHẾ ĐỘ NỀN TỐI BAN ĐÊM =================
  let uiDarkMode = localStorage.getItem("uiDarkMode") === "1";

  function applyDisplayPrefs() {
    try {
      if (document.body) {
        document.body.classList.toggle("dark-mode", uiDarkMode);
      }
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute("content", uiDarkMode ? "#0f172a" : "#b30000");
      }
      document.querySelectorAll(".btn-dark-toggle").forEach(btn => {
        btn.innerText = uiDarkMode ? "☀️ Sáng" : "🌙 Tối";
      });
    } catch (e) {}
  }

  window.toggleDarkMode = function () {
    uiDarkMode = !uiDarkMode;
    localStorage.setItem("uiDarkMode", uiDarkMode ? "1" : "0");
    applyDisplayPrefs();
  };

  applyDisplayPrefs();

  function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(url, { ...options, signal: controller.signal })
      .finally(() => clearTimeout(id));
  }

  function getDeviceId() {
    let id = localStorage.getItem("deviceId");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("deviceId", id);
    }
    return id;
  }

  function safeKey(username) {
    return encodeURIComponent(username).replace(/\./g, '%2E');
  }

  // ================= TỰ ĐỘNG LƯU & KHÔI PHỤC BÀI THI + CHỐNG THOÁT NHẦM MOBILE =================
  let isBackGuardArmed = false;
  let isGestureBackGuardArmed = false;
  let lastBackAttemptAt = 0;

  function showBackToast(msg) {
    try {
      let toast = document.getElementById("exam-back-toast");
      if (!toast) {
        toast = document.createElement("div");
        toast.id = "exam-back-toast";
        toast.style.cssText = [
          "position: fixed",
          "left: 50%",
          "bottom: max(22px, env(safe-area-inset-bottom))",
          "transform: translateX(-50%)",
          "background: rgba(17, 24, 39, 0.92)",
          "color: #fff",
          "padding: 10px 16px",
          "border-radius: 999px",
          "font-size: 13px",
          "font-weight: 600",
          "z-index: 99999",
          "max-width: 90vw",
          "text-align: center",
          "box-shadow: 0 6px 20px rgba(0,0,0,0.28)",
          "pointer-events: none",
          "transition: opacity 0.25s ease"
        ].join(";");
        document.body.appendChild(toast);
      }
      toast.innerText = msg;
      toast.style.opacity = "1";
      clearTimeout(toast._hideTimer);
      toast._hideTimer = setTimeout(() => {
        toast.style.opacity = "0";
      }, 2400);
    } catch (e) {}
  }

  function armGestureBackGuard() {
    if (!isExamActive() || isGestureBackGuardArmed) return;
    try {
      if (window.history && window.history.pushState) {
        window.history.pushState({ examGuard: true, gesture: true }, "", window.location.href);
        isGestureBackGuardArmed = true;
        isBackGuardArmed = true;
      }
    } catch (e) {}
  }

  ["touchstart", "click"].forEach(evt => {
    window.addEventListener(evt, armGestureBackGuard, { passive: true });
  });

  // Chặn cử chỉ vuốt mép trái/phải thoát trang trên iOS Safari & PWA
  let iosSwipeStartX = 0;
  let iosSwipeStartY = 0;
  window.addEventListener("touchstart", (e) => {
    if (!isExamActive() || !e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    iosSwipeStartX = t.clientX;
    iosSwipeStartY = t.clientY;
    const edgeZone = 20;
    const isInteractive = e.target && e.target.closest && e.target.closest("button, input, label, a, select");
    if (!isInteractive && (t.clientX <= edgeZone || t.clientX >= (window.innerWidth - edgeZone))) {
      e.preventDefault();
    }
  }, { passive: false });

  window.addEventListener("touchmove", (e) => {
    if (!isExamActive() || !e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = Math.abs(t.clientX - iosSwipeStartX);
    const dy = Math.abs(t.clientY - iosSwipeStartY);
    if (dx > 12 && dx > dy * 1.2) {
      e.preventDefault();
    }
  }, { passive: false });

  function getExamStorageKey(username) {
    if (!username) {
      try {
        const u = JSON.parse(localStorage.getItem("user") || "null");
        username = u && u.username;
      } catch (e) {}
    }
    return username ? `activeExamState_${safeKey(username)}` : null;
  }

  function isExamActive() {
    return Array.isArray(questions) && questions.length > 0 && Boolean(document.getElementById("time")) && Boolean(document.getElementById("nav"));
  }

  function saveExamProgress() {
    try {
      const u = JSON.parse(localStorage.getItem("user") || "null");
      if (!u || !u.username || !Array.isArray(questions) || questions.length === 0) return;
      const key = getExamStorageKey(u.username);
      if (!key) return;
      const payload = {
        username: u.username,
        questions,
        totalAllowedInStore,
        adminExcludedIds: Array.from(adminExcludedIds || []),
        adminExcludedCount,
        answers,
        index,
        time,
        savedAt: Date.now()
      };
      localStorage.setItem(key, JSON.stringify(payload));
    } catch (e) {
      console.warn("Không thể lưu tạm bài thi:", e);
    }
  }

  function clearExamProgress(username) {
    try {
      const key = getExamStorageKey(username);
      if (key) localStorage.removeItem(key);
    } catch (e) {}
  }

  function restoreExamProgress(username) {
    try {
      const key = getExamStorageKey(username);
      if (!key) return false;
      const raw = localStorage.getItem(key);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (!saved || saved.username !== username) return false;
      if (!Array.isArray(saved.questions) || saved.questions.length === 0) return false;
      if (typeof saved.time !== "number" || saved.time <= 0) {
        localStorage.removeItem(key);
        return false;
      }
      if (saved.savedAt && (Date.now() - saved.savedAt) > INACTIVITY_LIMIT_MS) {
        localStorage.removeItem(key);
        return false;
      }

      questions = saved.questions;
      totalAllowedInStore = saved.totalAllowedInStore || questions.length;
      adminExcludedIds = new Set(Array.isArray(saved.adminExcludedIds) ? saved.adminExcludedIds : []);
      adminExcludedCount = saved.adminExcludedCount || 0;
      answers = saved.answers && typeof saved.answers === "object" ? saved.answers : {};
      index = Math.min(Math.max(0, Number(saved.index) || 0), questions.length - 1);
      time = saved.time;
      return true;
    } catch (e) {
      return false;
    }
  }

  function armBackGuard() {
    try {
      if (document.documentElement) {
        document.documentElement.style.overscrollBehaviorX = "none";
        document.documentElement.style.overscrollBehaviorY = "contain";
      }
      if (document.body) {
        document.body.style.overscrollBehaviorX = "none";
        document.body.style.overscrollBehaviorY = "contain";
      }
      if (!isBackGuardArmed && window.history && window.history.pushState) {
        window.history.pushState({ examGuard: true }, "", window.location.href);
        isBackGuardArmed = true;
      }
    } catch (e) {}
  }

  window.addEventListener("popstate", () => {
    if (!isExamActive()) {
      isBackGuardArmed = false;
      isGestureBackGuardArmed = false;
      return;
    }
    saveExamProgress();
    const now = Date.now();
    if (now - lastBackAttemptAt > 2500) {
      lastBackAttemptAt = now;
      try {
        window.history.pushState({ examGuard: true, gesture: true }, "", window.location.href);
      } catch (e) {}
      showBackToast("🔒 Đã chặn vuốt thoát nhầm (bài đã lưu). Vuốt lại trong 2 giây để thoát.");
    } else {
      isBackGuardArmed = false;
      isGestureBackGuardArmed = false;
      window.history.back();
    }
  });

  window.addEventListener("pagehide", () => {
    if (isExamActive()) saveExamProgress();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && isExamActive()) saveExamProgress();
  });
  window.addEventListener("beforeunload", (e) => {
    if (isExamActive()) {
      saveExamProgress();
      e.preventDefault();
      e.returnValue = "";
    }
  });

  // ================= QUẢN LÝ THỜI GIAN KHÔNG HOẠT ĐỘNG (12 GIỜ) =================
  function updateLastActivity() {
    if (localStorage.getItem("user")) {
      localStorage.setItem("lastActiveTime", Date.now().toString());
    }
  }

  function isSessionExpiredByInactivity() {
    try {
      const u = JSON.parse(localStorage.getItem("user") || "null");
      if (u && u.role === "admin") return false;
    } catch (e) {}
    const lastActive = Number(localStorage.getItem("lastActiveTime") || 0);
    if (!lastActive) return false;
    return (Date.now() - lastActive) > INACTIVITY_LIMIT_MS;
  }

  function forceLogoutDueToInactivity() {
    try {
      const u = JSON.parse(localStorage.getItem("user") || "null");
      if (u && u.role === "admin") return;
    } catch (e) {}
    clearInterval(timer);
    clearInterval(inactivityChecker);
    clearExamProgress();
    localStorage.removeItem("user");
    localStorage.removeItem("authToken");
    localStorage.removeItem("lastActiveTime");
    alert("⏰ Phiên đăng nhập đã hết hạn do không làm bài trong 12 giờ. Vui lòng đăng nhập lại!");
    showLogin();
  }

  function startInactivityWatcher() {
    clearInterval(inactivityChecker);
    ["click", "keydown", "touchstart"].forEach(evt => {
      window.removeEventListener(evt, updateLastActivity);
      window.addEventListener(evt, updateLastActivity, { passive: true });
    });

    inactivityChecker = setInterval(() => {
      if (localStorage.getItem("user") && isSessionExpiredByInactivity()) {
        forceLogoutDueToInactivity();
      }
    }, 60 * 1000);
  }

  // ================= ĐĂNG XUẤT CHỦ ĐỘNG =================
  window.logout = function () {
    if (!confirm("Bạn có chắc chắn muốn thoát đăng nhập không?")) return;
    clearExamProgress();
    clearInterval(timer);
    clearInterval(inactivityChecker);
    localStorage.removeItem("user");
    localStorage.removeItem("authToken");
    localStorage.removeItem("lastActiveTime");
    document.body.style.backgroundColor = "";
    document.body.style.padding = "";
    removeSubAccountVisualOverlays();
    showLogin();
  };

  // ================= GIAO DIỆN ĐĂNG NHẬP =================
  function showLogin() {
    clearInterval(timer);
    clearInterval(inactivityChecker);
    removeSubAccountVisualOverlays();
    document.getElementById("loginBox").style.display = "block";
    if (app) {
      app.style.display = "none";
      app.style.filter = "none";
      app.style.visibility = "visible";
    }
    document.getElementById("loginBox").innerHTML = `
      <div class="box" style="max-width:400px;text-align:center;margin-top:120px">
        <h2>Đăng nhập hệ thống</h2>
        <input id="u" placeholder="Tài khoản" style="width:100%;padding:10px;margin:5px 0">
        <input id="p" type="password" placeholder="Mật khẩu" style="width:100%;padding:10px;margin:5px 0">
        <button id="btnLogin" onclick="login()" class="btn">Đăng nhập</button>
      </div>
    `;
  }

  // ================= XỬ LÝ ĐĂNG NHẬP + LẤY ĐỀ 1 LẦN DUY NHẤT =================
  window.login = async function () {
    let u = document.getElementById("u").value.trim();
    let p = document.getElementById("p").value.trim();
    if (!u || !p) return alert("Vui lòng nhập đầy đủ tài khoản và mật khẩu!");

    let btn = document.getElementById("btnLogin");
    if (btn) {
      btn.innerText = "Đang vào thi...";
      btn.disabled = true;
    }

    try {
      let deviceId = getDeviceId();
      const key = safeKey(u);

      const savedStats = JSON.parse(localStorage.getItem("userStats") || "{}");
      const correctPool = JSON.parse(localStorage.getItem("correctPool") || "[]");

      const [authRes, fbRes] = await Promise.all([
        fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "login",
            username: u,
            password: p,
            userStats: savedStats,
            correctPool: correctPool
          })
        }),
        fetchWithTimeout(`${FIREBASE_URL}/sessions/${key}.json`, {}, 5000).catch(() => null)
      ]);

      const data = await authRes.json();

      if (!authRes.ok) {
        if (btn) { btn.innerText = "Đăng nhập"; btn.disabled = false; }
        return alert(data.error || "Sai tài khoản hoặc mật khẩu!");
      }

      const user = data.user;

      if (user.role !== "admin" && fbRes) {
        const remoteSession = await fbRes.json();

        if (remoteSession && remoteSession.isLocked) {
          if (btn) { btn.innerText = "Đăng nhập"; btn.disabled = false; }
          return alert("TÀI KHOẢN ĐÃ BỊ KHÓA VĨNH VIỄN do đăng nhập trên thiết bị khác. Vui lòng liên hệ Admin!");
        }

        if (remoteSession && remoteSession.deviceId !== deviceId) {
          await fetchWithTimeout(`${FIREBASE_URL}/sessions/${key}.json`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              username: user.username,
              deviceId: remoteSession.deviceId,
              isLocked: true,
              lockedAt: new Date().toLocaleString("vi-VN")
            })
          }, 5000).catch(() => {});
          if (btn) { btn.innerText = "Đăng nhập"; btn.disabled = false; }
          return alert("CẢNH BÁO: Phát hiện đăng nhập trên thiết bị lạ. Tài khoản của bạn đã bị KHÓA VĨNH VIỄN!");
        }

        fetchWithTimeout(`${FIREBASE_URL}/sessions/${key}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: user.username,
            deviceId: deviceId,
            isLocked: false,
            lastLogin: new Date().toLocaleString("vi-VN")
          })
        }, 5000).catch(() => {});
      }

      localStorage.setItem("user", JSON.stringify(user));
      if (data.authToken) localStorage.setItem("authToken", data.authToken);
      updateLastActivity();
      startInactivityWatcher();

      document.getElementById("loginBox").style.display = "none";
      if (app) app.style.display = "block";
      enableProtectionForSubAccounts();

      if (data.resetPool) {
        localStorage.removeItem("correctPool");
        localStorage.removeItem("userStats");
      }

      questions = data.questions || [];
      totalAllowedInStore = data.totalAllowedCount || questions.length;
      adminExcludedIds = new Set();
      adminExcludedCount = data.excludedCount || 0;
      answers = {};
      index = 0;
      time = 60 * 60;

      if (user.role === "admin" && data.adminReport) {
        console.log(`%c📊 BÁO CÁO PHÂN BỔ ĐỀ THI (${questions.length} CÂU)`, "color: #00796b; font-weight: bold; font-size: 14px;");
        console.table(data.adminReport);
      }

      if (user.role === "admin" && data.duplicateReport) {
        const dup = data.duplicateReport;
        console.group(`%cLỌC TRÙNG: Gốc ${dup.tongGoc} | Còn ${dup.conLai} | Đã bỏ ${dup.daBo}`, "color: #b30000; font-weight: bold; font-size: 13px;");
        if (dup.danhSach.length > 0) {
          console.table(dup.danhSach);
        } else {
          console.log("Không có câu hỏi trùng.");
        }
        console.groupEnd();
      }

      saveExamProgress();
      render();
      startTimer();
      armBackGuard();
    } catch (err) {
      if (btn) { btn.innerText = "Đăng nhập"; btn.disabled = false; }
      alert("Lỗi kết nối máy chủ! Vui lòng kiểm tra lại mạng.");
    }
  };

  // ================= KIỂM TRA TRẠNG THÁI ĐĂNG NHẬP =================
  async function checkLogin() {
    let user = JSON.parse(localStorage.getItem("user"));
    let deviceId = getDeviceId();

    const authToken = localStorage.getItem("authToken");
    if (!user || !authToken) {
      localStorage.removeItem("user");
      localStorage.removeItem("authToken");
      showLogin();
      return;
    }

    if (isSessionExpiredByInactivity()) {
      localStorage.removeItem("user");
      localStorage.removeItem("authToken");
      localStorage.removeItem("lastActiveTime");
      alert("⏰ Bạn đã không làm bài hơn 12 giờ. Vui lòng đăng nhập lại!");
      showLogin();
      return;
    }

    updateLastActivity();
    startInactivityWatcher();

    document.getElementById("loginBox").style.display = "none";
    if (app) app.style.display = "block";

    enableProtectionForSubAccounts();
    if (restoreExamProgress(user.username)) {
      render();
      startTimer();
      armBackGuard();
    } else {
      startExam();
    }

    if (user.role !== "admin") {
      const key = safeKey(user.username);
      fetchWithTimeout(`${FIREBASE_URL}/sessions/${key}.json`, {}, 5000)
        .then(res => res.json())
        .then(remoteSession => {
          if (!remoteSession || remoteSession.isLocked || remoteSession.deviceId !== deviceId) {
            alert("Phiên đăng nhập không hợp lệ hoặc tài khoản đã bị khóa!");
            localStorage.removeItem("user");
            localStorage.removeItem("authToken");
            showLogin();
          }
        })
        .catch(err => console.error("Không thể đồng bộ trạng thái từ Firebase:", err));
    }
  }

  // ================= BẮT ĐẦU BÀI THI (LẤY ĐỀ TỪ SERVER) =================
  async function startExam() {
    updateLastActivity();
    answers = {};
    index = 0;
    time = 60 * 60;

    if (app) {
      app.innerHTML = `<div class="box" style="text-align:center;padding:40px;"><h3>⏳ Đang tải và trộn bộ đề thi...</h3></div>`;
    }

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const savedStats = JSON.parse(localStorage.getItem("userStats") || "{}");
    const correctPool = JSON.parse(localStorage.getItem("correctPool") || "[]");

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          username: user.username,
          authToken: localStorage.getItem("authToken") || "",
          userStats: savedStats,
          correctPool: correctPool
        })
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          localStorage.removeItem("user");
          localStorage.removeItem("authToken");
        }
        alert(data.error || "Lỗi tải đề thi!");
        return showLogin();
      }
      if (data.authToken) localStorage.setItem("authToken", data.authToken);

      if (data.resetPool) {
        localStorage.removeItem("correctPool");
        localStorage.removeItem("userStats");
      }

      questions = data.questions || [];
      totalAllowedInStore = data.totalAllowedCount || questions.length;

      if (user.role === "admin" && data.adminReport) {
        console.log(`%c📊 BÁO CÁO PHÂN BỔ ĐỀ THI (${questions.length} CÂU)`, "color: #00796b; font-weight: bold; font-size: 14px;");
        console.table(data.adminReport);
      }

      if (user.role === "admin" && data.duplicateReport) {
        const dup = data.duplicateReport;
        console.group(`%cLỌC TRÙNG: Gốc ${dup.tongGoc} | Còn ${dup.conLai} | Đã bỏ ${dup.daBo}`, "color: #b30000; font-weight: bold; font-size: 13px;");
        if (dup.danhSach.length > 0) {
          console.table(dup.danhSach);
        } else {
          console.log("Không có câu hỏi trùng.");
        }
        console.groupEnd();
      }

      saveExamProgress();
      render();
      startTimer();
      armBackGuard();
    } catch (err) {
      if (app) app.innerHTML = `<div class="box"><h2>Lỗi kết nối máy chủ khi tải đề! Vui lòng làm mới trang.</h2></div>`;
    }
  }

  // ================= HIỂN THỊ CÂU HỎI VÀ ĐÁP ÁN (CHỌN 1 ĐÁP ÁN) =================
  function render() {
    if (!app) return;
    if (questions.length === 0 || !questions[index]) {
      app.innerHTML = `<div class="box"><h2>Không có dữ liệu câu hỏi! Vui lòng làm mới trang.</h2></div>`;
      return;
    }

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    let q = questions[index];

    app.innerHTML = `
      <div class="box">
        <div class="exam-header-bar">
          <span style="font-size:13px; color:var(--muted);">👤 <b>${user.username || ""}</b></span>
          <div class="tool-group">
            <button type="button" class="tool-chip btn-dark-toggle" onclick="toggleDarkMode()" title="Bật/tắt nền tối ban đêm">${uiDarkMode ? "☀️ Sáng" : "🌙 Tối"}</button>
            <button type="button" onclick="logout()" style="background:#6c757d; color:#fff; border:none; padding:5px 10px; border-radius:8px; cursor:pointer; font-size:12.5px; font-weight:600;">Thoát</button>
          </div>
        </div>

        <div class="top">
          <div>Câu: ${index + 1}/${questions.length} <span id="answered-badge" style="font-weight:500; color:var(--muted); font-size:0.88em;">(Đã làm: ${Object.keys(answers).length}/${questions.length})</span></div>
          <div>⏱ Thời gian: <span id="time"></span></div>
        </div>

        <div class="bar">
          <div class="bar-fill" id="bar"></div>
        </div>

        <h2 style="white-space: pre-wrap; text-align: justify;">${q.question}</h2>

        <button class="option" onclick="choose('A')">A. ${q.optionsText[0]}</button>
        <button class="option" onclick="choose('B')">B. ${q.optionsText[1]}</button>
        <button class="option" onclick="choose('C')">C. ${q.optionsText[2]}</button>
        <button class="option" onclick="choose('D')">D. ${q.optionsText[3]}</button>

        ${user.role === "admin" ? (() => {
          const isEx = adminExcludedIds.has(q._id);
          const safeId = String(q._id || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
          return `
            <label style="display:flex; align-items:center; gap:10px; margin:14px 0 6px; padding:10px 12px; border:1px dashed ${isEx ? '#b30000' : '#d1d5db'}; border-radius:10px; background:${isEx ? '#fff5f5' : '#fafafa'}; cursor:pointer; font-size:13.5px; color:#374151;">
              <input type="checkbox" ${isEx ? "checked" : ""} onchange="toggleAdminExclude('${safeId}', this)" style="width:18px; height:18px; accent-color:#b30000; cursor:pointer; flex-shrink:0;">
              <span class="admin-exclude-label">${isEx ? "<b style='color:#b30000;'>Đã ẩn vĩnh viễn</b> — câu này sẽ không bao giờ hiện lại trong tài khoản Admin nữa" : "Tích vào đây để <b>không bao giờ hiện lại</b> câu này trong tài khoản Admin nữa"}</span>
            </label>
          `;
        })() : ""}

        <div class="nav-control">
          <button class="nav-btn" onclick="prev()">← Câu trước</button>
          <button class="nav-btn" onclick="next()">Câu sau →</button>
        </div>

        <button id="btnSubmit" class="btn" style="margin-top:15px; background:#b30000; color:#fff;" onclick="submit(false)">NỘP BÀI THI</button>

        <div id="nav"></div>
      </div>
    `;

    highlight();
    updateBar();
    renderNav();
  }

  window.choose = function (c) {
    updateLastActivity();
    answers[index] = c;
    saveExamProgress();
    highlight();
    updateBar();
    renderNav();
  };

  window.toggleAdminExclude = async function (qId, checkboxEl) {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (user.role !== "admin" || !qId || !checkboxEl) return;

    const shouldExclude = Boolean(checkboxEl.checked);
    const labelBox = checkboxEl.closest("label");
    const labelSpan = labelBox ? labelBox.querySelector(".admin-exclude-label") : null;

    checkboxEl.disabled = true;
    if (labelSpan) labelSpan.innerHTML = shouldExclude ? "⏳ Đang lưu ẩn vĩnh viễn..." : "⏳ Đang khôi phục câu hỏi...";

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggleExclude",
          username: user.username,
          authToken: localStorage.getItem("authToken") || "",
          questionId: qId,
          excluded: shouldExclude
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể lưu trạng thái ẩn câu hỏi!");
      if (data.authToken) localStorage.setItem("authToken", data.authToken);

      if (shouldExclude) adminExcludedIds.add(qId);
      else adminExcludedIds.delete(qId);
      saveExamProgress();

      if (typeof data.excludedCount === "number") {
        adminExcludedCount = data.excludedCount;
        const countEl = document.getElementById("admin-excluded-count");
        if (countEl) countEl.innerText = adminExcludedCount;
      }

      if (labelBox) {
        labelBox.style.borderColor = shouldExclude ? "#b30000" : "#d1d5db";
        labelBox.style.background = shouldExclude ? "#fff5f5" : "#fafafa";
      }
      if (labelSpan) {
        labelSpan.innerHTML = shouldExclude
          ? "<b style='color:#b30000;'>Đã ẩn vĩnh viễn</b> — câu này sẽ không bao giờ hiện lại trong tài khoản Admin nữa"
          : "Tích vào đây để <b>không bao giờ hiện lại</b> câu này trong tài khoản Admin nữa";
      }
    } catch (err) {
      checkboxEl.checked = !shouldExclude;
      if (labelSpan) {
        labelSpan.innerHTML = !shouldExclude
          ? "<b style='color:#b30000;'>Đã ẩn vĩnh viễn</b> — câu này sẽ không bao giờ hiện lại trong tài khoản Admin nữa"
          : "Tích vào đây để <b>không bao giờ hiện lại</b> câu này trong tài khoản Admin nữa";
      }
      alert("Lỗi lưu trạng thái ẩn câu hỏi: " + (err.message || "Vui lòng thử lại!"));
    } finally {
      checkboxEl.disabled = false;
    }
  };

  function highlight() {
    document.querySelectorAll(".option").forEach(b => b.classList.remove("selected"));
    let ans = answers[index];
    if (!ans) return;
    const map = { A: 0, B: 1, C: 2, D: 3 };
    let btns = document.querySelectorAll(".option");
    if (btns[map[ans]]) btns[map[ans]].classList.add("selected");
  }

  function renderNav() {
    let nav = document.getElementById("nav");
    if (!nav) return;
    nav.innerHTML = "";

    questions.forEach((_, i) => {
      let btn = document.createElement("button");
      btn.innerText = i + 1;
      if (answers[i]) {
        btn.style.background = "#b30000";
        btn.style.color = "white";
      }
      if (i === index) {
        btn.style.border = "2px solid #000";
        btn.style.fontWeight = "bold";
      }
      btn.onclick = () => {
        updateLastActivity();
        index = i;
        saveExamProgress();
        render();
      };
      nav.appendChild(btn);
    });
  }

  window.next = function () {
    updateLastActivity();
    if (index < questions.length - 1) {
      index++;
      saveExamProgress();
      render();
    }
  };

  window.prev = function () {
    updateLastActivity();
    if (index > 0) {
      index--;
      saveExamProgress();
      render();
    }
  };

  function updateBar() {
    let answeredCount = Object.keys(answers).length;
    let bar = document.getElementById("bar");
    if (bar && questions.length > 0) {
      bar.style.width = (answeredCount / questions.length) * 100 + "%";
    }
    let badge = document.getElementById("answered-badge");
    if (badge && questions.length > 0) {
      badge.innerText = `(Đã làm: ${answeredCount}/${questions.length})`;
    }
  }

  // ================= ĐỒNG HỒ ĐẾM NGƯỢC =================
  function startTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
      time--;
      let m = Math.floor(time / 60);
      let s = time % 60;
      let el = document.getElementById("time");
      if (el) el.innerText = `${m}:${s < 10 ? "0" + s : s}`;
      if (time > 0 && time % 5 === 0) saveExamProgress();
      if (time <= 0) {
        clearInterval(timer);
        alert("⏰ Đã hết thời gian làm bài! Hệ thống sẽ tự động nộp bài của bạn.");
        submit(true);
      }
    }, 1000);
  }

  // ================= NỘP BÀI VÀ CHẤM ĐIỂM QUA SERVER =================
  window.submit = async function (isAutoSubmit = false) {
    updateLastActivity();
    let user = JSON.parse(localStorage.getItem("user") || "{}");
    let answeredCount = Object.keys(answers).length;

    if (!isAutoSubmit) {
      if (user.role !== "admin" && answeredCount < questions.length) {
        alert(`⚠️ Bạn chưa hoàn thành bài thi! \n\nVui lòng trả lời đủ ${questions.length} câu. \nHiện tại bạn mới làm: ${answeredCount} câu.`);
        for (let i = 0; i < questions.length; i++) {
          if (!answers[i]) {
            index = i;
            render();
            return;
          }
        }
        return;
      }
      if (!confirm("Bạn có chắc chắn muốn nộp bài thi không?")) return;
    }

    clearInterval(timer);
    const btnSub = document.getElementById("btnSubmit");
    if (btnSub) {
      btnSub.innerText = "Đang chấm điểm...";
      btnSub.disabled = true;
    }

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit",
          username: user.username,
          authToken: localStorage.getItem("authToken") || "",
          answers: answers,
          questionList: questions
        })
      });

      const report = await res.json();
      if (!res.ok) {
        alert(report.error || "Lỗi khi chấm điểm!");
        if (btnSub) { btnSub.innerText = "NỘP BÀI THI"; btnSub.disabled = false; }
        return;
      }

      clearExamProgress(user.username);
      isBackGuardArmed = false;
      isGestureBackGuardArmed = false;
      gradedResults = report.results || [];

      let totalCorrectInStore = 0;

      if (user.role === "admin") {
        totalCorrectInStore = report.totalCorrectCount || 0;
        if (typeof report.excludedCount === "number") {
          adminExcludedCount = report.excludedCount;
        }
      } else {
        let correctPool = JSON.parse(localStorage.getItem("correctPool") || "[]");
        let statsToSave = JSON.parse(localStorage.getItem("userStats") || "{}");

        gradedResults.forEach(item => {
          const qId = item._id;
          let st = statsToSave[qId] || { w: 1, cr: 0, wr: 0 };

          if (item.isDone) {
            if (item.isCorrect) {
              st.cr++;
              st.w = Math.max(1, st.w - 0.3);
              if (!correctPool.includes(qId)) correctPool.push(qId);
            } else {
              st.wr++;
              st.w = Math.min(10, st.w + 1.2);
              const cIdx = correctPool.indexOf(qId);
              if (cIdx > -1) correctPool.splice(cIdx, 1);
            }
          }
          statsToSave[qId] = st;
        });

        localStorage.setItem("correctPool", JSON.stringify(correctPool));
        localStorage.setItem("userStats", JSON.stringify(statsToSave));
        totalCorrectInStore = correctPool.length;
      }

      let totalRemainingInStore = Math.max(0, report.totalAllowedCount - totalCorrectInStore);

      document.body.style.backgroundColor = "";
      document.body.style.margin = "";
      document.body.style.padding = "";

      if (app) {
        app.innerHTML = `
          <div class="result-shell">
            <div class="exam-header-bar" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
              <span style="font-size:13px; color:var(--muted);">👤 <b>${user.username || ""}</b></span>
              <div class="tool-group">
                <button type="button" class="tool-chip btn-dark-toggle" onclick="toggleDarkMode()" title="Bật/tắt nền tối ban đêm">${uiDarkMode ? "☀️ Sáng" : "🌙 Tối"}</button>
              </div>
            </div>

            <div class="result-summary-card">
                <div style="margin-bottom: 5px;">Số câu đã làm đúng: <b style="color: #00796b; font-size: 16px;">${totalCorrectInStore}</b></div>
                <div>Số câu còn lại: <b style="color: #c62828; font-size: 16px;">${totalRemainingInStore}</b></div>
                ${user.role === "admin" ? `<div style="color: var(--muted); margin-top: 5px; font-size: 13.5px;">Đã ẩn vĩnh viễn: <b id="admin-excluded-count">${adminExcludedCount}</b> câu</div>` : ""}
            </div>

            <h1 style="font-size: clamp(20px, 4.5vw, 24px); font-weight: bold; text-align: center; margin: 0 0 10px 0; color: var(--text-strong);">BÁO CÁO KẾT QUẢ KIỂM TRA</h1>
            <p style="text-align: center; font-size: 15px; color: var(--muted); margin: 0 0 20px 0;">
              Số câu đã hoàn thành: <b style="color: var(--text-strong);">${report.submittedCount}/${questions.length}</b><br>
              Số câu đúng: <b style="color: #2e7d32;">${report.correct}</b> | Sai: <b style="color: #c62828;">${report.wrong}</b>
            </p>
            <div style="text-align: center; margin-bottom: 25px;">
              <button class="btn" style="background: #00796b; color: white; padding: 10px 28px; border-radius: 20px; cursor: pointer; border: none; margin: 5px;" onclick="location.reload()">THI VÒNG ĐỀ MỚI</button>
              <button class="btn" style="background: #6c757d; color: white; padding: 10px 24px; border-radius: 20px; cursor: pointer; border: none; margin: 5px;" onclick="logout()">THOÁT ĐĂNG NHẬP</button>
            </div>
            <div id="result-list"></div>
          </div>
        `;
      }
      filterResult('all');
    } catch (err) {
      alert("Lỗi kết nối khi nộp bài! Vui lòng thử bấm Nộp bài lại.");
      if (btnSub) {
        btnSub.innerText = "NỘP BÀI THI";
        btnSub.disabled = false;
      }
    }
  };

  // ================= BỘ LỌC KẾT QUẢ THI =================
  window.filterResult = function (type) {
    currentFilter = type;
    let listContainer = document.getElementById("result-list");
    if (!listContainer) return;

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const isAdmin = (user.role === 'admin');

    let filterBar = document.getElementById("filter-bar");
    if (!filterBar) {
      let div = document.createElement("div");
      div.id = "filter-bar";
      div.style.cssText = "text-align: center; margin-bottom: 20px;";
      div.innerHTML = `
        <button id="btn-filter-all" onclick="filterResult('all')">Tất cả</button>
        <button id="btn-filter-correct" onclick="filterResult('correct')">Câu đúng</button>
        <button id="btn-filter-wrong" onclick="filterResult('wrong')">Câu sai</button>
      `;
      listContainer.parentNode.insertBefore(div, listContainer);
    }

    const btnAll = document.getElementById("btn-filter-all");
    const btnCorrect = document.getElementById("btn-filter-correct");
    const btnWrong = document.getElementById("btn-filter-wrong");

    const baseBtnStyle = "padding: 6px 16px; margin: 5px; cursor: pointer; border: 1px solid #dee2e6; border-radius: 4px; transition: 0.3s;";
    btnAll.style.cssText = baseBtnStyle + (type === 'all' ? 'background: #00796b; color: #fff; font-weight: bold;' : 'background: #f1f3f5;');
    btnCorrect.style.cssText = baseBtnStyle + (type === 'correct' ? 'background: #2e7d32; color: #fff; font-weight: bold;' : 'background: #e8f5e9;');
    btnWrong.style.cssText = baseBtnStyle + (type === 'wrong' ? 'background: #c62828; color: #fff; font-weight: bold;' : 'background: #ffebee;');

    let html = "";
    gradedResults.forEach((item, i) => {
      if (type === 'correct' && !item.isCorrect) return;
      if (type === 'wrong' && (!item.isDone || item.isCorrect)) return;

      let fileTag = (isAdmin && item.fileSource) ? ` <span style="font-size: 11px; color: #888; font-style: italic; background: #eee; padding: 1px 4px; border-radius: 3px;">(${item.fileSource})</span>` : "";

      html += `
        <div class="result-item">
          <p style="margin: 0 0 6px 0; color: var(--text-strong);"><b>Câu ${i + 1}.</b> ${item.question}${fileTag}</p>
          <div style="margin: 0 0 6px 0; padding-left: 12px;">
            <div><span style="color: var(--muted);">- Đã chọn:</span> ${item.userAnsText}
              <span style="padding: 1px 6px; font-size: 11px; font-weight: bold; border-radius: 3px; margin-left: 8px; background-color: ${!item.isDone ? '#f1f3f5' : (item.isCorrect ? '#e8f5e9' : '#ffebee')}; color: ${!item.isDone ? '#555' : (item.isCorrect ? '#2e7d32' : '#c62828')};">
                ${!item.isDone ? "CHƯA LÀM" : (item.isCorrect ? "CHÍNH XÁC" : "SAI")}
              </span>
            </div>
            ${(!item.isDone || !item.isCorrect) ? `<div><span style="color: var(--muted);">- Đáp án đúng:</span> <b style="color: #2e7d32;">${item.correctText}</b></div>` : ""}
          </div>
          <div class="result-exp">
            <b>Giải thích:</b> ${item.explanation}
          </div>
          ${isAdmin ? (() => {
            const isEx = adminExcludedIds.has(item._id);
            const safeId = String(item._id || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
            return `
              <label style="display:flex; align-items:center; gap:8px; margin:10px 0 2px 15px; padding:7px 10px; border:1px dashed ${isEx ? '#b30000' : '#d1d5db'}; border-radius:8px; background:${isEx ? '#fff5f5' : '#fafafa'}; cursor:pointer; font-family:system-ui,sans-serif; font-size:13px; color:#374151;">
                <input type="checkbox" ${isEx ? "checked" : ""} onchange="toggleAdminExclude('${safeId}', this)" style="width:16px; height:16px; accent-color:#b30000; cursor:pointer; flex-shrink:0;">
                <span class="admin-exclude-label">${isEx ? "<b style='color:#b30000;'>Đã ẩn vĩnh viễn</b> — câu này sẽ không bao giờ hiện lại trong tài khoản Admin nữa" : "Tích vào đây để <b>không bao giờ hiện lại</b> câu này trong tài khoản Admin nữa"}</span>
              </label>
            `;
          })() : ""}
        </div>
      `;
    });

    listContainer.innerHTML = html || `<p style='text-align:center; color:#777; font-style: italic; padding: 20px;'>Không tìm thấy câu hỏi nào phù hợp.</p>`;
  };

  // ================= KHÓA AN TOÀN CHỐNG SAO CHÉP & CHỐNG DEVTOOLS (BẢN GẮT - CHỈ TÀI KHOẢN CON) =================
  function isSubAccountActive() {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      return Boolean(user && user.role !== "admin");
    } catch (e) {
      return false;
    }
  }

  function injectPrintBlockStyle() {
    if (document.getElementById("anti-print-style")) return;
    const style = document.createElement("style");
    style.id = "anti-print-style";
    style.textContent = `
      @media print {
        body.sub-protected #app {
          display: none !important;
          visibility: hidden !important;
        }
        body.sub-protected::after {
          content: "Không được phép in hoặc xuất PDF đề thi.";
          display: block;
          text-align: center;
          margin-top: 120px;
          font-size: 20px;
          font-weight: bold;
          color: #b30000;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function applySubAccountWatermark(username) {
    if (!username) return;
    const existing = document.getElementById("user-watermark-overlay");
    const now = new Date();
    const dateStr = now.toLocaleDateString("vi-VN");
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const text = `${username} • ${dateStr} ${hh}:${mm}`;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="210" height="120">
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
          transform="rotate(-22 105 60)"
          fill="rgba(160, 0, 0, 0.11)"
          font-family="Arial, sans-serif"
          font-size="14"
          font-weight="bold">${text.replace(/[<>&"']/g, "")}</text>
      </svg>
    `.trim();
    const bgUrl = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;

    const el = existing || document.createElement("div");
    el.id = "user-watermark-overlay";
    el.style.cssText = [
      "position: fixed",
      "inset: 0",
      "pointer-events: none",
      "z-index: 9998",
      `background-image: ${bgUrl}`,
      "background-repeat: repeat",
      "user-select: none"
    ].join(";");

    if (!existing) document.body.appendChild(el);
  }

  function showDevToolsOverlay(message) {
    let overlay = document.getElementById("anti-devtools-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "anti-devtools-overlay";
      overlay.style.cssText = [
        "position: fixed",
        "inset: 0",
        "z-index: 2147483647",
        "background: rgba(255, 255, 255, 0.98)",
        "display: flex",
        "flex-direction: column",
        "align-items: center",
        "justify-content: center",
        "padding: 24px",
        "text-align: center",
        "font-family: Arial, sans-serif"
      ].join(";");
      document.body.appendChild(overlay);
    }

    overlay.innerHTML = `
      <div style="max-width:480px; border:2px solid #b30000; border-radius:12px; padding:28px; background:#fff; box-shadow:0 8px 30px rgba(0,0,0,0.12);">
        <h2 style="color:#b30000; margin:0 0 12px 0;">⛔ CẢNH BÁO BẢO MẬT</h2>
        <p style="color:#222; font-size:15px; line-height:1.6; margin:0 0 16px 0;">${message}</p>
        <button onclick="location.reload()" style="background:#b30000; color:#fff; border:none; padding:10px 22px; border-radius:6px; cursor:pointer; font-size:14px; font-weight:bold;">Tải lại trang</button>
      </div>
    `;
    overlay.style.display = "flex";

    const appEl = document.getElementById("app");
    if (appEl) {
      appEl.style.filter = "blur(20px)";
      appEl.style.visibility = "hidden";
    }
  }

  function hideDevToolsOverlay() {
    const overlay = document.getElementById("anti-devtools-overlay");
    if (overlay) overlay.style.display = "none";

    const appEl = document.getElementById("app");
    if (appEl) {
      appEl.style.visibility = "visible";
      appEl.style.filter = document.hidden ? "blur(18px)" : "none";
    }
  }

  function removeSubAccountVisualOverlays() {
    document.body.classList.remove("sub-protected");
    document.body.style.userSelect = "";
    document.body.style.webkitUserSelect = "";
    isDevToolsOpenState = false;
    isDevToolsHardLocked = false;
    devToolsViolationCount = 0;

    if (devToolsWatcher) {
      clearInterval(devToolsWatcher);
      devToolsWatcher = null;
    }

    const wm = document.getElementById("user-watermark-overlay");
    if (wm) wm.remove();
    const overlay = document.getElementById("anti-devtools-overlay");
    if (overlay) overlay.remove();
  }

  function logDevToolsViolation(reason) {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (!user || user.role === "admin") return;
      const key = safeKey(user.username);
      fetchWithTimeout(`${FIREBASE_URL}/sessions/${key}/devtoolsAlerts.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: user.username,
          reason,
          count: devToolsViolationCount,
          at: new Date().toLocaleString("vi-VN")
        })
      }, 4000).catch(() => {});
    } catch (e) {}
  }

  function detectDevTools() {
    if (!isSubAccountActive()) return;

    const widthGap = window.outerWidth - window.innerWidth;
    const heightGap = window.outerHeight - window.innerHeight;
    const isDesktopViewport = window.innerWidth >= 600 && window.innerHeight >= 450;
    const sizeDetected = isDesktopViewport && (widthGap > 160 || heightGap > 160);

    let debuggerDetected = false;
    const t0 = performance.now();
    // eslint-disable-next-line no-debugger
    debugger;
    const dt = performance.now() - t0;
    if (dt > 100) {
      debuggerDetected = true;
    }

    if (sizeDetected || debuggerDetected) {
      if (!isDevToolsOpenState) {
        isDevToolsOpenState = true;
        devToolsViolationCount++;
        const reason = debuggerDetected ? "debugger_pause" : "window_size_gap";
        logDevToolsViolation(reason);
      }

      if (devToolsViolationCount >= 3) {
        isDevToolsHardLocked = true;
      }

      const msg = isDevToolsHardLocked
        ? `Hệ thống phát hiện công cụ nhà phát triển (DevTools) <b>${devToolsViolationCount} lần</b> và đã tạm khóa màn hình làm bài. Vui lòng đóng hoàn toàn DevTools rồi bấm tải lại trang.`
        : `Phát hiện công cụ nhà phát triển (DevTools) đang mở (lần ${devToolsViolationCount}/3). Vui lòng đóng DevTools ngay để tiếp tục làm bài.`;
      showDevToolsOverlay(msg);
    } else if (isDevToolsOpenState && !isDevToolsHardLocked) {
      isDevToolsOpenState = false;
      hideDevToolsOverlay();
    }
  }

  function startDevToolsWatcher() {
    if (devToolsWatcher) clearInterval(devToolsWatcher);
    detectDevTools();
    devToolsWatcher = setInterval(detectDevTools, 1500);
  }

  function enableProtectionForSubAccounts() {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (!user || user.role === "admin") {
      removeSubAccountVisualOverlays();
      return;
    }

    injectPrintBlockStyle();
    document.body.classList.add("sub-protected");
    document.body.style.userSelect = "none";
    document.body.style.webkitUserSelect = "none";
    applySubAccountWatermark(user.username);
    startDevToolsWatcher();

    if (isProtectionEnabled) return;
    isProtectionEnabled = true;

    document.addEventListener('contextmenu', e => {
      if (!isSubAccountActive()) return;
      e.preventDefault();
      alert("Hệ thống kiểm tra đã khóa chuột phải học viên!");
    });
    document.addEventListener('selectstart', e => {
      if (!isSubAccountActive()) return;
      e.preventDefault();
    });
    document.addEventListener('mousedown', e => {
      if (!isSubAccountActive()) return;
      if (e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') e.preventDefault();
    });
    document.addEventListener('dragstart', e => {
      if (!isSubAccountActive()) return;
      e.preventDefault();
    });

    ['copy', 'cut', 'paste'].forEach(evtName => {
      document.addEventListener(evtName, e => {
        if (!isSubAccountActive()) return;
        e.preventDefault();
      });
    });

    window.addEventListener('beforeprint', () => {
      if (!isSubAccountActive()) return;
      const appEl = document.getElementById("app");
      if (appEl) appEl.style.visibility = "hidden";
    });
    window.addEventListener('afterprint', () => {
      if (!isSubAccountActive() || isDevToolsOpenState || isDevToolsHardLocked) return;
      const appEl = document.getElementById("app");
      if (appEl) appEl.style.visibility = "visible";
    });

    document.addEventListener('keydown', e => {
      if (!isSubAccountActive()) return;
      const key = (e.key || "").toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      if (ctrlOrMeta && ['a', 'c', 'x', 'v', 'u', 's', 'p'].includes(key)) {
        e.preventDefault();
        alert("Hành vi sao chép/tải đề đã bị ngăn chặn!");
        return;
      }

      const isWinDevTools = e.key === 'F12' || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c', 'k', 'm'].includes(key));
      const isMacDevTools = e.metaKey && e.altKey && ['i', 'j', 'c', 'k', 'u'].includes(key);
      if (isWinDevTools || isMacDevTools) {
        e.preventDefault();
        alert("Công cụ nhà phát triển đã bị khóa!");
      }
    });

    function hideAppScreen() {
      const appEl = document.getElementById("app");
      if (!appEl) return;
      appEl.style.visibility = "hidden";
      appEl.style.filter = "blur(20px)";
    }

    function showAppScreen() {
      if (isDevToolsOpenState || isDevToolsHardLocked || document.hidden) return;
      const appEl = document.getElementById("app");
      if (!appEl) return;
      appEl.style.visibility = "visible";
      appEl.style.filter = "none";
    }

    document.addEventListener('keyup', e => {
      if (!isSubAccountActive()) return;
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        hideAppScreen();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText("Nội dung bài thi được bảo vệ - không được phép chụp màn hình.").catch(() => {});
        }
        setTimeout(() => {
          if (document.hasFocus()) showAppScreen();
        }, 1200);
      }
    });

    window.addEventListener('blur', () => {
      if (!isSubAccountActive()) return;
      hideAppScreen();
    });
    window.addEventListener('focus', () => {
      if (!isSubAccountActive()) return;
      showAppScreen();
    });
    document.addEventListener('visibilitychange', () => {
      if (!isSubAccountActive()) return;
      if (document.hidden || isDevToolsOpenState || isDevToolsHardLocked) {
        hideAppScreen();
      } else {
        showAppScreen();
      }
    });
  }

  // ================= XỬ LÝ LƯỚT MÀN HÌNH (SWIPE) - CHỈ ADMIN =================
  let touchstartX = 0;
  let touchstartY = 0;
  let touchStartClientX = 0;
  document.addEventListener('touchstart', e => {
    const t = e.changedTouches[0];
    touchstartX = t.screenX;
    touchstartY = t.screenY;
    touchStartClientX = t.clientX;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    const t = e.changedTouches[0];
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (user.role !== "admin") return;
    if (!document.getElementById("time") || !document.getElementById("nav")) return;
    // Bỏ qua cú chạm sát mép màn hình (dễ đụng cử chỉ Back của Android/Chrome)
    const edgeMargin = 24;
    if (touchStartClientX < edgeMargin || touchStartClientX > (window.innerWidth - edgeMargin)) return;
    const diffX = touchstartX - t.screenX;
    const diffY = touchstartY - t.screenY;
    if (Math.abs(diffX) > 65 && Math.abs(diffX) > Math.abs(diffY) * 1.5) {
      if (diffX > 0) window.next();
      else window.prev();
    }
  }, { passive: true });

  checkLogin();
})();
