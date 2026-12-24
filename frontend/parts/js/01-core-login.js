/* WorkMate ColorVerse — Pure jQuery + Vanilla ES6+ JavaScript (Strict RBAC + Backend Credentials) */
(function ($) {
  'use strict';

  var STORAGE_KEY = 'workmate_colorverse_rbac_v1';
  var THEME_STORAGE_KEY = 'workmate_colorverse_theme_v1';

  function getStoredTheme() {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch (e) {
      return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    }
  }

  function applyTheme(theme, persist) {
    var nextTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nextTheme);
    if (persist) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch (e) {}
    }
    $('.js-theme-choice').each(function () {
      var $btn = $(this);
      var isCurrent = $btn.data('theme-choice') === nextTheme;
      $btn.attr('aria-pressed', isCurrent ? 'true' : 'false');
    });
  }

  function initThemeSwitcher() {
    applyTheme(getStoredTheme(), false);

    $(document).off('click.wmTheme', '.js-theme-choice').on('click.wmTheme', '.js-theme-choice', function () {
      var choice = String($(this).data('theme-choice') || 'dark');
      applyTheme(choice, true);
    });

    $(window).off('storage.wmTheme').on('storage.wmTheme', function (ev) {
      var original = ev.originalEvent || ev;
      if (original && original.key === THEME_STORAGE_KEY) {
        applyTheme(original.newValue === 'light' ? 'light' : 'dark', false);
      }
    });
  }

  function offsetBirthDateStr(daysFromToday, birthYear) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + Number(daysFromToday || 0));
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return String(birthYear || 1994) + '-' + mm + '-' + dd;
  }

  /**
   * Backend Testing Credentials (mirrors xampp-php/config/credentials.php).
   * Change the email and password values here for Employee, Dept. Manager, and HR Admin testing.
   * Additional employee/manager/admin profiles created by HR Admin are stored automatically.
   */
  var BACKEND_ACCOUNTS = [
    {
      id: 'EMP-001',
      name: 'Kasun Wijesinghe',
      email: 'employee@company.local',
      password: 'Employee@123',
      roleTitle: 'Software Engineer',
      department: 'Engineering',
      portalRole: 'employee',
      birthDate: offsetBirthDateStr(14, 1995),
      presence: 'In Office',
      annualUsed: 4,
      annualTotal: 20,
      sickUsed: 1,
      sickTotal: 10,
      wellnessUsed: 1,
      wellnessTotal: 5,
      shortUsed: 0,
      shortTotal: 24,
      halfUsed: 0,
      halfTotal: 12,
      baseSalaryUsd: 0,
      status: 'Active'
    },
    {
      id: 'MGR-001',
      name: 'Nadeesha Perera',
      email: 'manager@company.local',
      password: 'Manager@123',
      roleTitle: 'Engineering Manager',
      department: 'Engineering',
      portalRole: 'manager',
      birthDate: offsetBirthDateStr(4, 1990),
      presence: 'In Office',
      annualUsed: 2,
      annualTotal: 20,
      sickUsed: 0,
      sickTotal: 10,
      wellnessUsed: 0,
      wellnessTotal: 5,
      shortUsed: 0,
      shortTotal: 24,
      halfUsed: 0,
      halfTotal: 12,
      baseSalaryUsd: 0,
      status: 'Active'
    },
    {
      id: 'ADM-001',
      name: 'Tharushi Jayawardena',
      email: 'admin@company.local',
      password: 'Admin@123',
      roleTitle: 'HR Administrator',
      department: 'People & Ops',
      portalRole: 'admin',
      birthDate: offsetBirthDateStr(22, 1991),
      presence: 'In Office',
      annualUsed: 1,
      annualTotal: 20,
      sickUsed: 0,
      sickTotal: 10,
      wellnessUsed: 0,
      wellnessTotal: 5,
      shortUsed: 0,
      shortTotal: 24,
      halfUsed: 0,
      halfTotal: 12,
      baseSalaryUsd: 0,
      status: 'Active'
    }
  ];

  var DEFAULT_SME_COLLEAGUES = [
    {
      id: 'WM-102',
      name: 'Kavindi Silva',
      email: 'kavindi.silva@ceylonpeak.lk',
      password: '',
      roleTitle: 'UI/UX Product Designer',
      department: 'Product Design',
      portalRole: 'employee',
      birthDate: offsetBirthDateStr(0, 1994),
      presence: 'Remote',
      annualUsed: 3,
      annualTotal: 20,
      sickUsed: 2,
      sickTotal: 10,
      wellnessUsed: 1,
      wellnessTotal: 5,
      shortUsed: 0,
      shortTotal: 24,
      halfUsed: 0,
      halfTotal: 12,
      baseSalaryUsd: 0,
      status: 'Active'
    },
    {
      id: 'WM-103',
      name: 'Dilan Fernando',
      email: 'dilan.fernando@ceylonpeak.lk',
      password: '',
      roleTitle: 'Account Executive',
      department: 'Growth & Sales',
      portalRole: 'employee',
      birthDate: offsetBirthDateStr(9, 1993),
      presence: 'In Office',
      annualUsed: 5,
      annualTotal: 20,
      sickUsed: 1,
      sickTotal: 10,
      wellnessUsed: 0,
      wellnessTotal: 5,
      shortUsed: 0,
      shortTotal: 24,
      halfUsed: 0,
      halfTotal: 12,
      baseSalaryUsd: 0,
      status: 'Active'
    },
    {
      id: 'WM-104',
      name: 'Shehan Bandara',
      email: 'shehan.bandara@ceylonpeak.lk',
      password: '',
      roleTitle: 'QA Automation Engineer',
      department: 'Engineering',
      portalRole: 'employee',
      birthDate: offsetBirthDateStr(90, 1996),
      presence: 'On Leave',
      annualUsed: 6,
      annualTotal: 20,
      sickUsed: 0,
      sickTotal: 10,
      wellnessUsed: 2,
      wellnessTotal: 5,
      shortUsed: 0,
      shortTotal: 24,
      halfUsed: 0,
      halfTotal: 12,
      baseSalaryUsd: 0,
      status: 'On Leave'
    }
  ];

  var DEFAULT_EMPLOYEES_SEED = BACKEND_ACCOUNTS.concat(DEFAULT_SME_COLLEAGUES);

  var DEFAULT_SPECIAL_EVENTS_SEED = [
    {
      id: 'EVT-101',
      title: 'Q4 Production Release Freeze',
      department: 'Engineering',
      startDate: '2026-12-22',
      endDate: '2026-12-23',
      notes: 'Critical deployment window; full Engineering coverage required.',
      createdBy: 'Nadeesha Perera'
    },
    {
      id: 'EVT-102',
      title: 'Annual Company Strategy Day',
      department: 'All Departments',
      startDate: '2026-12-18',
      endDate: '2026-12-18',
      notes: 'All-hands annual planning summit and client showcase.',
      createdBy: 'Tharushi Jayawardena'
    }
  ];

  var DEFAULT_STATE = {
    session: null,
    _bdaySeeded: true,
    _eventsSeeded: true,
    employees: DEFAULT_EMPLOYEES_SEED,
    deptPasscodes: {},
    specialEvents: DEFAULT_SPECIAL_EVENTS_SEED,
    requests: [],
    complaints: [],
    policies: [
      { id: 'annual', name: 'Annual Leave', description: 'Accrues monthly · Configurable annual entitlement', daysPerYear: 20 },
      { id: 'sick', name: 'Sick & Recovery', description: 'Upfront annual sick leave allowance', daysPerYear: 10 },
      { id: 'wellness', name: 'Wellness & Recharge', description: 'Personal recharge days', daysPerYear: 5 },
      { id: 'half_day', name: 'Half-Day Leave', description: 'Yearly half-day session allowance (12/yr)', daysPerYear: 12 },
      { id: 'short', name: 'Short Leave', description: 'Yearly short-leave pass allowance (1.5 hrs per pass)', daysPerYear: 24 }
    ],
    notifications: []
  };

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return $.extend(true, {}, DEFAULT_STATE);
      var parsed = JSON.parse(raw);
      var state = $.extend(true, { session: null, employees: [], deptPasscodes: {}, specialEvents: [], requests: [], complaints: [], policies: [], notifications: [] }, parsed);
      if (!Array.isArray(state.complaints)) {
        state.complaints = [];
      }
      if (!state.deptPasscodes || typeof state.deptPasscodes !== 'object') {
        state.deptPasscodes = {};
      }
      if (!Array.isArray(state.specialEvents)) {
        state.specialEvents = [];
      }
      var mutated = false;
      if (!parsed._bdaySeeded) {
        DEFAULT_EMPLOYEES_SEED.forEach(function (seedEmp) {
          var existing = state.employees.find(function (e) { return e.id === seedEmp.id; });
          if (!existing) {
            state.employees.push($.extend(true, {}, seedEmp));
          } else if (!existing.birthDate) {
            existing.birthDate = seedEmp.birthDate;
          }
        });
        state._bdaySeeded = true;
        mutated = true;
      }
      if (!parsed._eventsSeeded) {
        if (!state.specialEvents.length) {
          state.specialEvents = $.extend(true, [], DEFAULT_SPECIAL_EVENTS_SEED);
        }
        state._eventsSeeded = true;
        mutated = true;
      }
      if (!Array.isArray(state.policies) || !state.policies.length) {
        state.policies = $.extend(true, [], DEFAULT_STATE.policies);
        mutated = true;
      } else {
        var seenPolIds = {};
        var cleanPolicies = [];
        state.policies.forEach(function (p) {
          if (!p || !p.id || seenPolIds[p.id]) {
            mutated = true;
            return;
          }
          seenPolIds[p.id] = true;
          cleanPolicies.push(p);
        });
        if (cleanPolicies.length !== state.policies.length) {
          state.policies = cleanPolicies;
          mutated = true;
        }
      }
      DEFAULT_STATE.policies.forEach(function (defPol) {
        if (!state.policies.some(function (p) { return p && p.id === defPol.id; })) {
          state.policies.push($.extend(true, {}, defPol));
          mutated = true;
        }
      });
      var shortPolObj = state.policies.find(function (p) { return p && p.id === 'short'; });
      if (shortPolObj && String(shortPolObj.description || '').indexOf('15m') !== -1) {
        shortPolObj.description = 'Yearly short-leave pass allowance (1.5 hrs per pass)';
        mutated = true;
      }
      var defaultShortTotal = shortPolObj ? Number(shortPolObj.daysPerYear || 24) : 24;
      var halfPolObj = state.policies.find(function (p) { return p && p.id === 'half_day'; });
      var defaultHalfTotal = halfPolObj ? Number(halfPolObj.daysPerYear || 12) : 12;
      (state.employees || []).forEach(function (emp) {
        if (emp.shortUsed == null) {
          emp.shortUsed = 0;
          mutated = true;
        }
        if (emp.shortTotal == null) {
          emp.shortTotal = defaultShortTotal;
          mutated = true;
        }
        if (emp.halfUsed == null) {
          emp.halfUsed = 0;
          mutated = true;
        }
        if (emp.halfTotal == null) {
          emp.halfTotal = defaultHalfTotal;
          mutated = true;
        }
      });
      if (mutated) {
        saveState(state);
      }
      return state;
    } catch (e) {
      return $.extend(true, {}, DEFAULT_STATE);
    }
  }

  function saveState(st) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (e) {
      // ignore storage quota errors
    }
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  function escapeXml(str) {
    return String(str || '').replace(/[<>&'"]/g, function (c) {
      return { '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c];
    });
  }

  function isSafeAvatarSrc(url) {
    var u = String(url || '').trim();
    if (!u) return false;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(u)) return true;
    if (/^(uploads\/avatars\/|assets\/)[A-Za-z0-9_.\-\/]+\.(png|jpe?g|webp|gif)$/i.test(u) && u.indexOf('..') === -1) return true;
    return false;
  }

  function findEmployeeRecord(st, empId) {
    if (!st || !empId) return null;
    var found = (st.employees || []).find(function (e) { return e.id === empId; });
    if (!found) found = BACKEND_ACCOUNTS.find(function (a) { return a.id === empId; }) || null;
    return found;
  }

  function getEmployeeAvatarUrl(st, empOrId) {
    if (!empOrId) return '';
    if (typeof empOrId === 'object') {
      if (isSafeAvatarSrc(empOrId.avatarUrl)) return empOrId.avatarUrl;
      if (empOrId.id && st) {
        var foundObj = findEmployeeRecord(st, empOrId.id);
        if (foundObj && isSafeAvatarSrc(foundObj.avatarUrl)) return foundObj.avatarUrl;
      }
      return '';
    }
    var rec = st ? findEmployeeRecord(st, String(empOrId)) : null;
    if (rec && isSafeAvatarSrc(rec.avatarUrl)) return rec.avatarUrl;
    if (st && st.session && st.session.id === String(empOrId) && isSafeAvatarSrc(st.session.avatarUrl)) {
      return st.session.avatarUrl;
    }
    return '';
  }

  function renderAvatarHtml(name, sizePx, avatarUrl) {
    var cleanName = String(name || 'WM').trim();
    var initials = cleanName.split(/\s+/).slice(0, 2).map(function (p) { return p[0] || ''; }).join('').toUpperCase() || 'WM';
    if (isSafeAvatarSrc(avatarUrl)) {
      return '<img class="avatar js-avatar-img" src="' + escapeHtml(avatarUrl) + '" alt="' + escapeHtml(cleanName) + ' profile photo" referrerpolicy="no-referrer" data-avatar-initials="' + escapeHtml(initials) + '" data-avatar-size="' + sizePx + '" style="width:' + sizePx + 'px;height:' + sizePx + 'px;">';
    }
    return '<span class="avatar-fallback" style="width:' + sizePx + 'px;height:' + sizePx + 'px;" aria-hidden="true">' + escapeHtml(initials) + '</span>';
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('error', function (ev) {
      var img = ev.target;
      if (!img || img.tagName !== 'IMG' || !img.classList || !img.classList.contains('js-avatar-img')) return;
      var initials = img.getAttribute('data-avatar-initials') || 'WM';
      var sizePx = parseInt(img.getAttribute('data-avatar-size') || '40', 10) || 40;
      var fallback = document.createElement('span');
      fallback.className = 'avatar-fallback';
      fallback.style.width = sizePx + 'px';
      fallback.style.height = sizePx + 'px';
      fallback.setAttribute('aria-hidden', 'true');
      fallback.textContent = initials;
      if (img.parentNode) img.parentNode.replaceChild(fallback, img);
    }, true);
  }

  function calculateBusinessDays(startStr, endStr) {
    if (!startStr || !endStr) return 0;
    var s = new Date(startStr + 'T00:00:00');
    var e = new Date(endStr + 'T00:00:00');
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return 0;
    var days = 0;
    var cur = new Date(s);
    while (cur <= e) {
      var dow = cur.getDay();
      if (dow !== 0 && dow !== 6) days++;
      cur.setDate(cur.getDate() + 1);
    }
    return days;
  }

  function formatRange(startStr, endStr) {
    var s = new Date(startStr + 'T00:00:00');
    var e = new Date(endStr + 'T00:00:00');
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return startStr + ' – ' + endStr;
    var fmt = function (d) { return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }); };
    if (startStr === endStr) return fmt(s) + ', ' + s.getFullYear();
    return fmt(s) + ' – ' + fmt(e) + ', ' + e.getFullYear();
  }

  function todayLabel() {
    return new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  }

  function formatDaysCount(n) {
    var val = Math.round(Number(n || 0) * 10) / 10;
    return Number.isInteger(val) ? String(val) : val.toFixed(1);
  }

  function parseTimeToMinutes(timeStr) {
    var m = /^(\d{2}):(\d{2})$/.exec(String(timeStr || '').trim());
    if (!m) return null;
    var hh = parseInt(m[1], 10);
    var mm = parseInt(m[2], 10);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
    return hh * 60 + mm;
  }

  function formatTime12(timeStr) {
    var mins = parseTimeToMinutes(timeStr);
    if (mins === null) return '';
    var h24 = Math.floor(mins / 60);
    var m = mins % 60;
    var suffix = h24 >= 12 ? 'PM' : 'AM';
    var h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    return h12 + ':' + String(m).padStart(2, '0') + ' ' + suffix;
  }

  function formatDurationMinutes(mins) {
    if (mins <= 0) return '0m';
    var hrs = Math.floor(mins / 60);
    var rem = mins % 60;
    if (hrs > 0 && rem > 0) return hrs + 'h ' + rem + 'm';
    if (hrs > 0) return hrs === 1 ? '1 hr' : (hrs + ' hrs');
    return rem + ' mins';
  }

  function nowTimestampLabel() {
    var d = new Date();
    var datePart = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    var timePart = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    return datePart + ' · ' + timePart;
  }

  function formatLkr(amount) {
    return 'Rs. ' + Number(amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function normalizeReceiptMime(file) {
    if (!file) return '';
    var name = String(file.name || '').toLowerCase().trim();
    var dotIdx = name.lastIndexOf('.');
    var ext = dotIdx >= 0 ? name.slice(dotIdx + 1) : '';
    var extMap = {
      pdf: 'application/pdf',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp'
    };
    var expectedMime = extMap[ext] || '';
    if (!expectedMime) return '';
    var t = String(file.type || '').toLowerCase().trim();
    if (t === 'image/jpg') t = 'image/jpeg';
    if (t && t !== expectedMime) return '';
    return expectedMime;
  }

  function getLeaveBucket(typeStr) {
    var v = String(typeStr || '').toLowerCase();
    if (v.indexOf('short') >= 0) return 'short';
    if (v.indexOf('half') >= 0) return 'half';
    if (v.indexOf('sick') >= 0) return 'sick';
    if (v.indexOf('wellness') >= 0) return 'wellness';
    return 'annual';
  }

  function findOverlappingLeave(st, employeeId, startStr, endStr, excludeReqId, approvedOnly, startTime, endTime) {
    if (!startStr || !endStr || endStr < startStr) return null;
    var reqStartMin = startTime ? parseTimeToMinutes(startTime) : null;
    var reqEndMin = endTime ? parseTimeToMinutes(endTime) : null;
    return st.requests.find(function (r) {
      var statusOk = approvedOnly ? r.status === 'Approved' : r.status !== 'Rejected';
      var notExcluded = !excludeReqId || r.id !== excludeReqId;
      if (!(r.kind === 'leave' &&
        r.employeeId === employeeId &&
        notExcluded &&
        statusOk &&
        r.startDate &&
        r.endDate &&
        r.startDate <= endStr &&
        r.endDate >= startStr)) {
        return false;
      }
      if (reqStartMin !== null && reqEndMin !== null && startStr === endStr && r.startDate === r.endDate && r.startDate === startStr) {
        var exStartMin = parseTimeToMinutes(r.leaveStartTime);
        var exEndMin = parseTimeToMinutes(r.leaveEndTime);
        if (exStartMin !== null && exEndMin !== null) {
          return reqStartMin < exEndMin && reqEndMin > exStartMin;
        }
      }
      return true;
    }) || null;
  }

  function getPendingLeaveDays(st, employeeId, bucket) {
    return Math.round(st.requests.reduce(function (sum, r) {
      if (r.kind === 'leave' && r.employeeId === employeeId && r.status === 'Pending' && getLeaveBucket(r.category) === bucket) {
        return sum + Math.max(0, Number(r.daysCount || 0));
      }
      return sum;
    }, 0) * 10) / 10;
  }

  function getPendingShortCount(st, employeeId) {
    return (st.requests || []).filter(function (r) {
      return r.kind === 'leave' && r.employeeId === employeeId && r.status === 'Pending' && getLeaveBucket(r.category) === 'short';
    }).length;
  }

  function getPendingHalfCount(st, employeeId) {
    return (st.requests || []).filter(function (r) {
      return r.kind === 'leave' && r.employeeId === employeeId && r.status === 'Pending' && getLeaveBucket(r.category) === 'half';
    }).length;
  }

  function getPolicyDays(st, id, fallback) {
    var pol = st.policies.find(function (p) { return p.id === id; });
    return pol ? pol.daysPerYear : fallback;
  }

  function roleLabel(r) {
    if (r === 'manager') return 'Department Manager';
    if (r === 'admin') return 'HR Admin';
    return 'Employee';
  }

  function portalUrlForRole(r) {
    if (r === 'manager') return 'manager.html';
    if (r === 'admin') return 'admin.html';
    return 'employee.html';
  }

  $(function () {
    var page = $('body').data('page');

    // Enforce Strict Role Guard on protected dashboard pages before rendering
    if (page === 'employee' || page === 'manager' || page === 'admin') {
      var guardState = loadState();
      if (!guardState.session || !guardState.session.id) {
        window.location.replace('index.html?required_role=' + encodeURIComponent(page) + '&reason=login_required');
        return;
      }
      if (guardState.session.portalRole !== page) {
        window.location.replace('index.html?required_role=' + encodeURIComponent(page) + '&reason=role_denied');
        return;
      }
    }

    $('.js-today-date').text(todayLabel());

    var motionReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var animFirstSweepDone = { employee: false, admin: false };
    var refreshActivePortalRender = null;

    function animateNumericText($el, targetVal, suffix) {
      if (!$el || !$el.length) return;
      var end = Math.round(Number(targetVal || 0) * 10) / 10;
      var suf = suffix || '';
      var endText = formatDaysCount(end) + suf;
      if (motionReduced || !window.requestAnimationFrame) {
        $el.data('animValue', end).text(endText);
        return;
      }
      var startAttr = $el.data('animValue');
      var start = typeof startAttr === 'number' ? startAttr : 0;
      if (start === end && $el.text() === endText) return;
      var startTime = null;
      var duration = 520;
      $el.data('animValue', end);

      function step(ts) {
        if (startTime === null) startTime = ts;
        var p = Math.min(1, (ts - startTime) / duration);
        var eased = 1 - Math.pow(1 - p, 3);
        var rawCur = start + (end - start) * eased;
        var curText = Number.isInteger(end)
          ? String(Math.round(rawCur))
          : (Math.round(rawCur * 10) / 10).toFixed(1);
        $el.text(curText + suf);
        if (p < 1) {
          window.requestAnimationFrame(step);
        } else {
          $el.text(endText);
        }
      }
      window.requestAnimationFrame(step);
    }

    (function initInteractiveMotion() {
      if (motionReduced) return;

      $(document).on('mousemove', '.hero-circle, .role-card', function (e) {
        var rect = this.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        this.style.setProperty('--mx', Math.round(e.clientX - rect.left) + 'px');
        this.style.setProperty('--my', Math.round(e.clientY - rect.top) + 'px');
      });

      if ('IntersectionObserver' in window) {
        var revealTargets = document.querySelectorAll('.content > section, #emp-workspace-sections > section');
        var revealObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              revealObserver.unobserve(entry.target);
            }
          });
        }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });

        revealTargets.forEach(function (sec) {
          var rect = sec.getBoundingClientRect();
          if (rect.top > window.innerHeight * 0.92) {
            sec.classList.add('reveal-section');
            revealObserver.observe(sec);
          }
        });
      }
    })();

    // Subtle Web Audio UI Click Sound for Interactive Buttons
    (function initButtonClickSound() {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      var audioCtx = null;
      var lastSoundAt = 0;

      function playClickPop(isSoft) {
        var nowMs = Date.now();
        if (nowMs - lastSoundAt < 35) return;
        lastSoundAt = nowMs;
        try {
          if (!audioCtx) audioCtx = new AudioCtx();
          if (audioCtx.state === 'suspended') audioCtx.resume();

          var t = audioCtx.currentTime;
          var osc = audioCtx.createOscillator();
          var gain = audioCtx.createGain();
          osc.type = isSoft ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(isSoft ? 620 : 540, t);
          osc.frequency.exponentialRampToValueAtTime(isSoft ? 280 : 210, t + 0.042);

          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(isSoft ? 0.04 : 0.055, t + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(t);
          osc.stop(t + 0.05);
        } catch (err) {
          // Ignore browser audio policy restrictions
        }
      }

      $(document).on(
        'click',
        'button:not(:disabled), .btn:not(:disabled), .role-card, .leave-mode-card, .tab-btn:not(:disabled), .step-item, .icon-btn:not(:disabled), .sidebar-ctrl-btn:not(:disabled), .portal-chip, .btn-signout',
        function () {
          var isSoft = $(this).is('.tab-btn, .step-item, .portal-chip, .icon-btn, .sidebar-ctrl-btn, .leave-mode-card');
          playClickPop(isSoft);
        }
      );
    })();

    // Sign Out confirmation dialog before clearing session
    function openSignoutConfirmModal(onConfirm) {
      var $modal = $('#signout-confirm-modal');
      var btnClass = page === 'manager' ? 'btn btn-teal' : page === 'admin' ? 'btn btn-orange' : 'btn btn-purple';
      if (!$modal.length) {
        $modal = $(
          '<div id="signout-confirm-modal" class="modal-backdrop" hidden role="dialog" aria-modal="true" aria-labelledby="signout-modal-title">' +
          '  <div class="modal-panel" style="max-width:400px;">' +
          '    <h2 id="signout-modal-title" class="font-headline" style="margin:0 0 8px;font-size:18px;">Sign Out</h2>' +
          '    <p style="margin:0 0 20px;font-size:14px;color:var(--on-surface-variant);">Do you need to sign out of your WorkMate session?</p>' +
          '    <div style="display:flex;justify-content:flex-end;gap:10px;">' +
          '      <button type="button" class="btn btn-outline js-close-modal">Cancel</button>' +
          '      <button type="button" id="confirm-signout-btn" class="' + btnClass + '">Yes, Sign Out</button>' +
          '    </div>' +
          '  </div>' +
          '</div>'
        ).appendTo('body');

        $modal.on('click', function (ev) {
          if (ev.target === this) $modal.prop('hidden', true);
        });
      }
      $('#confirm-signout-btn').attr('class', btnClass).off('click').on('click', onConfirm);
      $modal.appendTo('body').prop('hidden', false);
      $('#confirm-signout-btn').trigger('focus');
    }

    $(document).on('click', '.btn-signout, .js-cpw-signout', function (e) {
      e.preventDefault();
      openSignoutConfirmModal(function () {
        var st = loadState();
        st.session = null;
        saveState(st);
        window.location.href = 'index.html';
      });
    });

    $(document).on('keydown', function (e) {
      if (e.key === 'Escape') {
        $('.modal-backdrop').each(function () {
          if (!$(this).prop('hidden') && $(this).attr('data-lock-dismiss') !== 'true') {
            $(this).prop('hidden', true);
          }
        });
      }
    });

    $(document).on('click', '.modal-backdrop', function (e) {
      if (e.target === this && $(this).attr('data-lock-dismiss') !== 'true') {
        $(this).prop('hidden', true);
      }
    });

    // Common: User-Selectable Dark / Light Theme Switcher
    initThemeSwitcher();

    // Common: Slide-Out Side Menu Bar connected to the Menu icon (with Scroll Spy)
    (function initSlideOutMenu() {
      var $sidebar = $('#portal-sidebar');
      if (!$sidebar.length) return;
      var $toggleBtn = $('#mobile-menu-toggle');
      var $backdrop = $('#sidebar-backdrop');
      var isOpen = false;

      function setMenuOpen(open) {
        isOpen = Boolean(open);
        $sidebar.toggleClass('open', isOpen);
        $backdrop.toggleClass('visible', isOpen);
        $toggleBtn.attr('aria-expanded', isOpen ? 'true' : 'false');
        $toggleBtn.find('.js-menu-btn-icon').text(isOpen ? 'close' : 'menu');
        $toggleBtn.find('.js-menu-btn-label').text(isOpen ? 'Close' : 'Menu');
      }

      $toggleBtn.on('click', function () {
        setMenuOpen(!isOpen);
      });

      $sidebar.on('click', '.js-hide-sidebar', function () {
        setMenuOpen(false);
        $toggleBtn.trigger('focus');
      });

      $backdrop.on('click', function () {
        setMenuOpen(false);
      });

      // Active section link highlight + auto-close on navigation + Scroll Spy
      var $navLinks = $sidebar.find('.nav-link[href^="#"]');
      $navLinks.on('click', function () {
        $navLinks.removeClass('active');
        $(this).addClass('active');
        setMenuOpen(false);
      });

      if ($navLinks.length && 'IntersectionObserver' in window) {
        var spyObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var id = entry.target.getAttribute('id');
              if (id) {
                var $match = $navLinks.filter('[href="#' + id + '"]');
                if ($match.length) {
                  $navLinks.removeClass('active');
                  $match.addClass('active');
                }
              }
            }
          });
        }, { rootMargin: '-25% 0px -60% 0px', threshold: 0.05 });

        $navLinks.each(function () {
          var targetSel = $(this).attr('href');
          var el = targetSel ? document.querySelector(targetSel) : null;
          if (el) spyObserver.observe(el);
        });
      }

      $(document).on('keydown', function (e) {
        if (e.key === 'Escape' && isOpen) {
          setMenuOpen(false);
          $toggleBtn.trigger('focus');
        }
      });

      setMenuOpen(false);
    })();

    $('#notif-btn').on('click', function (e) {
      e.stopPropagation();
      var $pop = $('#notif-popover');
      var willOpen = $pop.prop('hidden');
      $pop.prop('hidden', !willOpen);
      $(this).attr('aria-expanded', willOpen ? 'true' : 'false');
    });

    $(document).on('click', function (e) {
      if (!$(e.target).closest('.notif-wrap').length) {
        $('#notif-popover').prop('hidden', true);
        $('#notif-btn').attr('aria-expanded', 'false');
      }
    });

    function renderNotifications(role) {
      var st = loadState();
      var activeDept = '';
      if (role === 'manager' && st.session) {
        var mgrRow = st.employees.find(function (e) { return e.id === st.session.id; }) || st.session;
        activeDept = String(st.session.activeDepartment || (mgrRow && mgrRow.department) || '').trim();
      }
      var list = st.notifications.filter(function (n) {
        if (n.role !== role) return false;
        if (role === 'manager' && st.session) {
          if (n.employeeId) {
            return n.employeeId === st.session.id;
          }
          if (activeDept && n.department) {
            return String(n.department).toLowerCase() === activeDept.toLowerCase();
          }
          return true;
        }
        if (role === 'employee' && st.session && n.employeeId) {
          return n.employeeId === st.session.id;
        }
        return true;
      });
      var unread = list.some(function (n) { return n.unread; });
      $('#notif-dot').prop('hidden', !unread);
      var $box = $('#notif-list').empty();
      if (!list.length) {
        $box.html('<p style="font-size:12px;color:var(--on-surface-variant);text-align:center;margin:8px 0;">No notifications yet.</p>');
        return;
      }
      list.forEach(function (n) {
        $box.append(
          '<div style="padding:8px 10px;border-radius:10px;background:' + (n.unread ? 'var(--surface-low)' : 'var(--surface-card)') + ';border:1px solid var(--outline-variant);">' +
          '<div style="display:flex;justify-content:space-between;gap:8px;"><strong style="font-size:12px;">' + escapeHtml(n.title) + '</strong><span class="font-mono" style="font-size:11px;color:var(--outline);">' + escapeHtml(n.time) + '</span></div>' +
          '<p style="margin:2px 0 0;font-size:12px;color:var(--on-surface-variant);">' + escapeHtml(n.desc) + '</p></div>'
        );
      });
    }

    $('#mark-read-btn').on('click', function () {
      var st = loadState();
      st.notifications.forEach(function (n) { if (n.role === page) n.unread = false; });
      saveState(st);
      renderNotifications(page);
    });

    // Global Receipt Modal
    $(document).on('click', '.js-view-receipt', function () {
      var reqId = $(this).data('req-id');
      var st = loadState();
      var found = st.requests.find(function (r) { return r.id === reqId; });
      if (!found || !found.receipt) return;
      var rec = found.receipt;
      $('#receipt-modal-title').text(rec.name);
      $('#receipt-modal-meta').text(reqId + ' · ' + Math.max(1, Math.round(rec.sizeBytes / 1024)) + ' KB');
      $('#receipt-download-link').attr('href', rec.dataUrl).attr('download', rec.name);
      var isPdf = rec.mimeType === 'application/pdf' || rec.name.toLowerCase().endsWith('.pdf');
      $('#receipt-modal-body').html(
        isPdf
          ? '<iframe src="' + rec.dataUrl + '" title="Receipt PDF" style="width:100%;height:340px;border:0;"></iframe>'
          : '<img src="' + rec.dataUrl + '" alt="Receipt preview" style="max-width:100%;max-height:360px;object-fit:contain;">'
      );
      $('#receipt-modal').prop('hidden', false);
    });

    $(document).on('click', '.js-close-modal', function () {
      var $backdrop = $(this).closest('.modal-backdrop');
      if ($backdrop.attr('data-lock-dismiss') === 'true') return;
      $backdrop.prop('hidden', true);
    });

    // =========================================================================
    // 1. LOGIN PAGE (index.html)
    // =========================================================================
    if (page === 'login') {
      var params = new URLSearchParams(window.location.search);
      var reqRole = params.get('required_role');
      var reason = params.get('reason');
      var validRoles = ['employee', 'manager', 'admin'];
      var selectedRole = validRoles.indexOf(reqRole) >= 0 ? reqRole : 'employee';

      var roleCfg = {
        employee: { label: 'Sign In as Employee', target: 'employee.html', btnClass: 'btn btn-purple' },
        manager: { label: 'Sign In as Dept. Manager', target: 'manager.html', btnClass: 'btn btn-teal' },
        admin: { label: 'Sign In as HR Admin', target: 'admin.html', btnClass: 'btn btn-orange' }
      };

      function pickRole(r) {
        selectedRole = r;
        var cfg = roleCfg[r] || roleCfg.employee;
        $('#signin-btn').attr('class', cfg.btnClass).find('span:first').text(cfg.label);
        $('.role-card').each(function () {
          var isMatch = $(this).data('role') === r;
          $(this).attr('aria-checked', isMatch ? 'true' : 'false');
          $(this).find('.role-check').text(isMatch ? 'check_circle' : 'radio_button_unchecked')
            .toggleClass('material-filled', isMatch);
        });
      }

      pickRole(selectedRole);

      if (reason === 'role_denied' && reqRole) {
        $('#login-guard-banner')
          .text('Access restricted: Please sign in with a ' + roleLabel(reqRole) + ' account to open the ' + roleLabel(reqRole) + ' dashboard.')
          .prop('hidden', false);
      } else if (reason === 'login_required' && reqRole) {
        $('#login-guard-banner')
          .text('Please sign in with your ' + roleLabel(reqRole) + ' credentials to continue.')
          .prop('hidden', false);
      }

      var curState = loadState();
      if (curState.session && curState.session.portalRole) {
        $('#active-session-label').text('Signed in as ' + curState.session.name + ' (' + roleLabel(curState.session.portalRole) + ')');
        $('#return-own-portal').attr('href', portalUrlForRole(curState.session.portalRole));
        $('#active-session-footer').prop('hidden', false);
      }

      $('.role-card').on('click', function () {
        pickRole($(this).data('role'));
      }).on('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pickRole($(this).data('role'));
        }
      });

      $('#toggle-pw').on('click', function () {
        var $pw = $('#login-password');
        var isHidden = $pw.attr('type') === 'password';
        $pw.attr('type', isHidden ? 'text' : 'password');
        $('#eye-icon').text(isHidden ? 'visibility_off' : 'visibility');
      });

      $('#forgot-pw-link').on('click', function (e) {
        e.preventDefault();
        $('#forgot-email').val($('#login-email').val());
        $('#forgot-feedback').prop('hidden', true);
        $('#forgot-modal').prop('hidden', false);
      });

      $('#forgot-form').on('submit', function (e) {
        e.preventDefault();
        $('#forgot-feedback').text('Password reset instructions requested for ' + $('#forgot-email').val() + '.').prop('hidden', false);
      });

      $('#login-form').on('submit', function (e) {
        e.preventDefault();
        if (!this.checkValidity()) {
          this.reportValidity();
          return;
        }
        var st = loadState();
        var email = String($('#login-email').val() || '').trim().toLowerCase();
        var pw = String($('#login-password').val() || '');

        // 1. Look up in HR Admin-created / persisted profiles first
        var user = st.employees.find(function (emp) {
          return String(emp.email || '').trim().toLowerCase() === email;
        });

        // 2. Otherwise check preconfigured backend testing accounts and sync into employees list
        if (!user) {
          var backendMatch = BACKEND_ACCOUNTS.find(function (acc) { return acc.email.toLowerCase() === email; });
          if (backendMatch && backendMatch.password === pw) {
            user = $.extend(true, {}, backendMatch, {
              annualTotal: getPolicyDays(st, 'annual', 20),
              sickTotal: getPolicyDays(st, 'sick', 10),
              wellnessTotal: getPolicyDays(st, 'wellness', 5),
              shortUsed: Number(backendMatch.shortUsed || 0),
              shortTotal: getPolicyDays(st, 'short', 24),
              halfUsed: Number(backendMatch.halfUsed || 0),
              halfTotal: getPolicyDays(st, 'half_day', 12)
            });
            st.employees.push(user);
          }
        }

        if (!user || (user.password && user.password !== pw)) {
          $('#login-error').text('Invalid email or password.').prop('hidden', false);
          return;
        }

        if (user.status === 'Inactive') {
          $('#login-error').text('Account deactivated: Please contact HR Admin to reactivate your access.').prop('hidden', false);
          return;
        }

        // Enforce strict role matching against the selected portal card
        if (user.portalRole !== selectedRole) {
          $('#login-error')
            .text('Access denied: This account does not have ' + roleLabel(selectedRole) + ' permissions.')
            .prop('hidden', false);
          return;
        }

        $('#login-error').prop('hidden', true);
        var lockOwnDept = user.portalRole === 'manager';
        st.session = {
          id: user.id,
          name: user.name,
          email: user.email,
          roleTitle: user.roleTitle,
          department: user.department,
          avatarUrl: user.avatarUrl || '',
          mustChangePassword: Boolean(user.mustChangePassword),
          requiresOwnPin: lockOwnDept,
          activeDepartment: lockOwnDept ? '' : (user.department || ''),
          unlockedDepts: lockOwnDept ? [] : (user.department ? [user.department] : []),
          portalRole: user.portalRole
        };
        saveState(st);
        window.location.href = (roleCfg[user.portalRole] || roleCfg.employee).target;
      });
    }

