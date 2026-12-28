    // =========================================================================
    // 2. EMPLOYEE DASHBOARD (employee.html)
    // =========================================================================
    function triggerBlobDownload(filename, content, mimeType) {
      var blob = new Blob([content], { type: mimeType });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function downloadDecisionSlip(r, emp, reviewerName) {
      if (!r || (r.status !== 'Approved' && r.status !== 'Rejected')) return;
      var empName = (emp && emp.name) || r.employeeName || 'Employee';
      var empId = (emp && emp.id) || r.employeeId || 'EMP';
      var empDept = (emp && emp.department) || 'Company';
      var empRole = (emp && emp.roleTitle) || 'Team Member';
      var isApproved = r.status === 'Approved';
      var statusColor = isApproved ? '#16A34A' : '#DC2626';
      var statusBg = isApproved ? '#DCFCE7' : '#FEE2E2';
      var typeLabel = r.kind === 'expense' ? 'Expense Claim' : 'Leave Request';
      var decDate = r.decisionAt || r.submittedAt || todayLabel();
      var decidedBy = r.decidedBy || reviewerName || 'Department Manager';
      var safeId = String(r.id || 'record').replace(/[^A-Za-z0-9_-]/g, '');

      var isManagerEmp = Boolean(emp && emp.portalRole === 'manager');
      var reviewerRoleTitle = isManagerEmp ? 'HR Admin' : 'Manager';
      var outcomeBox = !isApproved && r.rejectionReason
        ? '<div class="reason"><span class="label" style="color:#991B1B;">' + reviewerRoleTitle + ' Rejection Reason</span><div>' + escapeHtml(r.rejectionReason) + '</div></div>'
        : (isApproved
          ? '<div class="approved-box"><span class="label" style="color:#166534;">' + reviewerRoleTitle + ' Approval Confirmation</span><div>Approved by ' + escapeHtml(decidedBy) + ' on ' + escapeHtml(decDate) + '.</div></div>'
          : '');

      var html = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
        '<title>Decision Record — ' + escapeHtml(r.id) + '</title>' +
        '<style>body{font-family:system-ui,-apple-system,sans-serif;background:#F8FAFC;color:#0F172A;margin:0;padding:32px 16px;}' +
        '.sheet{max-width:720px;margin:0 auto;background:#FFF;border:1px solid #E2E8F0;border-radius:16px;padding:32px;box-shadow:0 12px 30px rgba(15,23,42,.08);}' +
        '.top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:18px;border-bottom:1px solid #E2E8F0;}' +
        '.brand h1{margin:0;font-size:22px;}.brand p{margin:4px 0 0;font-size:13px;color:#475569;}' +
        '.status-badge{padding:6px 14px;border-radius:9999px;font-weight:700;font-size:13px;color:' + statusColor + ';background:' + statusBg + ';}' +
        '.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:22px 0;}' +
        '.cell{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px;}' +
        '.label{display:block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#64748B;margin-bottom:4px;}' +
        '.val{font-size:14px;font-weight:600;color:#0F172A;}' +
        '.box{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:14px;margin-bottom:14px;font-size:14px;}' +
        '.reason{background:#FEF2F2;border:1px solid #FECACA;color:#991B1B;border-radius:12px;padding:14px;margin-bottom:14px;font-size:14px;}' +
        '.approved-box{background:#F0FDF4;border:1px solid #BBF7D0;color:#166534;border-radius:12px;padding:14px;margin-bottom:14px;font-size:14px;}' +
        '.actions{display:flex;justify-content:space-between;align-items:center;margin-top:22px;padding-top:16px;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;}' +
        '.print-btn{background:#1D4E89;color:#FFF;border:0;border-radius:10px;padding:10px 16px;font-weight:600;cursor:pointer;}' +
        '@media print{body{background:#FFF;padding:0;}.sheet{box-shadow:none;border:0;}.print-btn{display:none;}}</style></head><body>' +
        '<article class="sheet"><header class="top"><div class="brand"><h1>WorkMate — Official Decision Confirmation</h1>' +
        '<p>CeylonPeak Digital Services · ' + escapeHtml(typeLabel) + ' Record</p></div>' +
        '<span class="status-badge">' + escapeHtml(r.status) + '</span></header>' +
        '<section class="grid">' +
        '<div class="cell"><span class="label">Employee Name</span><span class="val">' + escapeHtml(empName) + ' (' + escapeHtml(empId) + ')</span></div>' +
        '<div class="cell"><span class="label">Department &amp; Role</span><span class="val">' + escapeHtml(empDept) + ' · ' + escapeHtml(empRole) + '</span></div>' +
        '<div class="cell"><span class="label">Request ID</span><span class="val">' + escapeHtml(r.id) + '</span></div>' +
        '<div class="cell"><span class="label">Category</span><span class="val">' + escapeHtml(r.category) + '</span></div>' +
        '<div class="cell"><span class="label">Submitted Date &amp; Time</span><span class="val">' + escapeHtml(r.submittedTimestamp || r.submittedAt) + '</span></div>' +
        '<div class="cell"><span class="label">' + escapeHtml(r.status) + ' Date</span><span class="val">' + escapeHtml(decDate) + '</span></div>' +
        '<div class="cell"><span class="label">Reviewed By</span><span class="val">' + escapeHtml(decidedBy) + '</span></div>' +
        '<div class="cell"><span class="label">Decision Status</span><span class="val">' + escapeHtml(r.status) + '</span></div>' +
        '</section><div class="box"><span class="label">Summary Details</span><div>' + escapeHtml(r.details) + '</div>' +
        (r.note ? '<div style="margin-top:8px;color:#475569;"><strong>Employee Note:</strong> ' + escapeHtml(r.note) + '</div>' : '') +
        '</div>' + outcomeBox +
        '<footer class="actions"><span>Generated on ' + escapeHtml(todayLabel()) + '</span><button type="button" class="print-btn" onclick="window.print()">Print / Save as PDF</button></footer>' +
        '</article></body></html>';

      return triggerBlobDownload('WorkMate-Decision-' + safeId + '.html', html, 'text/html;charset=utf-8;');
    }

    function isManagerEmployee(st, empId) {
      var found = findEmployeeRecord(st, empId);
      return Boolean(found && found.portalRole === 'manager');
    }

    function getEmployeeDepartment(st, empId) {
      var found = findEmployeeRecord(st, empId);
      return found && found.department ? String(found.department).trim() : '';
    }

    function getConflictingSpecialEvents(st, dept, startDate, endDate) {
      if (!startDate || !endDate) return [];
      var targetDept = String(dept || '').trim().toLowerCase();
      var list = Array.isArray(st.specialEvents) ? st.specialEvents : [];
      return list.filter(function (ev) {
        if (!ev || !ev.startDate || !ev.endDate) return false;
        var evDept = String(ev.department || 'All Departments').trim().toLowerCase();
        var deptMatch = evDept === 'all departments' || !targetDept || evDept === targetDept;
        return deptMatch && ev.startDate <= endDate && ev.endDate >= startDate;
      });
    }

    function buildSpecialEventConflictReason(conflicts) {
      if (!conflicts || !conflicts.length) return '';
      var parts = conflicts.map(function (ev) {
        return '"' + ev.title + '" (' + formatRange(ev.startDate, ev.endDate) + ')';
      });
      return 'Requested leave conflicts with Special Event ' + parts.join(' & ') + '. Please choose alternative dates.';
    }

    function readReceiptFile(fileInput, onDone, onError) {
      fileInput.setCustomValidity('');
      var f = fileInput.files && fileInput.files[0];
      if (!f) {
        if (onError) onError();
        return;
      }
      var mime = normalizeReceiptMime(f);
      if (!mime) {
        fileInput.setCustomValidity('Only PDF, PNG, JPG, or WEBP files are accepted.');
        fileInput.reportValidity();
        if (onError) onError();
        return;
      }
      if (f.size > 5 * 1024 * 1024) {
        fileInput.setCustomValidity('File must be 5 MB or smaller.');
        fileInput.reportValidity();
        if (onError) onError();
        return;
      }
      var reader = new FileReader();
      reader.onload = function (ev) {
        onDone({ name: f.name, mimeType: mime, sizeBytes: f.size, dataUrl: ev.target.result });
      };
      reader.onerror = function () {
        fileInput.setCustomValidity('Unable to read the selected file. Please try another file.');
        fileInput.reportValidity();
        if (onError) onError();
      };
      reader.readAsDataURL(f);
    }

    function openEmployeeSummaryModal(empId) {
      var st = loadState();
      var emp = st.employees.find(function (e) { return e.id === empId; });
      if (!emp) {
        emp = BACKEND_ACCOUNTS.find(function (a) { return a.id === empId; }) || null;
      }
      if (!emp) return;

      var annTotal = Number(emp.annualTotal || getPolicyDays(st, 'annual', 20));
      var annUsed = Number(emp.annualUsed || 0);
      var annLeft = Math.round(Math.max(0, annTotal - annUsed) * 10) / 10;
      var sickTotal = Number(emp.sickTotal || getPolicyDays(st, 'sick', 10));
      var sickUsed = Number(emp.sickUsed || 0);
      var sickLeft = Math.round(Math.max(0, sickTotal - sickUsed) * 10) / 10;
      var wellTotal = Number(emp.wellnessTotal || getPolicyDays(st, 'wellness', 5));
      var wellUsed = Number(emp.wellnessUsed || 0);
      var wellLeft = Math.round(Math.max(0, wellTotal - wellUsed) * 10) / 10;
      var shortTotal = emp.shortTotal != null ? Number(emp.shortTotal) : getPolicyDays(st, 'short', 24);
      var shortUsed = Number(emp.shortUsed || 0);
      var shortLeft = Math.max(0, shortTotal - shortUsed);
      var pendingShort = getPendingShortCount(st, emp.id);
      var halfTotal = emp.halfTotal != null ? Number(emp.halfTotal) : getPolicyDays(st, 'half_day', 12);
      var halfUsed = Number(emp.halfUsed || 0);
      var halfLeft = Math.max(0, halfTotal - halfUsed);
      var pendingHalf = getPendingHalfCount(st, emp.id);
      var totalGranted = annTotal + sickTotal + wellTotal;
      var totalUsed = Math.round((annUsed + sickUsed + wellUsed) * 10) / 10;
      var totalLeft = Math.round((annLeft + sickLeft + wellLeft) * 10) / 10;

      var todayStr = todayLabel();
      var todayIso = new Date().toISOString().slice(0, 10);
      var empReqs = st.requests.filter(function (r) { return r.employeeId === emp.id; });
      var expReqs = empReqs.filter(function (r) { return r.kind === 'expense'; });
      var todayExp = expReqs.filter(function (r) { return r.submittedIso === todayIso || r.submittedAt === todayStr; });
      var todayLkr = todayExp.reduce(function (s, r) { return s + Number(r.amountLkr != null ? r.amountLkr : (r.amountUsd || 0)); }, 0);
      var approvedLkr = expReqs.filter(function (r) { return r.status === 'Approved'; }).reduce(function (s, r) { return s + Number(r.amountLkr != null ? r.amountLkr : (r.amountUsd || 0)); }, 0);
      var pendingExpCount = expReqs.filter(function (r) { return r.status === 'Pending'; }).length;

      $('#emp-summary-avatar').html(renderAvatarHtml(emp.name, 44, getEmployeeAvatarUrl(st, emp)));
      $('#emp-summary-name').text(emp.name);
      $('#emp-summary-id').text(emp.id + (emp.portalRole === 'manager' ? ' · Dept. Manager' : ''));
      $('#emp-summary-meta').text(emp.roleTitle + ' · ' + emp.department + ' · ' + emp.email + ' · ' + emp.presence);

      var annPct = annTotal > 0 ? Math.round((annLeft / annTotal) * 100) : 0;
      var recentHtml = empReqs.slice(0, 5).map(function (r) {
        var cls = r.status === 'Approved' ? 'pill-approved' : r.status === 'Rejected' ? 'pill-rejected' : 'pill-pending';
        var isToday = r.submittedIso === todayIso || r.submittedAt === todayStr;
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:var(--surface-low);border:1px solid var(--outline-variant);">' +
          '<div><strong style="font-size:13px;display:block;">' + escapeHtml(r.category) + (isToday ? ' <span class="pill pill-teal" style="font-size:10px;padding:1px 7px;margin-left:4px;">Today</span>' : '') + '</strong>' +
          '<span style="font-size:12px;color:var(--on-surface-variant);">' + escapeHtml(r.details) + ' · ' + escapeHtml(r.submittedTimestamp || r.submittedAt) + '</span></div>' +
          '<span class="pill ' + cls + '">' + escapeHtml(r.status) + '</span></div>';
      }).join('');

      if (!recentHtml) {
        recentHtml = '<p style="margin:0;font-size:13px;color:var(--on-surface-variant);">No leave or expense requests submitted yet.</p>';
      }

      var roleStatTiles = emp.portalRole === 'manager'
        ? '  <div class="emp-summary-tile">' +
          '    <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--on-surface-variant);">Total Leaves Got</span>' +
          '    <strong class="font-display tabular-nums" style="font-size:22px;color:var(--success);">' + formatDaysCount(totalLeft) + ' / ' + totalGranted + 'd left</strong>' +
          '    <span style="font-size:12px;color:var(--on-surface-variant);">' + formatDaysCount(totalUsed) + 'd used · ' + empReqs.filter(function (r) { return r.kind === 'leave' && r.status === 'Pending'; }).length + ' pending</span>' +
          '  </div>' +
          '  <div class="emp-summary-tile">' +
          '    <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--on-surface-variant);">Sick &amp; Wellness</span>' +
          '    <strong class="font-display tabular-nums" style="font-size:20px;color:var(--tertiary);">' + formatDaysCount(sickLeft) + 'd · ' + formatDaysCount(wellLeft) + 'd</strong>' +
          '    <span style="font-size:12px;color:var(--on-surface-variant);">Sick (' + sickTotal + 'd) · Wellness (' + wellTotal + 'd)</span>' +
          '  </div>'
        : '  <div class="emp-summary-tile is-claim">' +
          '    <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--on-surface-variant);">Claims Today</span>' +
          '    <strong class="font-display tabular-nums" style="font-size:22px;color:var(--cyan-mist);">' + todayExp.length + (todayExp.length === 1 ? ' claim' : ' claims') + '</strong>' +
          '    <span class="tabular-nums" style="font-size:12px;color:var(--on-surface-variant);">' + escapeHtml(formatLkr(todayLkr)) + ' today</span>' +
          '  </div>' +
          '  <div class="emp-summary-tile is-claim">' +
          '    <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--on-surface-variant);">Approved Claims</span>' +
          '    <strong class="font-display tabular-nums" style="font-size:20px;color:var(--success);">' + escapeHtml(formatLkr(approvedLkr)) + '</strong>' +
          '    <span style="font-size:12px;color:var(--on-surface-variant);">' + pendingExpCount + ' pending · ' + expReqs.length + ' total claims</span>' +
          '  </div>';

      $('#emp-summary-body').html(
        '<div class="emp-summary-grid">' +
        '  <div class="emp-summary-tile">' +
        '    <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--on-surface-variant);">Annual Leave</span>' +
        '    <strong class="font-display tabular-nums" style="font-size:22px;color:var(--secondary);">' + formatDaysCount(annLeft) + ' / ' + annTotal + 'd left</strong>' +
        '    <span style="font-size:12px;color:var(--on-surface-variant);">' + formatDaysCount(annUsed) + 'd used · ' + formatDaysCount(totalLeft) + 'd total left</span>' +
        '  </div>' +
        '  <div class="emp-summary-tile">' +
        '    <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--on-surface-variant);">Half-Day Leave</span>' +
        '    <strong class="font-display tabular-nums" style="font-size:22px;color:#38BDF8;">' + halfLeft + ' / ' + halfTotal + ' left</strong>' +
        '    <span style="font-size:12px;color:var(--on-surface-variant);">' + halfUsed + ' used' + (pendingHalf ? ' · ' + pendingHalf + ' pending' : '') + '</span>' +
        '  </div>' +
        '  <div class="emp-summary-tile">' +
        '    <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--on-surface-variant);">Short Leave</span>' +
        '    <strong class="font-display tabular-nums" style="font-size:22px;color:var(--amber-glow);">' + shortLeft + ' / ' + shortTotal + ' left</strong>' +
        '    <span style="font-size:12px;color:var(--on-surface-variant);">' + shortUsed + ' used' + (pendingShort ? ' · ' + pendingShort + ' pending' : '') + '</span>' +
        '  </div>' +
        roleStatTiles +
        '</div>' +
        '<div style="padding:14px;border-radius:16px;background:var(--surface-low);border:1px solid var(--outline-variant);display:flex;flex-direction:column;gap:8px;">' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">' +
        '    <strong>Leave Quota Breakdown (Got vs. Used)</strong>' +
        '    <span class="tabular-nums" style="color:var(--on-surface-variant);">' + formatDaysCount(totalUsed) + ' / ' + totalGranted + ' total days used</span>' +
        '  </div>' +
        '  <div class="progress-track"><div class="progress-fill" style="width:' + annPct + '%;background:linear-gradient(90deg,#14B8A6,#22D3EE);"></div></div>' +
        '  <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--on-surface-variant);" class="tabular-nums">' +
        '    <span><strong>Annual:</strong> ' + formatDaysCount(annLeft) + '/' + annTotal + 'd left</span>' +
        '    <span><strong>Sick:</strong> ' + formatDaysCount(sickLeft) + '/' + sickTotal + 'd left</span>' +
        '    <span><strong>Wellness:</strong> ' + formatDaysCount(wellLeft) + '/' + wellTotal + 'd left</span>' +
        '    <span><strong>Half-Day:</strong> ' + halfLeft + '/' + halfTotal + ' left</span>' +
        '    <span><strong>Short Leave:</strong> ' + shortLeft + '/' + shortTotal + ' left</span>' +
        '  </div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '  <strong style="font-size:13px;">Recent Requests &amp; Claims</strong>' +
        recentHtml +
        '</div>'
      );

      $('#emp-summary-modal').prop('hidden', false);
      $('#emp-summary-modal .js-close-modal').first().trigger('focus');
    }

    $(document).on('click', '.js-emp-summary', function () {
      openEmployeeSummaryModal($(this).data('emp-id'));
    });

