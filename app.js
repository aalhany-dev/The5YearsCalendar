/* ==========================================================================
   The 5-Years Leap Week Calendar (5Y_LW) — Interactive Web Application Engine
   Modular JavaScript (app.js)
   - Pure Integer JDN Math Engine with O(1) 400-Year Cycle Jumping
   - Unlimited Historical & Deep-Time Range (Year 1 CE to 25,000+ CE, no 1900 bug)
   - Hybrid Islamic Lunar Engine (Umm al-Qura + Civil Tabular Fallback)
   - Interactive HTML5 Orbital Canvas, Live Tri-Clock, Explorer & ROI Simulator
   ========================================================================== */

(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Calendar Constants & Nomenclature
     ------------------------------------------------------------------------ */
  const MONTH_NAMES_5Y = [
    "January",        // Month 1
    "February",       // Month 2
    "M_Unassigned",   // Month 3 (New month placed between Feb and Mar)
    "March",          // Month 4
    "April",          // Month 5
    "May",            // Month 6
    "June",           // Month 7
    "July",           // Month 8
    "August",         // Month 9
    "September",      // Month 10
    "October",        // Month 11
    "November",       // Month 12
    "December",       // Month 13
    "Hany's Week"     // Month 14 (7-Day Leap Week)
  ];

  const WEEK_NAMES_5Y = [
    "W_Unassigned_01",
    "W_Unassigned_02",
    "W_Unassigned_03",
    "W_Unassigned_04"
  ];

  const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const WEEKDAYS_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const GREG_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const HIJRI_MONTHS = [
    "Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Thani",
    "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Sha'ban",
    "Ramadan", "Shawwal", "Dhu al-Qi'dah", "Dhu al-Hijjah"
  ];

  const DAYS_PER_400Y = 400 * 364 + 71 * 7; // 146,097 days (exact Gregorian 400y parity)

  /* ------------------------------------------------------------------------
     2. Pure Integer JDN Math Engine (Zero Date-Object Limit / No 1900 Bug)
     ------------------------------------------------------------------------ */
  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function gregToJDN(year, month, day) {
    const a = Math.floor((14 - month) / 12);
    const y = year + 4800 - a;
    const m = month + 12 * a - 3;
    return (
      day +
      Math.floor((153 * m + 2) / 5) +
      365 * y +
      Math.floor(y / 4) -
      Math.floor(y / 100) +
      Math.floor(y / 400) -
      32045
    );
  }

  function jdnToGreg(jdn) {
    const a = jdn + 32044;
    const b = Math.floor((4 * a + 3) / 146097);
    const c = a - Math.floor((146097 * b) / 4);
    const d = Math.floor((4 * c + 3) / 1461);
    const e = c - Math.floor((1461 * d) / 4);
    const m = Math.floor((5 * e + 2) / 153);
    const day = e - Math.floor((153 * m + 2) / 5) + 1;
    const month = m + 3 - 12 * Math.floor(m / 10);
    const year = 100 * b + d - 4800 + Math.floor(m / 10);
    return { year, month, day };
  }

  // Epoch: 21-12-2025/0 (Sunday) === 01-01-2026/2 (Sunday)
  const EPOCH_JDN = gregToJDN(2025, 12, 21);

  function checkLeap5Y(year) {
    if (mod(year, 5) === 0) {
      if (mod(year, 50) === 0) return false;
      if (mod(year - 25, 400) === 0) return false;
      return true;
    }
    return false;
  }

  function jdnTo5Y(jdn) {
    const diff = jdn - EPOCH_JDN;
    const cycles = Math.floor(diff / DAYS_PER_400Y);
    let rem = diff - cycles * DAYS_PER_400Y;
    let year = 2026 + cycles * 400;

    while (true) {
      const yearLen = checkLeap5Y(year) ? 371 : 364;
      if (rem >= yearLen) {
        rem -= yearLen;
        year += 1;
      } else {
        break;
      }
    }

    const month = Math.floor(rem / 28) + 1;
    const day = (rem % 28) + 1;
    const weekIndex = Math.floor((day - 1) / 7); // 0..3
    const weekdayIndex = (day - 1) % 7;          // 0=SUN .. 6=SAT (Always locked!)
    const isLeapYear = checkLeap5Y(year);

    return {
      year,
      month,
      day,
      monthName: MONTH_NAMES_5Y[month - 1],
      weekName: month === 14 ? "Hany's Week" : WEEK_NAMES_5Y[weekIndex],
      weekIndex,
      weekdayIndex,
      weekdayName: WEEKDAYS_FULL[weekdayIndex],
      isLeapYear,
      yearLength: isLeapYear ? 371 : 364,
      dayOfYear: rem + 1
    };
  }

  function fiveYToJDN(year, month, day) {
    const diffY = year - 2026;
    const cycles = Math.floor(diffY / 400);
    const remY = diffY - cycles * 400;
    let jdn = EPOCH_JDN + cycles * DAYS_PER_400Y;
    let curY = 2026 + cycles * 400;

    for (let i = 0; i < remY; i++) {
      jdn += checkLeap5Y(curY) ? 371 : 364;
      curY += 1;
    }

    jdn += (month - 1) * 28 + (day - 1);
    return jdn;
  }

  // Hybrid Islamic Lunar Engine:
  // Uses Umm al-Qura for 1938-2076 where browser Intl supports it accurately,
  // and exact Civil Tabular Hijri JDN math for all deep-past and deep-future dates.
  function jdnToIslamicTabular(jdn) {
    let l = jdn - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    const j =
      Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
      Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l =
      l -
      Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
      Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
      29;
    const month = Math.floor((24 * l) / 709);
    const day = l - Math.floor((709 * month) / 24);
    const year = 30 * n + j - 30;
    return {
      day,
      month,
      year,
      monthName: HIJRI_MONTHS[mod(month - 1, 12)],
      source: "Tabular Math"
    };
  }

  function jdnToIslamic(jdn) {
    const g = jdnToGreg(jdn);
    if (g.year >= 1938 && g.year <= 2076) {
      try {
        const dt = new Date(Date.UTC(g.year, g.month - 1, g.day));
        const fmt = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
          timeZone: "UTC",
          day: "2-digit",
          month: "numeric",
          year: "numeric"
        });
        const parts = fmt.formatToParts(dt);
        const day = parseInt(parts.find((p) => p.type === "day").value, 10);
        const month = parseInt(parts.find((p) => p.type === "month").value, 10);
        const yearStr = parts.find((p) => p.type === "year").value.split(" ")[0];
        const year = parseInt(yearStr, 10);
        if (!Number.isNaN(day) && !Number.isNaN(month) && !Number.isNaN(year)) {
          return {
            day,
            month,
            year,
            monthName: HIJRI_MONTHS[mod(month - 1, 12)],
            source: "Umm al-Qura"
          };
        }
      } catch (_) {
        // Fallback to tabular math
      }
    }
    return jdnToIslamicTabular(jdn);
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatTriDate(jdn) {
    const g = jdnToGreg(jdn);
    const i = jdnToIslamic(jdn);
    const f = jdnTo5Y(jdn);
    const weekday = WEEKDAYS_FULL[mod(jdn + 1, 7)]; // JDN 0 is Monday -> (jdn+1)%7 gives 0=Sunday

    return {
      jdn,
      weekday,
      greg: {
        ...g,
        str: `${pad2(g.day)}/${pad2(g.month)}/${g.year}/0`,
        readable: `${weekday}, ${GREG_MONTHS[g.month - 1]} ${g.day}, ${g.year}`
      },
      islamic: {
        ...i,
        str: `${pad2(i.day)}/${pad2(i.month)}/${i.year}/1`,
        readable: `${i.day} ${i.monthName} ${i.year} AH (${i.source})`
      },
      fiveY: {
        ...f,
        str: `${pad2(f.day)}/${pad2(f.month)}/${f.year}/2`,
        readable: `${f.weekdayName}, ${f.monthName} ${f.day}, ${f.year} · ${f.weekName}`
      }
    };
  }

  function getTodayJDN() {
    const now = new Date();
    return gregToJDN(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  /* ------------------------------------------------------------------------
     3. Theme & Mobile Navigation
     ------------------------------------------------------------------------ */
  const themeBtn = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("5ylw-theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  updateThemeIcon(savedTheme);

  function updateThemeIcon(theme) {
    if (!themeBtn) return;
    themeBtn.innerHTML =
      theme === "dark"
        ? '<i class="fas fa-sun"></i>'
        : '<i class="fas fa-moon"></i>';
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("5ylw-theme", next);
      updateThemeIcon(next);
      drawQuarterChart();
    });
  }

  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const navLinks = document.getElementById("navLinks");
  if (mobileMenuBtn && navLinks) {
    mobileMenuBtn.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
    navLinks.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => navLinks.classList.remove("open"));
    });
  }

  /* ------------------------------------------------------------------------
     4. Live Ticking Tri-Calendar Clock & Progress Bars
     ------------------------------------------------------------------------ */
  function updateLiveClock() {
    const now = new Date();
    const todayJDN = getTodayJDN();
    const tri = formatTriDate(todayJDN);

    const timeStr = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    const elTime = document.getElementById("liveClockTime");
    if (elTime) elTime.textContent = `${timeStr} Local`;

    document.getElementById("clockGregVal").textContent = tri.greg.str;
    document.getElementById("clockGregSub").textContent = tri.greg.readable;

    document.getElementById("clockIslamicVal").textContent = tri.islamic.str;
    document.getElementById("clockIslamicSub").textContent = `${tri.islamic.day} ${tri.islamic.monthName} ${tri.islamic.year}`;

    document.getElementById("clock5YVal").textContent = tri.fiveY.str;
    document.getElementById("clock5YSub").textContent = `${tri.fiveY.monthName} · ${tri.fiveY.weekName}`;

    // Progress Bars
    const mLen = tri.fiveY.month === 14 ? 7 : 28;
    const mPct = Math.round((tri.fiveY.day / mLen) * 100);
    const yPct = Math.round((tri.fiveY.dayOfYear / tri.fiveY.yearLength) * 100);

    // Find next Leap Week (Month 14 Day 1)
    let nextLeapYear = tri.fiveY.year;
    if (tri.fiveY.isLeapYear && tri.fiveY.month === 14) {
      nextLeapYear = tri.fiveY.year;
    } else {
      while (!checkLeap5Y(nextLeapYear) || fiveYToJDN(nextLeapYear, 14, 1) < todayJDN) {
        nextLeapYear++;
      }
    }
    const nextLeapJDN = fiveYToJDN(nextLeapYear, 14, 1);
    const daysToLeap = Math.max(0, nextLeapJDN - todayJDN);
    const cyclePct = Math.min(100, Math.max(0, Math.round(((1827 - daysToLeap) / 1827) * 100)));

    document.getElementById("progMonthLabel").textContent = `${tri.fiveY.day}/${mLen} d`;
    document.getElementById("progMonthFill").style.width = `${mPct}%`;

    document.getElementById("progYearLabel").textContent = `${tri.fiveY.dayOfYear}/${tri.fiveY.yearLength} d`;
    document.getElementById("progYearFill").style.width = `${yPct}%`;

    document.getElementById("progLeapLabel").textContent =
      daysToLeap === 0 ? "ACTIVE NOW!" : `${daysToLeap.toLocaleString()} d (${nextLeapYear})`;
    document.getElementById("progLeapFill").style.width = `${cyclePct}%`;
  }

  updateLiveClock();
  setInterval(updateLiveClock, 1000);

  /* ------------------------------------------------------------------------
     5. Interactive HTML5 Canvas Orbital Simulation
     ------------------------------------------------------------------------ */
  const orbitalCanvas = document.getElementById("orbitalCanvas");
  if (orbitalCanvas) {
    const ctx = orbitalCanvas.getContext("2d");
    const todayTri = formatTriDate(getTodayJDN());
    let orbitDay = todayTri.fiveY.dayOfYear - 1; // 0 = Winter Solstice (01/01/YYYY/2)
    let isPlaying = true;
    let speed = 0.08;
    let isDragging = false;

    // Pre-generate starfield
    const stars = Array.from({ length: 90 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.4 + 0.3,
      a: Math.random() * 0.7 + 0.25
    }));

    function resizeOrbital() {
      const dpr = window.devicePixelRatio || 1;
      const rect = orbitalCanvas.getBoundingClientRect();
      orbitalCanvas.width = rect.width * dpr;
      orbitalCanvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeOrbital();
    window.addEventListener("resize", resizeOrbital);

    function drawOrbit() {
      const w = orbitalCanvas.getBoundingClientRect().width;
      const h = orbitalCanvas.getBoundingClientRect().height;
      const cx = w / 2;
      const cy = h / 2;
      const rx = Math.min(w * 0.38, 155);
      const ry = Math.min(h * 0.36, 128);

      ctx.clearRect(0, 0, w, h);

      // Deep space background
      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.7);
      bg.addColorStop(0, "#0d1b36");
      bg.addColorStop(1, "#050914");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Stars
      stars.forEach((s) => {
        ctx.fillStyle = `rgba(226, 232, 240, ${s.a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // 13 Month Arcs around the ellipse
      const totalDays = 364;
      for (let m = 0; m < 13; m++) {
        const a1 = (m / 13) * Math.PI * 2;
        const a2 = ((m + 1) / 13) * Math.PI * 2;
        ctx.beginPath();
        ctx.strokeStyle = m === 2 ? "rgba(245, 158, 11, 0.55)" : "rgba(56, 189, 248, 0.28)";
        ctx.lineWidth = 3;
        ctx.ellipse(cx, cy, rx, ry, 0, a1 + 0.02, a2 - 0.02);
        ctx.stroke();

        // Tick mark
        const tx = cx + Math.cos(a1) * rx;
        const ty = cy + Math.sin(a1) * ry;
        ctx.fillStyle = m === 0 ? "#10b981" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(tx, ty, m === 0 ? 4 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Winter Solstice Anchor Label (Angle = 0 -> Right)
      ctx.font = "600 10px 'JetBrains Mono', monospace";
      ctx.fillStyle = "#34d399";
      ctx.textAlign = "left";
      ctx.fillText("EPOCH: DEC 21", cx + rx + 8, cy - 2);
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("Winter Solstice", cx + rx + 8, cy + 11);

      // Summer Solstice (Angle = PI -> Left)
      ctx.textAlign = "right";
      ctx.fillStyle = "#fbbf24";
      ctx.fillText("JUN 21", cx - rx - 8, cy + 4);

      // Sun
      const sunGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 44);
      sunGlow.addColorStop(0, "#fef08a");
      sunGlow.addColorStop(0.4, "rgba(245, 158, 11, 0.7)");
      sunGlow.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();

      // Earth Position
      const angle = ((orbitDay % totalDays) / totalDays) * Math.PI * 2;
      const ex = cx + Math.cos(angle) * rx;
      const ey = cy + Math.sin(angle) * ry;

      // Radius vector line
      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Earth Glow & Sphere
      const eGlow = ctx.createRadialGradient(ex, ey, 2, ex, ey, 20);
      eGlow.addColorStop(0, "rgba(56, 189, 248, 0.9)");
      eGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = eGlow;
      ctx.beginPath();
      ctx.arc(ex, ey, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(ex, ey, 8.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.arc(ex - 2, ey - 1, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Update readout
      const dInt = Math.floor(mod(orbitDay, totalDays));
      const mIdx = Math.floor(dInt / 28);
      const dNum = (dInt % 28) + 1;
      const readout = document.getElementById("orbitalReadout");
      if (readout) {
        readout.textContent = `Orbit Day ${dInt + 1}/364 · ${MONTH_NAMES_5Y[mIdx]} ${pad2(dNum)} (${WEEKDAYS[(dNum - 1) % 7]})`;
      }

      if (isPlaying && !isDragging) {
        orbitDay = (orbitDay + speed) % totalDays;
      }
      requestAnimationFrame(drawOrbit);
    }

    function scrubFromPointer(e) {
      const rect = orbitalCanvas.getBoundingClientRect();
      const px = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
      const py = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
      const ang = Math.atan2(py - rect.height / 2, px - rect.width / 2);
      const norm = mod(ang, Math.PI * 2) / (Math.PI * 2);
      orbitDay = norm * 364;
    }

    orbitalCanvas.addEventListener("mousedown", (e) => { isDragging = true; scrubFromPointer(e); });
    window.addEventListener("mousemove", (e) => { if (isDragging) scrubFromPointer(e); });
    window.addEventListener("mouseup", () => { isDragging = false; });
    orbitalCanvas.addEventListener("touchstart", (e) => { isDragging = true; scrubFromPointer(e); }, { passive: true });
    orbitalCanvas.addEventListener("touchmove", (e) => { if (isDragging) scrubFromPointer(e); }, { passive: true });
    orbitalCanvas.addEventListener("touchend", () => { isDragging = false; });

    document.getElementById("orbitToggleBtn").addEventListener("click", function () {
      isPlaying = !isPlaying;
      this.innerHTML = isPlaying ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
    });

    document.getElementById("orbitSpeedBtn").addEventListener("click", function () {
      speed = speed < 0.15 ? 0.45 : speed < 0.6 ? 1.2 : 0.08;
      this.textContent = speed < 0.15 ? "1x" : speed < 0.6 ? "5x" : "15x";
    });

    document.getElementById("orbitTodayBtn").addEventListener("click", () => {
      orbitDay = formatTriDate(getTodayJDN()).fiveY.dayOfYear - 1;
    });

    drawOrbit();
  }

  /* ------------------------------------------------------------------------
     6. Live Interactive Calendar Explorer (Current Month + Full-Year Matrix)
     ------------------------------------------------------------------------ */
  const todayJDNGlobal = getTodayJDN();
  const today5YGlobal = jdnTo5Y(todayJDNGlobal);

  const explorerState = {
    year: today5YGlobal.year,
    month: today5YGlobal.month,
    selectedJDN: todayJDNGlobal,
    viewMode: "month" // "month" | "year"
  };

  const expMonthSelect = document.getElementById("expMonthSelect");
  const expYearInput = document.getElementById("expYearInput");
  const singleMonthView = document.getElementById("singleMonthView");
  const fullYearView = document.getElementById("fullYearView");

  function populateMonthDropdown() {
    const isLeap = checkLeap5Y(explorerState.year);
    const maxMonths = isLeap ? 14 : 13;
    if (explorerState.month > maxMonths) explorerState.month = maxMonths;

    expMonthSelect.innerHTML = "";
    for (let m = 1; m <= maxMonths; m++) {
      const opt = document.createElement("option");
      opt.value = m;
      opt.textContent = `${pad2(m)} — ${MONTH_NAMES_5Y[m - 1]}`;
      if (m === explorerState.month) opt.selected = true;
      expMonthSelect.appendChild(opt);
    }
  }

  function renderInspector(jdn) {
    const tri = formatTriDate(jdn);
    document.getElementById("insp5YCode").textContent = tri.fiveY.str;
    document.getElementById("insp5YDetail").textContent = tri.fiveY.readable;

    document.getElementById("inspGregCode").textContent = tri.greg.str;
    document.getElementById("inspGregDetail").textContent = tri.greg.readable;

    document.getElementById("inspIslCode").textContent = tri.islamic.str;
    document.getElementById("inspIslDetail").textContent = tri.islamic.readable;

    document.getElementById("inspJDN").textContent = `JDN: ${tri.jdn.toLocaleString()}`;
    document.getElementById("inspDayOfYear").textContent = `Day ${tri.fiveY.dayOfYear} of ${tri.fiveY.yearLength}`;
  }

  function renderExplorer() {
    expYearInput.value = explorerState.year;
    populateMonthDropdown();

    const isLeap = checkLeap5Y(explorerState.year);
    const m = explorerState.month;
    const isLeapMonth = m === 14;
    const totalWeeks = isLeapMonth ? 1 : 4;

    // Header Title & Badges
    document.getElementById("expMonthHeading").textContent = `${MONTH_NAMES_5Y[m - 1]} ${explorerState.year}`;
    const badgeEl = document.getElementById("expMonthBadge");
    badgeEl.textContent = isLeapMonth
      ? "Month 14 · 7-Day Intercalary Leap Week"
      : `Month ${pad2(m)} of ${isLeap ? 14 : 13} · 28 Days · ${isLeap ? "Leap Year (371d)" : "Standard Year (364d)"}`;
    badgeEl.className = isLeapMonth ? "month-meta-pill leap" : "month-meta-pill";

    // Render Single Month Table
    if (explorerState.viewMode === "month") {
      singleMonthView.style.display = "block";
      fullYearView.style.display = "none";

      const tbody = document.getElementById("calGridBody");
      tbody.innerHTML = "";

      for (let w = 0; w < totalWeeks; w++) {
        const tr = document.createElement("tr");

        const weekTd = document.createElement("td");
        weekTd.className = isLeapMonth ? "week-label-cell leap-week" : "week-label-cell";
        weekTd.textContent = isLeapMonth ? "Hany's Week" : WEEK_NAMES_5Y[w];
        tr.appendChild(weekTd);

        for (let d = 1; d <= 7; d++) {
          const dayNum = w * 7 + d;
          const cellJDN = fiveYToJDN(explorerState.year, m, dayNum);
          const g = jdnToGreg(cellJDN);

          const td = document.createElement("td");
          td.className = "day-cell";
          if (cellJDN === todayJDNGlobal) td.classList.add("is-today");
          if (cellJDN === explorerState.selectedJDN) td.classList.add("selected");

          td.innerHTML = `
            ${cellJDN === todayJDNGlobal ? '<span class="today-badge">TODAY</span>' : ""}
            <span class="day-num">${dayNum}</span>
            <span class="day-greg-mini">${GREG_MONTHS[g.month - 1]} ${g.day}</span>
          `;

          td.addEventListener("click", () => {
            explorerState.selectedJDN = cellJDN;
            renderExplorer();
          });

          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
    } else {
      // Render Full Year 13/14 Month Matrix
      singleMonthView.style.display = "none";
      fullYearView.style.display = "block";

      const matrix = document.getElementById("yearMatrixGrid");
      matrix.innerHTML = "";
      const maxMonths = isLeap ? 14 : 13;

      for (let mm = 1; mm <= maxMonths; mm++) {
        const card = document.createElement("div");
        card.className = "mini-month-card";
        if (explorerState.year === today5YGlobal.year && mm === today5YGlobal.month) {
          card.classList.add("current-month");
        }
        if (mm === 14) card.classList.add("leap-month");

        const daysInM = mm === 14 ? 7 : 28;
        let daysHtml = "";
        for (let dd = 1; dd <= daysInM; dd++) {
          const cJDN = fiveYToJDN(explorerState.year, mm, dd);
          const isT = cJDN === todayJDNGlobal;
          daysHtml += `<span class="mini-day ${isT ? "today" : ""}">${dd}</span>`;
        }

        card.innerHTML = `
          <div class="mini-month-title">
            <span>${pad2(mm)}. ${MONTH_NAMES_5Y[mm - 1]}</span>
            <span class="mono" style="font-size:0.7rem;color:var(--text-muted);">${daysInM}d</span>
          </div>
          <div class="mini-days-grid">${daysHtml}</div>
        `;

        card.addEventListener("click", () => {
          explorerState.month = mm;
          explorerState.viewMode = "month";
          updateViewToggleButtons();
          renderExplorer();
        });

        matrix.appendChild(card);
      }
    }

    renderInspector(explorerState.selectedJDN);
  }

  function updateViewToggleButtons() {
    document.getElementById("btnViewMonth").classList.toggle("active", explorerState.viewMode === "month");
    document.getElementById("btnViewYear").classList.toggle("active", explorerState.viewMode === "year");
  }

  document.getElementById("expPrevMonth").addEventListener("click", () => {
    explorerState.month -= 1;
    if (explorerState.month < 1) {
      explorerState.year -= 1;
      explorerState.month = checkLeap5Y(explorerState.year) ? 14 : 13;
    }
    renderExplorer();
  });

  document.getElementById("expNextMonth").addEventListener("click", () => {
    const maxM = checkLeap5Y(explorerState.year) ? 14 : 13;
    explorerState.month += 1;
    if (explorerState.month > maxM) {
      explorerState.year += 1;
      explorerState.month = 1;
    }
    renderExplorer();
  });

  expMonthSelect.addEventListener("change", () => {
    explorerState.month = parseInt(expMonthSelect.value, 10);
    renderExplorer();
  });

  expYearInput.addEventListener("change", () => {
    const val = parseInt(expYearInput.value, 10);
    if (!Number.isNaN(val)) {
      explorerState.year = val;
      renderExplorer();
    }
  });

  document.getElementById("expTodayBtn").addEventListener("click", () => {
    const tJDN = getTodayJDN();
    const t5Y = jdnTo5Y(tJDN);
    explorerState.year = t5Y.year;
    explorerState.month = t5Y.month;
    explorerState.selectedJDN = tJDN;
    renderExplorer();
  });

  document.getElementById("btnViewMonth").addEventListener("click", () => {
    explorerState.viewMode = "month";
    updateViewToggleButtons();
    renderExplorer();
  });

  document.getElementById("btnViewYear").addEventListener("click", () => {
    explorerState.viewMode = "year";
    updateViewToggleButtons();
    renderExplorer();
  });

  renderExplorer();

  /* ------------------------------------------------------------------------
     7. Deep-Time Bi-Directional Converter (Year 1 to Year 25,000+ CE)
     ------------------------------------------------------------------------ */
  function showConverterOutput(jdn) {
    const tri = formatTriDate(jdn);
    document.getElementById("convOutGreg").textContent = tri.greg.str;
    document.getElementById("convOutGregSub").textContent = tri.greg.readable;

    document.getElementById("convOutIsl").textContent = tri.islamic.str;
    document.getElementById("convOutIslSub").textContent = tri.islamic.readable;

    document.getElementById("convOut5Y").textContent = tri.fiveY.str;
    document.getElementById("convOut5YSub").textContent = tri.fiveY.readable;

    // Sync inputs on both sides
    document.getElementById("convGYear").value = tri.greg.year;
    document.getElementById("convGMonth").value = tri.greg.month;
    document.getElementById("convGDay").value = tri.greg.day;

    document.getElementById("conv5Year").value = tri.fiveY.year;
    updateConv5MonthOptions(tri.fiveY.year, tri.fiveY.month);
    document.getElementById("conv5Day").value = tri.fiveY.day;
  }

  function updateConv5MonthOptions(year, selectedMonth) {
    const sel = document.getElementById("conv5Month");
    const maxM = checkLeap5Y(year) ? 14 : 13;
    sel.innerHTML = "";
    for (let m = 1; m <= maxM; m++) {
      const opt = document.createElement("option");
      opt.value = m;
      opt.textContent = `${pad2(m)} - ${MONTH_NAMES_5Y[m - 1]}`;
      if (m === Math.min(selectedMonth, maxM)) opt.selected = true;
      sel.appendChild(opt);
    }
  }

  document.getElementById("btnConvertGto5").addEventListener("click", () => {
    const y = parseInt(document.getElementById("convGYear").value, 10);
    const m = Math.max(1, Math.min(12, parseInt(document.getElementById("convGMonth").value, 10) || 1));
    const d = Math.max(1, Math.min(31, parseInt(document.getElementById("convGDay").value, 10) || 1));
    if (Number.isNaN(y)) return;
    showConverterOutput(gregToJDN(y, m, d));
  });

  document.getElementById("conv5Year").addEventListener("change", () => {
    const y = parseInt(document.getElementById("conv5Year").value, 10) || 2026;
    const m = parseInt(document.getElementById("conv5Month").value, 10) || 1;
    updateConv5MonthOptions(y, m);
  });

  document.getElementById("btnConvert5toG").addEventListener("click", () => {
    const y = parseInt(document.getElementById("conv5Year").value, 10);
    const m = parseInt(document.getElementById("conv5Month").value, 10) || 1;
    const maxD = m === 14 ? 7 : 28;
    const d = Math.max(1, Math.min(maxD, parseInt(document.getElementById("conv5Day").value, 10) || 1));
    if (Number.isNaN(y)) return;
    showConverterOutput(fiveYToJDN(y, m, d));
  });

  document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const y = parseInt(chip.dataset.y, 10);
      const m = parseInt(chip.dataset.m, 10);
      const d = parseInt(chip.dataset.d, 10);
      showConverterOutput(gregToJDN(y, m, d));
    });
  });

  // Initialize converter to Today
  showConverterOutput(todayJDNGlobal);

  /* ------------------------------------------------------------------------
     8. Leap-Year Algorithm Debugger
     ------------------------------------------------------------------------ */
  const debugYearInput = document.getElementById("debugYearInput");

  function runLeapDebugger() {
    const y = parseInt(debugYearInput.value, 10);
    if (Number.isNaN(y)) return;

    const r1 = mod(y, 5) === 0;
    const r2 = mod(y, 50) === 0;
    const r3 = mod(y - 25, 400) === 0;
    const isLeap = checkLeap5Y(y);

    const s1 = document.getElementById("ruleStep1");
    const s2 = document.getElementById("ruleStep2");
    const s3 = document.getElementById("ruleStep3");

    s1.textContent = r1 ? "MATCH (Add +7d)" : "NO MATCH";
    s1.className = `rule-badge ${r1 ? "pass" : "neutral"}`;

    s2.textContent = r2 ? "SKIP (-7d)" : "NO SKIP";
    s2.className = `rule-badge ${r2 ? "skip" : "neutral"}`;

    s3.textContent = r3 ? "SKIP (-7d)" : "NO SKIP";
    s3.className = `rule-badge ${r3 ? "skip" : "neutral"}`;

    const verdict = document.getElementById("debugVerdict");
    verdict.innerHTML = isLeap
      ? `<span style="color:#fbbf24;">★ YEAR ${y}/2 IS A LEAP YEAR (371 Days · 14 Months · Hany's Week Active)</span>`
      : `<span style="color:var(--brand-cyan-bright);">YEAR ${y}/2 IS A STANDARD YEAR (364 Days · 13 Months · 52 Weeks)</span>`;
  }

  debugYearInput.addEventListener("input", runLeapDebugger);
  document.querySelectorAll(".leap-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      debugYearInput.value = btn.dataset.year;
      runLeapDebugger();
    });
  });
  runLeapDebugger();

  /* ------------------------------------------------------------------------
     9. Economic Friction & Supply Chain ROI Simulator + Canvas Bar Chart
     ------------------------------------------------------------------------ */
  const simProcesses = document.getElementById("simProcesses");
  const simDailyCost = document.getElementById("simDailyCost");

  function updateSimulator() {
    const procs = parseInt(simProcesses.value, 10);
    const costPerDay = parseInt(simDailyCost.value, 10);

    document.getElementById("simProcessesVal").textContent = `${procs} Sequential Processes`;
    document.getElementById("simDailyCostVal").textContent = `$${costPerDay.toLocaleString()} / day`;

    // Paper Section 5.2: ~5 lost days per process per year due to Gregorian weekend drift
    const lostDays = procs * 5;
    const recoveredMonths = (lostDays / 20).toFixed(2);
    const annualSavings = lostDays * costPerDay;

    document.getElementById("kpiLostDays").textContent = `${lostDays} Days/yr`;
    document.getElementById("kpiRecoveredMonths").textContent = `${recoveredMonths} Months`;
    document.getElementById("kpiSavings").textContent = `$${annualSavings.toLocaleString()}`;
    document.getElementById("kpiSeconds").textContent = "2,419,200 s";
  }

  simProcesses.addEventListener("input", updateSimulator);
  simDailyCost.addEventListener("input", updateSimulator);
  updateSimulator();

  function drawQuarterChart() {
    const canvas = document.getElementById("quarterChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const textCol = isLight ? "#0b2545" : "#e2e8f0";
    const mutedCol = isLight ? "#64748b" : "#94a3b8";
    const gridCol = isLight ? "rgba(11,37,69,0.08)" : "rgba(148,163,184,0.14)";

    ctx.clearRect(0, 0, w, h);

    const quarters = ["Q1", "Q2", "Q3", "Q4"];
    const gregDays = [90, 91, 92, 92];
    const fiveYDays = [91, 91, 91, 91];

    const pad = { top: 36, right: 20, bottom: 38, left: 44 };
    const chartW = w - pad.left - pad.right;
    const chartH = h - pad.top - pad.bottom;

    // Horizontal grid lines (88 to 94 days scale for vivid visual clarity)
    const minVal = 87;
    const maxVal = 94;
    ctx.font = "11px 'JetBrains Mono', monospace";
    for (let v = 88; v <= 93; v++) {
      const y = pad.top + chartH - ((v - minVal) / (maxVal - minVal)) * chartH;
      ctx.strokeStyle = gridCol;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.stroke();

      ctx.fillStyle = mutedCol;
      ctx.textAlign = "right";
      ctx.fillText(`${v}d`, pad.left - 8, y + 4);
    }

    const groupW = chartW / 4;
    const barW = Math.min(34, groupW * 0.3);

    quarters.forEach((q, idx) => {
      const gx = pad.left + idx * groupW + groupW / 2;

      // Gregorian Bar
      const gH = ((gregDays[idx] - minVal) / (maxVal - minVal)) * chartH;
      const gY = pad.top + chartH - gH;
      ctx.fillStyle = "#f97316";
      ctx.fillRect(gx - barW - 4, gY, barW, gH);

      ctx.fillStyle = textCol;
      ctx.textAlign = "center";
      ctx.fillText(gregDays[idx], gx - barW / 2 - 4, gY - 6);

      // 5Y_LW Bar
      const fH = ((fiveYDays[idx] - minVal) / (maxVal - minVal)) * chartH;
      const fY = pad.top + chartH - fH;
      ctx.fillStyle = "#10b981";
      ctx.fillRect(gx + 4, fY, barW, fH);

      ctx.fillStyle = textCol;
      ctx.fillText(fiveYDays[idx], gx + barW / 2 + 4, fY - 6);

      // X-axis label
      ctx.fillStyle = mutedCol;
      ctx.fillText(q, gx, h - 14);
    });

    // Legend
    ctx.textAlign = "left";
    ctx.fillStyle = "#f97316";
    ctx.fillRect(pad.left, 10, 12, 12);
    ctx.fillStyle = textCol;
    ctx.fillText("Gregorian /0 (Irregular)", pad.left + 18, 20);

    ctx.fillStyle = "#10b981";
    ctx.fillRect(pad.left + 195, 10, 12, 12);
    ctx.fillStyle = textCol;
    ctx.fillText("5Y_LW /2 (Exact 91d)", pad.left + 213, 20);
  }

  drawQuarterChart();
  window.addEventListener("resize", drawQuarterChart);
})();
