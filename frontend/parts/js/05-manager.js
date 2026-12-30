    // =========================================================================
    // 3. MANAGER DASHBOARD (manager.html)
    // =========================================================================
    if (page === 'manager') {
      var queueMode = 'all';
      var eventFilter = 'all';
      var dirSearch = '';
      var selectedGateDept = '';

      function getActiveManager(st) {
        if (!st.session) return null;
        return st.employees.find(function (e) { return e.id === st.session.id; }) || st.session;
      }

      function isOwnPinLocked(st) {
        return Boolean(st.session && st.session.requiresOwnPin && (!Array.isArray(st.session.unlockedDepts) || !st.session.unlockedDepts.length));
      }

      function getUnlockedDepts(st) {
        if (isOwnPinLocked(st)) return [];
        var mgr = getActiveManager(st);
        var own = mgr && mgr.department ? String(mgr.department).trim() : '';
        var list = (st.session && Array.isArray(st.session.unlockedDepts)) ? st.session.unlockedDepts.slice() : [];
        if (!list.length && own) {
          list.push(own);
        }
        return list;
      }

      function isDeptUnlocked(st, dept) {
        var target = String(dept || '').trim().toLowerCase();
        if (!target) return false;
        return getUnlockedDepts(st).some(function (d) { return String(d || '').trim().toLowerCase() === target; });
      }

      function getActiveManagerDept(st) {
        if (isOwnPinLocked(st)) return '';
        var mgr = getActiveManager(st);
        var own = mgr && mgr.department ? String(mgr.department).trim() : '';
        var active = st.session && st.session.activeDepartment ? String(st.session.activeDepartment).trim() : '';
        if (active && isDeptUnlocked(st, active)) {
          return active;
        }
        return own;
      }

      var mgrLeaveDocDraft = null;
      var activeMgrLeaveMode = '';

      function refreshMgrQuickLeaveTimestamps() {
        var ts = nowTimestampLabel();
        $('#mgr-short-leave-ts-badge').text('Timestamp: ' + ts);
        $('#mgr-half-leave-ts-badge').text('Timestamp: ' + ts);
      }

      function updateMgrLeaveCalc() {
        var st = loadState();
        var mgr = getActiveManager(st);
        if (!mgr) return 0;
        var type = String($('#mgr-leave-type').val() || '');
        var bucket = getLeaveBucket(type);
        var approvedLeft = bucket === 'sick' ? Math.max(0, Number(mgr.sickTotal || 0) - Number(mgr.sickUsed || 0))
          : bucket === 'wellness' ? Math.max(0, Number(mgr.wellnessTotal || 0) - Number(mgr.wellnessUsed || 0))
          : Math.max(0, Number(mgr.annualTotal || 0) - Number(mgr.annualUsed || 0));
        var pendingHeld = getPendingLeaveDays(st, mgr.id, bucket);
        var avail = Math.round(Math.max(0, approvedLeft - pendingHeld) * 10) / 10;
        var start = String($('#mgr-leave-start').val() || '');
        var end = String($('#mgr-leave-end').val() || '');
        var days = calculateBusinessDays(start, end);
        var proj = Math.round((avail - days) * 10) / 10;
        var overlap = findOverlappingLeave(st, mgr.id, start, end);

        var statusHtml = 'Available: <strong>' + formatDaysCount(avail) + 'd</strong>' +
          (pendingHeld > 0 ? ' <span style="color:var(--on-surface-variant);">(' + formatDaysCount(pendingHeld) + 'd pending HR review)</span>' : '') +
          ' · Business Days: <strong style="color:var(--secondary)">' + days + 'd</strong> · Projected Left: <strong style="color:' + (proj < 0 ? 'var(--error)' : 'var(--success)') + '">' + formatDaysCount(proj) + 'd</strong>';
        if (overlap) {
          statusHtml += '<div style="margin-top:6px;color:var(--error);font-weight:600;">Overlaps existing ' + escapeHtml(overlap.status) + ' leave (' + escapeHtml(overlap.id) + ': ' + escapeHtml(overlap.dateOrRef) + ').</div>';
        }
        $('#mgr-leave-calc-status').html(statusHtml);

        var endEl = $('#mgr-leave-end').get(0);
        if (endEl) {
          endEl.setCustomValidity('');
          if (!start || !end) {
            endEl.setCustomValidity('Select both start and end dates.');
          } else if (end < start) {
            endEl.setCustomValidity('End date must be on or after start date.');
          } else if (days <= 0) {
            endEl.setCustomValidity('Select at least 1 business day (Mon–Fri).');
          } else if (overlap) {
            endEl.setCustomValidity('Selected dates overlap an existing ' + overlap.status.toLowerCase() + ' leave (' + overlap.id + ').');
          } else if (days > avail) {
            endEl.setCustomValidity('Requested ' + days + ' days exceeds your ' + formatDaysCount(avail) + ' remaining days' + (pendingHeld > 0 ? ' (after ' + formatDaysCount(pendingHeld) + ' pending days)' : '') + '.');
          }
        }
        return days;
      }

      function updateMgrShortLeaveCalc() {
        var st = loadState();
        var mgr = getActiveManager(st);
        if (!mgr) return;
        var dateVal = String($('#mgr-short-leave-date').val() || '');
        var startT = String($('#mgr-short-leave-start').val() || '');
        var endT = String($('#mgr-short-leave-end').val() || '');
        var sMin = parseTimeToMinutes(startT);
        var eMin = parseTimeToMinutes(endT);
        var durMin = (sMin !== null && eMin !== null) ? (eMin - sMin) : 0;
        var shortTotal = mgr.shortTotal != null ? Number(mgr.shortTotal) : getPolicyDays(st, 'short', 24);
        var shortUsed = Number(mgr.shortUsed || 0);
        var approvedShortLeft = Math.max(0, shortTotal - shortUsed);
        var pendingShort = getPendingShortCount(st, mgr.id);
        var availShort = Math.max(0, approvedShortLeft - pendingShort);
        var projShort = availShort - 1;
        var overlap = dateVal && durMin > 0
          ? findOverlappingLeave(st, mgr.id, dateVal, dateVal, null, false, startT, endT)
          : null;

        var infoHtml = 'Short Leave Left: <strong style="color:var(--amber-glow)">' + availShort + '</strong>' +
          (pendingShort > 0 ? ' <span style="color:var(--on-surface-variant);">(' + pendingShort + ' pending)</span>' : '') +
          ' · Projected Left: <strong style="color:' + (projShort < 0 ? 'var(--error)' : 'var(--success)') + '">' + projShort + '</strong>' +
          ' · Window: <strong>' + (sMin !== null && eMin !== null && durMin > 0 ? escapeHtml(formatTime12(startT) + ' – ' + formatTime12(endT)) : 'Select times') + '</strong>' +
          ' (<span style="color:' + (durMin === 90 ? 'var(--secondary)' : 'var(--error)') + ';font-weight:600;">' + (durMin > 0 ? formatDurationMinutes(durMin) : '--') + '</span>)';
        if (availShort < 1) {
          infoHtml += '<div style="margin-top:6px;color:var(--error);font-weight:600;">No Short Leaves remaining (' + approvedShortLeft + ' left, ' + pendingShort + ' pending).</div>';
        }
        if (durMin > 0 && durMin !== 90) {
          infoHtml += '<div style="margin-top:6px;color:var(--error);font-weight:600;">Short Leave is strictly 1.5 hours (90 mins) per pass.</div>';
        }
        if (overlap) {
          infoHtml += '<div style="margin-top:6px;color:var(--error);font-weight:600;">Conflicts with ' + escapeHtml(overlap.status) + ' leave (' + escapeHtml(overlap.id) + ': ' + escapeHtml(overlap.dateOrRef) + ').</div>';
        }
        $('#mgr-short-leave-status').html(infoHtml);

        var dateEl = $('#mgr-short-leave-date').get(0);
        var endEl = $('#mgr-short-leave-end').get(0);
        if (dateEl) {
          dateEl.setCustomValidity('');
          if (!dateVal) {
            dateEl.setCustomValidity('Please select a leave date.');
          } else if (availShort < 1) {
            dateEl.setCustomValidity('No Short Leaves remaining for this year.');
          }
        }
        if (endEl) {
          endEl.setCustomValidity('');
          if (sMin === null || eMin === null || durMin <= 0) {
            endEl.setCustomValidity('End time must be after start time.');
          } else if (durMin !== 90) {
            endEl.setCustomValidity('Short Leave is strictly 1.5 hours (90 minutes) per pass.');
          } else if (overlap) {
            endEl.setCustomValidity('Selected date/time overlaps existing leave (' + overlap.id + ').');
          }
        }
      }

      function updateMgrHalfLeaveCalc() {
        var st = loadState();
        var mgr = getActiveManager(st);
        if (!mgr) return;
        var halfTotal = mgr.halfTotal != null ? Number(mgr.halfTotal) : getPolicyDays(st, 'half_day', 12);
        var halfUsed = Number(mgr.halfUsed || 0);
        var pendingHalf = getPendingHalfCount(st, mgr.id);
        var availHalf = Math.max(0, halfTotal - halfUsed - pendingHalf);
        var projHalf = availHalf - 1;
        var dateVal = String($('#mgr-half-leave-date').val() || '');
        var startT = String($('#mgr-half-leave-start').val() || '');
        var endT = String($('#mgr-half-leave-end').val() || '');
        var sMin = parseTimeToMinutes(startT);
        var eMin = parseTimeToMinutes(endT);
        var bizDays = dateVal ? calculateBusinessDays(dateVal, dateVal) : 0;
        var overlap = dateVal && sMin !== null && eMin !== null && eMin > sMin
          ? findOverlappingLeave(st, mgr.id, dateVal, dateVal, null, false, startT, endT)
          : null;

        var infoHtml = 'Half-Day Left: <strong style="color:#38BDF8">' + availHalf + '</strong>' +
          (pendingHalf > 0 ? ' <span style="color:var(--on-surface-variant);">(' + pendingHalf + ' pending)</span>' : '') +
          ' · Projected Left: <strong style="color:' + (projHalf < 0 ? 'var(--error)' : 'var(--success)') + '">' + projHalf + '</strong>' +
          ' · Window: <strong>' + (formatTime12(startT) || '--') + ' – ' + (formatTime12(endT) || '--') + '</strong>';
        if (availHalf < 1) {
          infoHtml += '<div style="margin-top:6px;color:var(--error);font-weight:600;">No Half-Day Leaves remaining (' + halfUsed + ' used, ' + pendingHalf + ' pending out of ' + halfTotal + '/year).</div>';
        }
        if (dateVal && bizDays === 0) {
          infoHtml += '<div style="margin-top:6px;color:var(--error);font-weight:600;">Please choose a weekday (Mon–Fri) for Half-Day leave.</div>';
        }
        if (overlap) {
          infoHtml += '<div style="margin-top:6px;color:var(--error);font-weight:600;">Conflicts with ' + escapeHtml(overlap.status) + ' leave (' + escapeHtml(overlap.id) + ': ' + escapeHtml(overlap.dateOrRef) + ').</div>';
        }
        $('#mgr-half-leave-status').html(infoHtml);

        var endEl = $('#mgr-half-leave-end').get(0);
        if (endEl) {
          endEl.setCustomValidity('');
          if (!dateVal) {
            endEl.setCustomValidity('Please select a leave date.');
          } else if (availHalf < 1) {
            endEl.setCustomValidity('No Half-Day Leaves remaining for this year.');
          } else if (bizDays <= 0) {
            endEl.setCustomValidity('Select a weekday (Mon–Fri) for Half-Day leave.');
          } else if (sMin === null || eMin === null || eMin <= sMin) {
            endEl.setCustomValidity('To Time must be after From Time.');
          } else if (overlap) {
            endEl.setCustomValidity('Selected date/time overlaps existing leave (' + overlap.id + ').');
          }
        }
      }

      function setMgrLeaveMode(mode) {
        activeMgrLeaveMode = mode;
        $('.js-mgr-leave-mode-btn').each(function () {
          $(this).attr('aria-pressed', $(this).data('leave-mode') === mode ? 'true' : 'false');
        });
        $('#mgr-leave-mode-prompt').prop('hidden', Boolean(mode));
        $('#mgr-leave-form').prop('hidden', mode !== 'annual');
        $('#mgr-short-leave-form').prop('hidden', mode !== 'short');
        $('#mgr-half-leave-form').prop('hidden', mode !== 'half');
        refreshMgrQuickLeaveTimestamps();
        if (mode === 'annual') {
          updateMgrLeaveCalc();
          $('#mgr-leave-start').trigger('focus');
        } else if (mode === 'short') {
          updateMgrShortLeaveCalc();
          $('#mgr-short-leave-date').trigger('focus');
        } else if (mode === 'half') {
          updateMgrHalfLeaveCalc();
          $('#mgr-half-leave-date').trigger('focus');
        }
      }

      function renderManagerMyLeave(st, mgr) {
        if (!mgr) return;
        var annLeft = Math.round(Math.max(0, Number(mgr.annualTotal || 0) - Number(mgr.annualUsed || 0)) * 10) / 10;
        var sickLeft = Math.round(Math.max(0, Number(mgr.sickTotal || 0) - Number(mgr.sickUsed || 0)) * 10) / 10;
        var wellLeft = Math.round(Math.max(0, Number(mgr.wellnessTotal || 0) - Number(mgr.wellnessUsed || 0)) * 10) / 10;
        var halfTotal = mgr.halfTotal != null ? Number(mgr.halfTotal) : getPolicyDays(st, 'half_day', 12);
        var halfUsed = Number(mgr.halfUsed || 0);
        var halfLeft = Math.max(0, halfTotal - halfUsed);
        var shortTotal = mgr.shortTotal != null ? Number(mgr.shortTotal) : getPolicyDays(st, 'short', 24);
        var shortUsed = Number(mgr.shortUsed || 0);
        var shortLeft = Math.max(0, shortTotal - shortUsed);

        $('#mgr-my-ann-left').text(formatDaysCount(annLeft));
        $('#mgr-my-ann-meta').text(formatDaysCount(mgr.annualUsed || 0) + ' used of ' + (mgr.annualTotal || 0) + ' days');
        $('#mgr-my-sick-left').text(formatDaysCount(sickLeft));
        $('#mgr-my-sick-meta').text(formatDaysCount(mgr.sickUsed || 0) + ' used of ' + (mgr.sickTotal || 0) + ' days');
        $('#mgr-my-well-left').text(formatDaysCount(wellLeft));
        $('#mgr-my-well-meta').text(formatDaysCount(mgr.wellnessUsed || 0) + ' used of ' + (mgr.wellnessTotal || 0) + ' days');
        $('#mgr-my-half-left').text(halfLeft);
        $('#mgr-my-half-meta').text(halfUsed + ' used of ' + halfTotal + ' / year');
        $('#mgr-my-short-left').text(shortLeft);
        $('#mgr-my-short-meta').text(shortUsed + ' used of ' + shortTotal + ' / year');

        var myLeaves = (st.requests || []).filter(function (r) {
          return r.kind === 'leave' && r.employeeId === mgr.id;
        });
        $('#nav-mgr-my-leave-count').text(myLeaves.length);
        $('#mgr-my-leave-count').text(myLeaves.length + (myLeaves.length === 1 ? ' request' : ' requests'));

        var $list = $('#mgr-my-leave-list').empty();
        if (!myLeaves.length) {
          $list.html('<p style="margin:6px 0;font-size:13px;color:var(--on-surface-variant);">No personal leave requests submitted yet. Select a leave type on the left to submit one to HR Admin.</p>');
        } else {
          myLeaves.forEach(function (r) {
            var cls = r.status === 'Approved' ? 'pill-approved' : r.status === 'Rejected' ? 'pill-rejected' : 'pill-pending';
            var isDecided = r.status === 'Approved' || r.status === 'Rejected';
            var reviewerNote = isDecided
              ? 'Reviewed by ' + escapeHtml(r.decidedBy || 'HR Admin') + (r.decisionAt ? ' · ' + escapeHtml(r.decisionAt) : '')
              : 'Awaiting HR Admin approval';
            var rejHtml = (r.status === 'Rejected' && r.rejectionReason)
              ? '<div style="padding:7px 10px;border-radius:10px;background:var(--error-container);color:var(--on-error-container);font-size:12px;"><strong>HR Rejection Reason:</strong> ' + escapeHtml(r.rejectionReason) + '</div>'
              : '';
            var actHtml = r.status === 'Pending'
              ? '<button type="button" class="btn btn-outline js-mgr-withdraw-my-req" data-req-id="' + escapeHtml(r.id) + '" style="padding:5px 10px;font-size:12px;color:var(--error);border-color:rgba(248,113,113,0.4);">Withdraw</button>'
              : '<button type="button" class="btn btn-outline js-mgr-download-my-slip" data-req-id="' + escapeHtml(r.id) + '" style="padding:5px 10px;font-size:12px;">Download Record</button>';

            $list.append(
              '<div style="padding:12px 14px;border-radius:14px;background:var(--surface-low);border:1px solid var(--outline-variant);display:flex;flex-direction:column;gap:7px;">' +
              '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '      <span class="font-mono tabular-nums" style="font-size:12px;font-weight:700;color:var(--secondary);">' + escapeHtml(r.id) + '</span>' +
              '      <strong style="font-size:14px;">' + escapeHtml(r.category) + '</strong>' +
              '    </div>' +
              '    <span class="pill ' + cls + '">' + escapeHtml(r.status) + '</span>' +
              '  </div>' +
              '  <div class="tabular-nums" style="font-size:12px;color:var(--on-surface);">' + escapeHtml(r.details) + '</div>' +
              '  <div style="font-size:12px;color:var(--on-surface-variant);">' + escapeHtml(r.note) + '</div>' +
              rejHtml +
              '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:6px;border-top:1px solid var(--outline-variant);">' +
              '    <span class="tabular-nums" style="font-size:11px;color:var(--outline);">' + reviewerNote + '</span>' +
              actHtml +
              '  </div>' +
              '</div>'
            );
          });
        }

        refreshMgrQuickLeaveTimestamps();
        if (activeMgrLeaveMode === 'annual') updateMgrLeaveCalc();
        else if (activeMgrLeaveMode === 'short') updateMgrShortLeaveCalc();
        else if (activeMgrLeaveMode === 'half') updateMgrHalfLeaveCalc();
      }

      function getSpecialEventCalendarMeta(ev, todayIso) {
        var months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        var s = new Date(String(ev.startDate || todayIso) + 'T00:00:00');
        var e = new Date(String(ev.endDate || ev.startDate || todayIso) + 'T00:00:00');
        var t = new Date(todayIso + 'T00:00:00');
        if (isNaN(s.getTime())) s = new Date();
        if (isNaN(e.getTime()) || e < s) e = new Date(s);

        var pad2 = function (n) { return n < 10 ? '0' + n : String(n); };
        var monthAbbr = months[s.getMonth()] || 'EVT';
        var dayDisplay = (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth())
          ? (s.getDate() === e.getDate() ? pad2(s.getDate()) : (pad2(s.getDate()) + '–' + pad2(e.getDate())))
          : (pad2(s.getDate()) + '+');
        var durationDays = Math.max(1, Math.round((e.getTime() - s.getTime()) / 86400000) + 1);
        var isPast = String(ev.endDate || '') < todayIso;
        var isActive = String(ev.startDate || '') <= todayIso && String(ev.endDate || '') >= todayIso;
        var timingLabel = 'Scheduled';
        if (isActive) {
          timingLabel = ev.startDate === ev.endDate ? 'Today' : 'Active Now';
        } else if (isPast) {
          timingLabel = 'Completed';
        } else {
          var diffDays = Math.round((s.getTime() - t.getTime()) / 86400000);
          timingLabel = diffDays === 1 ? 'Tomorrow' : ('In ' + diffDays + ' days');
        }
        return {
          monthAbbr: monthAbbr,
          dayDisplay: dayDisplay,
          yearLabel: String(s.getFullYear()),
          durationDays: durationDays,
          isPast: isPast,
          isActive: isActive,
          timingLabel: timingLabel
        };
      }

      function getEventLeaveOverlaps(st, ev, mgrDept) {
        var evDept = String(ev.department || 'All Departments').trim().toLowerCase();
        return (st.requests || []).filter(function (r) {
          if (!r || r.kind !== 'leave' || r.status === 'Rejected' || !r.startDate || !r.endDate) return false;
          if (!(r.startDate <= ev.endDate && r.endDate >= ev.startDate)) return false;
          var empDept = getEmployeeDepartment(st, r.employeeId).toLowerCase();
          if (mgrDept && empDept && empDept !== mgrDept.toLowerCase()) return false;
          return evDept === 'all departments' || !empDept || evDept === empDept;
        });
      }

      function renderManager() {
        var st = loadState();
        var mgr = getActiveManager(st);
        var ownDept = mgr && mgr.department ? String(mgr.department).trim() : '';
        var lockedOwn = isOwnPinLocked(st);
        var mgrDept = getActiveManagerDept(st);

        $('#mgr-own-dept-gate').prop('hidden', !lockedOwn);
        $('#kpis, #mgr-events-radar, #pending-approvals, #mgr-my-leave, #special-events, #team-overview, #mgr-dept-select-wrap').prop('hidden', lockedOwn);
        $('#sidebar-mgr-avatar').html(renderAvatarHtml(mgr ? mgr.name : 'DM', 40, getEmployeeAvatarUrl(st, mgr)));
        $('#sidebar-mgr-name').text(mgr ? mgr.name : 'Department Manager');
        $('#sidebar-mgr-role').text(mgr ? (mgr.roleTitle + ((mgrDept || ownDept) ? ' · ' + (mgrDept || ownDept) : '')) : 'Approval Console');

        if (lockedOwn) {
          var gateDepts = ['Engineering', 'Product Design', 'Growth & Sales', 'People & Ops'];
          st.employees.forEach(function (e) {
            var d = String(e.department || '').trim();
            if (d && gateDepts.indexOf(d) === -1) gateDepts.push(d);
          });
          if (!selectedGateDept || gateDepts.indexOf(selectedGateDept) === -1) {
            selectedGateDept = (ownDept && gateDepts.indexOf(ownDept) !== -1) ? ownDept : gateDepts[0];
          }
          var $gateGrid = $('#mgr-gate-dept-grid').empty();
          gateDepts.forEach(function (dOpt) {
            var isSel = dOpt.toLowerCase() === selectedGateDept.toLowerCase();
            var isAssigned = Boolean(ownDept && dOpt.toLowerCase() === ownDept.toLowerCase());
            var hasPinSet = Boolean((st.deptPasscodes && st.deptPasscodes[dOpt]) || (isAssigned && mgr && mgr.managerPin));
            var cardHtml =
              '<div class="role-card js-mgr-gate-dept-card" role="radio" tabindex="0" aria-checked="' + (isSel ? 'true' : 'false') + '" data-dept="' + escapeHtml(dOpt) + '" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:14px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                  '<strong style="font-size:15px;color:var(--secondary);">' + escapeHtml(dOpt) + '</strong>' +
                  (isAssigned ? '<span class="pill pill-teal" style="font-size:10px;padding:2px 7px;">Yours</span>' : '') +
                '</div>' +
                '<span class="pill ' + (hasPinSet ? 'pill-approved' : 'pill-pending') + '" style="font-size:10px;padding:2px 8px;align-self:flex-start;">' +
                  (hasPinSet ? '5-Digit PIN Ready' : 'No PIN Set') +
                '</span>' +
              '</div>';
            $gateGrid.append(cardHtml);
          });
          $('#mgr-gate-selected-dept').val(selectedGateDept);
          $('#mgr-gate-selected-label').text(selectedGateDept);
          $('#mgr-own-gate-submit').text('Open ' + selectedGateDept + ' Dashboard');
          $('#mgr-dept-pill').text('STEP 2 · 4 DEPARTMENT LOGINS');
          $('#mgr-dept-title').text('Select Your Department Login');
          $('#mgr-scope-subtitle').text('Choose a department below and enter its 5-digit numeric password to open that dashboard.');
          $('#mgr-own-gate-input').trigger('focus');
          return;
        }
        maybePromptFirstLoginPasswordChange(st);

        var $deptSel = $('#mgr-dept-select');
        if ($deptSel.length) {
          var baseDepts = ['Engineering', 'Product Design', 'Growth & Sales', 'People & Ops'];
          st.employees.forEach(function (e) {
            var d = String(e.department || '').trim();
            if (d && baseDepts.indexOf(d) === -1) baseDepts.push(d);
          });
          if (mgrDept && baseDepts.indexOf(mgrDept) === -1) baseDepts.push(mgrDept);
          $deptSel.empty();
          baseDepts.forEach(function (d) {
            var label = isDeptUnlocked(st, d) ? d : (d + ' (Locked)');
            $deptSel.append($('<option>', { value: d, text: label }));
          });
          if (mgrDept) $deptSel.val(mgrDept);
        }

        if (mgrDept) {
          $('#mgr-dept-pill').text(mgrDept.toUpperCase() + ' · DEPARTMENT MANAGER HUB');
          $('#mgr-dept-title').text(mgrDept + ' Team Operations');
          $('#mgr-scope-subtitle').html('Managing <strong>' + escapeHtml(mgrDept) + '</strong> approvals · manager leave requests route exclusively to HR Admin.');
        }

        var deptEmployees = mgrDept
          ? st.employees.filter(function (e) { return String(e.department || '').trim().toLowerCase() === mgrDept.toLowerCase(); })
          : st.employees;

        // Exclude Department Managers' own requests from the Department Manager approval queue (HR Admin reviews them)
        var deptRequests = st.requests.filter(function (r) {
          if (isManagerEmployee(st, r.employeeId)) return false;
          if (mgr && r.employeeId === mgr.id) return false;
          if (mgrDept && getEmployeeDepartment(st, r.employeeId).toLowerCase() !== mgrDept.toLowerCase()) return false;
          return true;
        });

        var pending = deptRequests.filter(function (r) { return r.status === 'Pending'; });
        var pLeave = pending.filter(function (r) { return r.kind === 'leave'; }).length;
        var pExp = pending.filter(function (r) { return r.kind === 'expense'; }).length;
        var approvedExpenses = deptRequests
          .filter(function (r) { return r.kind === 'expense' && r.status === 'Approved'; })
          .reduce(function (s, r) { return s + Number(r.amountLkr != null ? r.amountLkr : (r.amountUsd || 0)); }, 0);

        var totalStaff = deptEmployees.length;
        var inOffice = deptEmployees.filter(function (e) { return e.presence === 'In Office'; }).length;
        var remote = deptEmployees.filter(function (e) { return e.presence === 'Remote'; }).length;
        var onLeave = deptEmployees.filter(function (e) { return e.presence === 'On Leave'; }).length;

        animateNumericText($('#mgr-pending-count'), pending.length);
        $('#nav-mgr-pending-count').text(pending.length);
        $('#mgr-pending-breakdown').text(pLeave + ' leave · ' + pExp + ' expense');
        $('#mgr-avail-count').text((inOffice + remote) + ' / ' + totalStaff);
        $('#mgr-avail-breakdown').text(inOffice + ' in office · ' + remote + ' remote · ' + onLeave + ' on leave');
        $('#mgr-monthly-exp').text(formatLkr(approvedExpenses));

        var queue = deptRequests.filter(function (r) {
          if (queueMode === 'pending') return r.status === 'Pending';
          if (queueMode === 'approved') return r.status === 'Approved';
          if (queueMode === 'rejected') return r.status === 'Rejected';
          return r.status === 'Pending' || r.justDecided;
        });

        var $qGrid = $('#mgr-queue-grid').empty();
        if (!queue.length) {
          var emptyMsg = queueMode === 'approved' ? 'No approved requests recorded yet.'
            : queueMode === 'rejected' ? 'No rejected requests recorded yet.'
            : 'No pending requests in ' + (mgrDept || 'your department') + ' queue.';
          $qGrid.html('<div class="card card-teal" style="grid-column:1/-1;text-align:center;"><strong>' + escapeHtml(emptyMsg) + '</strong><p style="margin:4px 0 0;font-size:13px;color:var(--on-surface-variant);">Leave and expense submissions from your department will appear here.</p></div>');
        } else {
          queue.forEach(function (r) {
            var cls = r.status === 'Approved' ? 'pill-approved' : r.status === 'Rejected' ? 'pill-rejected' : 'pill-pending';
            var reqDept = getEmployeeDepartment(st, r.employeeId) || mgrDept;
            var reqEmp = st.employees.find(function (e) { return e.id === r.employeeId; }) || BACKEND_ACCOUNTS.find(function (a) { return a.id === r.employeeId; });
            var shortQuotaHtml = '';
            if (r.kind === 'leave' && getLeaveBucket(r.category) === 'short' && reqEmp) {
              var empShortTotal = reqEmp.shortTotal != null ? Number(reqEmp.shortTotal) : getPolicyDays(st, 'short', 24);
              var empShortLeft = Math.max(0, empShortTotal - Number(reqEmp.shortUsed || 0));
              shortQuotaHtml = '<span class="pill pill-pending font-mono tabular-nums" style="display:inline-flex;align-items:center;margin-bottom:6px;font-size:11px;">Short Leave Left: ' + empShortLeft + ' / ' + empShortTotal + '</span>';
            } else if (r.kind === 'leave' && getLeaveBucket(r.category) === 'half' && reqEmp) {
              var empHalfTotal = reqEmp.halfTotal != null ? Number(reqEmp.halfTotal) : getPolicyDays(st, 'half_day', 12);
              var empHalfLeft = Math.max(0, empHalfTotal - Number(reqEmp.halfUsed || 0));
              shortQuotaHtml = '<span class="pill pill-purple font-mono tabular-nums" style="display:inline-flex;align-items:center;margin-bottom:6px;font-size:11px;">Half-Day Left: ' + empHalfLeft + ' / ' + empHalfTotal + '</span>';
            }
            var eventConflicts = (r.kind === 'leave' && r.startDate && r.endDate)
              ? getConflictingSpecialEvents(st, reqDept, r.startDate, r.endDate)
              : [];
            var conflictSummary = eventConflicts.map(function (ev) {
              return ev.title + ' (' + formatRange(ev.startDate, ev.endDate) + ' · ' + ev.department + ')';
            }).join('; ');
            var conflictReason = buildSpecialEventConflictReason(eventConflicts);
            var conflictBannerHtml = eventConflicts.length
              ? '<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--warning-container);color:var(--on-warning-container);border:1px solid rgba(245,158,11,0.38);font-size:12px;">' +
                '<strong style="display:block;margin-bottom:2px;">Special Event Conflict Detected</strong>' +
                eventConflicts.map(function (ev) {
                  return '<div>' + escapeHtml(ev.title) + ' · <span class="font-mono tabular-nums">' + escapeHtml(formatRange(ev.startDate, ev.endDate)) + '</span> (' + escapeHtml(ev.department) + ')</div>';
                }).join('') +
                '</div>'
              : '';
            var receiptHtml = r.receipt
              ? '<button type="button" class="pill pill-teal js-view-receipt" data-req-id="' + escapeHtml(r.id) + '" style="border:0;cursor:pointer;margin-top:8px;">Inspect Receipt (' + escapeHtml(r.receipt.name) + ')</button>'
              : '';
            var rejectionNoteHtml = (r.status === 'Rejected' && r.rejectionReason)
              ? '<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--error-container);color:var(--on-error-container);font-size:12px;"><strong>Rejection reason:</strong> ' + escapeHtml(r.rejectionReason) + '</div>'
              : '';
            var summaryAttr = escapeHtml(r.employeeName + ' · ' + r.summaryLine + ' (' + r.dateOrRef + ')');
            var decDateNote = r.decisionAt ? ' · ' + escapeHtml(r.decisionAt) : '';
            var footerHtml = r.status === 'Pending'
              ? '<button type="button" class="btn btn-teal js-mgr-decide" data-req-id="' + escapeHtml(r.id) + '" data-decision="Approved" style="flex:1;">Approve</button>' +
                '<button type="button" class="btn btn-danger js-mgr-open-reject" data-req-id="' + escapeHtml(r.id) + '" data-summary="' + summaryAttr + '" data-event-conflict="' + escapeHtml(conflictSummary) + '" data-event-reason="' + escapeHtml(conflictReason) + '" style="flex:1;">Reject</button>'
              : '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;flex-wrap:wrap;">' +
                '<span style="font-size:12px;color:var(--on-surface-variant);">Recorded: <strong>' + escapeHtml(r.status) + '</strong>' + decDateNote + '</span>' +
                '<button type="button" class="btn btn-outline js-mgr-download-slip" data-req-id="' + escapeHtml(r.id) + '" style="padding:6px 11px;font-size:12px;">Download Record</button>' +
                '</div>';
            $qGrid.append(
              '<article class="card card-teal" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">' +
              '<header style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">' +
              '<div style="display:flex;align-items:center;gap:10px;">' + renderAvatarHtml(r.employeeName, 40, getEmployeeAvatarUrl(st, r.employeeId)) +
              '<div><button type="button" class="emp-summary-trigger js-emp-summary" data-emp-id="' + escapeHtml(r.employeeId) + '" title="View employee summary" style="font-size:16px;"><span>' + escapeHtml(r.employeeName) + '</span></button>' +
              '<span style="display:block;font-size:12px;color:var(--on-surface-variant);">' + escapeHtml(r.summaryLine) + '</span></div></div>' +
              '<span class="pill ' + cls + '">' + escapeHtml(r.status) + '</span></header>' +
              '<div><span class="font-mono tabular-nums" style="font-size:12px;color:var(--secondary);display:block;margin-bottom:4px;">' + escapeHtml(r.dateOrRef) + '</span>' +
              '<span class="tabular-nums" style="font-size:11px;color:var(--outline);display:block;margin-bottom:6px;">Submitted: ' + escapeHtml(r.submittedTimestamp || r.submittedAt || '') + '</span>' +
              shortQuotaHtml +
              '<p style="margin:0;font-size:14px;color:var(--on-surface-variant);">' + escapeHtml(r.note) + '</p>' + conflictBannerHtml + receiptHtml + rejectionNoteHtml + '</div>' +
              '<footer style="display:flex;gap:8px;padding-top:10px;border-top:1px solid var(--outline-variant);">' + footerHtml + '</footer></article>'
            );
          });
        }

        // Special Events Radar & Calendar-Leaf Event Deck
        var todayIso = new Date().toISOString().slice(0, 10);
        var scopedEvents = (Array.isArray(st.specialEvents) ? st.specialEvents : []).filter(function (ev) {
          if (!ev) return false;
          var evDept = String(ev.department || 'All Departments').trim().toLowerCase();
          return !mgrDept || evDept === 'all departments' || evDept === mgrDept.toLowerCase();
        }).map(function (ev) {
          var meta = getSpecialEventCalendarMeta(ev, todayIso);
          var overlaps = getEventLeaveOverlaps(st, ev, mgrDept);
          var pendingOverlaps = overlaps.filter(function (r) { return r.status === 'Pending'; });
          return {
            ev: ev,
            meta: meta,
            overlaps: overlaps,
            pendingOverlaps: pendingOverlaps
          };
        }).sort(function (a, b) {
          return String(a.ev.startDate || '').localeCompare(String(b.ev.startDate || ''));
        });

        var totalConflictEvents = scopedEvents.filter(function (item) { return item.overlaps.length > 0; }).length;
        var upcomingActiveCount = scopedEvents.filter(function (item) { return !item.meta.isPast; }).length;
        $('#nav-mgr-events-count').text(scopedEvents.length);

        var radarSummaryText = scopedEvents.length
          ? (upcomingActiveCount + ' upcoming or active · ' + (totalConflictEvents ? (totalConflictEvents + (totalConflictEvents === 1 ? ' event has' : ' events have') + ' overlapping leave requests') : 'No overlapping leave requests flagged'))
          : 'No special events scheduled yet — add key dates so leave requests are automatically checked.';
        $('#mgr-radar-summary').text(radarSummaryText);

        var radarItems = scopedEvents.slice().sort(function (a, b) {
          if (a.meta.isPast !== b.meta.isPast) return a.meta.isPast ? 1 : -1;
          if ((b.pendingOverlaps.length > 0) !== (a.pendingOverlaps.length > 0)) {
            return b.pendingOverlaps.length > 0 ? 1 : -1;
          }
          if ((b.overlaps.length > 0) !== (a.overlaps.length > 0)) {
            return b.overlaps.length > 0 ? 1 : -1;
          }
          return String(a.ev.startDate || '').localeCompare(String(b.ev.startDate || ''));
        }).slice(0, 4);

        var $radarGrid = $('#mgr-radar-grid').empty();
        if (!radarItems.length) {
          $radarGrid.html(
            '<div style="grid-column:1/-1;padding:14px 16px;border-radius:14px;background:var(--surface-low);border:1px dashed var(--outline-variant);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
              '<span style="font-size:13px;color:var(--on-surface-variant);">No key dates on the radar yet. Add freeze windows, company summits, or critical deadlines.</span>' +
              '<button type="button" class="btn btn-teal js-open-add-event" style="padding:7px 14px;font-size:12px;">Add First Event</button>' +
            '</div>'
          );
        } else {
          radarItems.forEach(function (item) {
            var ev = item.ev;
            var meta = item.meta;
            var hasConflict = item.overlaps.length > 0;
            var tileCls = 'radar-tile' + (hasConflict ? ' is-conflict' : (meta.isActive ? ' is-today' : ''));
            var bottomLine = hasConflict
              ? '<span class="radar-tile-alert">' + item.overlaps.length + (item.overlaps.length === 1 ? ' leave overlap' : ' leave overlaps') + '</span>'
              : '<span class="radar-tile-timing">' + escapeHtml(meta.timingLabel) + ' · ' + meta.durationDays + 'd</span>';
            $radarGrid.append(
              '<button type="button" class="' + tileCls + ' js-radar-jump" data-event-id="' + escapeHtml(ev.id) + '">' +
                '<div class="radar-cal-badge">' +
                  '<span class="radar-cal-month">' + escapeHtml(meta.monthAbbr) + '</span>' +
                  '<span class="radar-cal-day">' + escapeHtml(meta.dayDisplay) + '</span>' +
                '</div>' +
                '<div class="radar-tile-body">' +
                  '<span class="radar-tile-title">' + escapeHtml(ev.title) + '</span>' +
                  '<span class="radar-tile-meta">' + escapeHtml(ev.department || 'All Departments') + '</span>' +
                  bottomLine +
                '</div>' +
              '</button>'
            );
          });
        }

        var filteredEvents = scopedEvents.filter(function (item) {
          if (eventFilter === 'upcoming') return !item.meta.isPast;
          if (eventFilter === 'conflicts') return item.overlaps.length > 0;
          if (eventFilter === 'past') return item.meta.isPast;
          return true;
        });

        var $evDeck = $('#mgr-special-events-deck').empty();
        if (!filteredEvents.length) {
          var evEmptyTitle = scopedEvents.length
            ? 'No special events match this filter.'
            : 'No special events scheduled yet.';
          var evEmptyDesc = scopedEvents.length
            ? 'Switch filter tabs above or add a new special event date.'
            : 'Add department freeze windows, product launches, or company-wide dates to flag overlapping leave automatically.';
          $evDeck.html(
            '<div class="card card-teal" style="grid-column:1/-1;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;">' +
              '<strong>' + escapeHtml(evEmptyTitle) + '</strong>' +
              '<p style="margin:0;font-size:13px;color:var(--on-surface-variant);max-width:520px;">' + escapeHtml(evEmptyDesc) + '</p>' +
              '<button type="button" class="btn btn-teal js-open-add-event" style="margin-top:4px;">Add Special Event</button>' +
            '</div>'
          );
        } else {
          filteredEvents.forEach(function (item) {
            var ev = item.ev;
            var meta = item.meta;
            var overlaps = item.overlaps;
            var hasConflict = overlaps.length > 0;
            var cardCls = 'event-card' + (hasConflict ? ' is-conflict' : '') + (meta.isPast ? ' is-past' : '');
            var conflictWatchHtml = hasConflict
              ? '<div class="event-conflict-strip">' +
                  '<strong>Leave Overlap Watch (' + overlaps.length + ')</strong>' +
                  '<span>' + overlaps.map(function (r) {
                    return escapeHtml(r.employeeName) + ' (' + escapeHtml(r.status) + ' · ' + escapeHtml(formatRange(r.startDate, r.endDate)) + ')';
                  }).join(' · ') + '</span>' +
                '</div>'
              : '';
            var reviewJumpHtml = item.pendingOverlaps.length
              ? '<a href="#pending-approvals" style="font-size:12px;font-weight:700;color:var(--on-warning-container);text-decoration:underline;text-underline-offset:3px;">Review Pending Leave</a>'
              : '<span class="font-mono tabular-nums" style="font-size:12px;color:var(--on-surface-variant);">' + escapeHtml(formatRange(ev.startDate, ev.endDate)) + '</span>';
            $evDeck.append(
              '<article id="event-card-' + escapeHtml(ev.id) + '" class="' + cardCls + '">' +
                '<div class="event-cal-leaf" aria-hidden="true">' +
                  '<div class="event-cal-leaf-top">' + escapeHtml(meta.monthAbbr) + '</div>' +
                  '<div class="event-cal-leaf-body">' +
                    '<span class="event-cal-leaf-days">' + escapeHtml(meta.dayDisplay) + '</span>' +
                    '<span class="event-cal-leaf-sub">' + escapeHtml(meta.yearLabel) + ' · ' + meta.durationDays + 'd</span>' +
                  '</div>' +
                '</div>' +
                '<div class="event-card-main">' +
                  '<div>' +
                    '<div class="event-card-kicker">' +
                      '<span class="event-card-scope">' + escapeHtml(ev.department || 'All Departments') + '</span>' +
                      '<span aria-hidden="true">·</span>' +
                      '<span class="font-mono">' + escapeHtml(ev.id) + '</span>' +
                      '<span aria-hidden="true">·</span>' +
                      '<span>' + escapeHtml(meta.timingLabel) + '</span>' +
                    '</div>' +
                    '<h3 class="event-card-title">' + escapeHtml(ev.title) + '</h3>' +
                    '<p class="event-card-notes">' + escapeHtml(ev.notes || 'Key operational date — review team coverage before approving leave.') + '</p>' +
                  '</div>' +
                  conflictWatchHtml +
                  '<div class="event-card-actions">' +
                    reviewJumpHtml +
                    '<div class="event-card-action-btns">' +
                      '<button type="button" class="btn btn-outline js-edit-event" data-event-id="' + escapeHtml(ev.id) + '">Edit</button>' +
                      '<button type="button" class="btn btn-danger js-del-event" data-event-id="' + escapeHtml(ev.id) + '">Delete</button>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          });
        }

        // Team Overview Table (scoped to Manager's Department)
        var q = dirSearch.toLowerCase();
        var members = deptEmployees.filter(function (e) {
          if (!q) return true;
          return e.name.toLowerCase().indexOf(q) >= 0 || e.roleTitle.toLowerCase().indexOf(q) >= 0 || e.department.toLowerCase().indexOf(q) >= 0;
        });
        var $tb = $('#mgr-team-tbody').empty();
        if (!members.length) {
          $tb.html('<tr><td colspan="6" style="text-align:center;color:var(--on-surface-variant);padding:24px;">No team members registered in ' + escapeHtml(mgrDept || 'this department') + ' yet. Add staff in HR Admin.</td></tr>');
        } else {
          members.forEach(function (m) {
            var opts = ['In Office', 'Remote', 'On Leave'].map(function (o) {
              return '<option value="' + o + '"' + (m.presence === o ? ' selected' : '') + '>' + o + '</option>';
            }).join('');
            var left = Math.round(Math.max(0, Number(m.annualTotal || 0) - Number(m.annualUsed || 0)) * 10) / 10;
            var halfTot = m.halfTotal != null ? Number(m.halfTotal) : getPolicyDays(st, 'half_day', 12);
            var halfLeft = Math.max(0, halfTot - Number(m.halfUsed || 0));
            var shortTot = m.shortTotal != null ? Number(m.shortTotal) : getPolicyDays(st, 'short', 24);
            var shortLeft = Math.max(0, shortTot - Number(m.shortUsed || 0));
            $tb.append(
              '<tr><td style="display:flex;align-items:center;gap:10px;">' + renderAvatarHtml(m.name, 32, getEmployeeAvatarUrl(st, m)) +
              '<div><button type="button" class="emp-summary-trigger js-emp-summary" data-emp-id="' + escapeHtml(m.id) + '" title="View employee summary"><span>' + escapeHtml(m.name) + '</span></button>' +
              '<br><span style="font-size:12px;color:var(--on-surface-variant);">' + escapeHtml(m.department) + '</span></div></td>' +
              '<td style="color:var(--on-surface-variant);">' + escapeHtml(m.roleTitle) + '</td>' +
              '<td><select class="select js-mgr-presence" data-emp-id="' + escapeHtml(m.id) + '" style="width:auto;padding:5px 10px;border-radius:9999px;font-size:12px;font-weight:600;">' + opts + '</select></td>' +
              '<td class="font-mono tabular-nums">' + formatDaysCount(left) + ' days</td>' +
              '<td class="font-mono tabular-nums" style="color:#38BDF8;font-weight:600;">' + halfLeft + ' / ' + halfTot + '</td>' +
              '<td class="font-mono tabular-nums" style="color:var(--amber-glow);font-weight:600;">' + shortLeft + ' / ' + shortTot + '</td></tr>'
            );
          });
        }

        renderManagerMyLeave(st, mgr);
        renderManagerComplaints(st, mgr);
        renderNotifications('manager');
      }

      function populateManagerComplaintTargetSelect(st, mgr) {
        var $sel = $('#mgr-complaint-target-id');
        if (!$sel.length || !mgr) return;
        var scope = String($('#mgr-complaint-scope').val() || 'dept');
        var mgrDept = getActiveManagerDept(st);
        var prevVal = String($sel.val() || '');
        var matches = (st.employees || []).filter(function (c) {
          if (!c || c.id === mgr.id || c.status === 'Inactive' || c.portalRole === 'manager') return false;
          if (scope === 'dept' && mgrDept) {
            return String(c.department || '').toLowerCase() === mgrDept.toLowerCase();
          }
          return true;
        });
        $sel.empty();
        if (!matches.length) {
          $sel.append('<option value="">No employees in this scope</option>');
        } else {
          matches.forEach(function (m) {
            $sel.append(
              '<option value="' + escapeHtml(m.id) + '">' +
              escapeHtml(m.name + ' · ' + m.department + ' (' + m.roleTitle + ')') +
              '</option>'
            );
          });
          if (prevVal && matches.some(function (m) { return m.id === prevVal; })) {
            $sel.val(prevVal);
          }
        }
      }

      function renderManagerComplaints(st, mgr) {
        if (!mgr) return;
        populateManagerComplaintTargetSelect(st, mgr);
        $('#mgr-complaint-ts-badge').text('Timestamp: ' + nowTimestampLabel());
        var myCmps = (st.complaints || []).filter(function (c) { return c.employeeId === mgr.id; });
        $('#mgr-complaints-count').text(myCmps.length);
        $('#nav-mgr-comp-count').text(myCmps.length);
        var $list = $('#mgr-complaints-list').empty();
        if (!myCmps.length) {
          $list.html('<p style="margin:6px 0;font-size:13px;color:var(--on-surface-variant);">No employee complaints submitted to HR yet.</p>');
          return;
        }
        myCmps.forEach(function (cmp) {
          var statusPill = cmp.status === 'Informed' ? 'pill-approved' : (cmp.status === 'Under Consideration' ? 'pill-purple' : 'pill-pending');
          var statusLabel = cmp.status === 'Under Consideration' ? 'We Consider That' : (cmp.status === 'Informed' ? 'HR Informed' : 'Pending HR Review');
          var hrBox = cmp.hrResponse
            ? '<div style="margin-top:4px;padding:8px 10px;border-radius:10px;background:var(--surface-card);border:1px solid var(--outline-variant);font-size:12px;">' +
              '<strong style="color:var(--secondary);">HR Update' + (cmp.updatedAt ? ' (' + escapeHtml(cmp.updatedAt) + ')' : '') + ':</strong> ' +
              '<span>' + escapeHtml(cmp.hrResponse) + '</span></div>'
            : '';
          $list.append(
            '<div style="padding:12px 14px;border-radius:14px;background:var(--surface-low);border:1px solid var(--outline-variant);display:flex;flex-direction:column;gap:6px;">' +
            '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
            renderAvatarHtml(cmp.targetEmployeeName, 26, getEmployeeAvatarUrl(st, cmp.targetEmployeeId)) +
            '      <span class="font-mono tabular-nums" style="font-size:12px;font-weight:700;color:var(--secondary);">' + escapeHtml(cmp.id) + '</span>' +
            '      <span class="pill pill-pending" style="font-size:10px;">Employee</span>' +
            '      <strong style="font-size:14px;">' + escapeHtml(cmp.targetEmployeeName) + '</strong>' +
            '      <span style="font-size:12px;color:var(--on-surface-variant);">· ' + escapeHtml(cmp.targetDepartment || '') + '</span>' +
            '    </div>' +
            '    <span class="pill ' + statusPill + '">' + escapeHtml(statusLabel) + '</span>' +
            '  </div>' +
            '  <div style="font-size:12px;color:var(--on-surface-variant);"><strong>Category:</strong> ' + escapeHtml(cmp.category) + ' · <span class="tabular-nums">' + escapeHtml(cmp.submittedTimestamp || cmp.submittedAt || '') + '</span></div>' +
            '  <p style="margin:2px 0 0;font-size:13px;line-height:1.45;">' + escapeHtml(cmp.details) + '</p>' +
            hrBox +
            '</div>'
          );
        });
      }

      function showManagerInlineError(msg) {
        var $err = $('#mgr-decision-error');
        if (!$err.length) {
          $err = $('<div id="mgr-decision-error" role="alert" class="flash-banner error" style="margin-bottom:14px;"></div>').insertBefore('#mgr-queue-grid');
        }
        $err.text(msg).prop('hidden', false);
      }

      function applyManagerDecision(reqId, decision, rejectionReason) {
        $('#mgr-decision-error').prop('hidden', true);
        var st = loadState();
        if (isOwnPinLocked(st)) {
          showManagerInlineError('Please unlock your department dashboard with your 5-digit numeric password first.');
          return;
        }
        var mgr = getActiveManager(st);
        var mgrDept = getActiveManagerDept(st);
        var target = st.requests.find(function (r) { return r.id === reqId; });
        if (!target || target.status !== 'Pending') return;

        if (isManagerEmployee(st, target.employeeId) || (mgr && target.employeeId === mgr.id)) {
          showManagerInlineError('Department Managers cannot approve or reject manager leave requests. Manager leaves require HR Admin approval.');
          return;
        }

        var reqDept = getEmployeeDepartment(st, target.employeeId);
        if (mgrDept && reqDept && reqDept.toLowerCase() !== mgrDept.toLowerCase()) {
          showManagerInlineError('Access denied: Only the ' + reqDept + ' Department Manager can approve or reject this request.');
          return;
        }

        if (decision === 'Approved' && target.kind === 'leave') {
          var emp = st.employees.find(function (e) { return e.id === target.employeeId; });
          if (!emp) return;
          if (target.startDate && target.endDate) {
            var overlap = findOverlappingLeave(st, target.employeeId, target.startDate, target.endDate, target.id, true, target.leaveStartTime, target.leaveEndTime);
            if (overlap) {
              showManagerInlineError('Cannot approve: overlapping dates with approved leave ' + overlap.id + ' (' + overlap.dateOrRef + ').');
              return;
            }
          }
          var catLow = String(target.category || '').toLowerCase();
          var isShortLeave = catLow.indexOf('short') >= 0;
          var isHalfDay = catLow.indexOf('half') >= 0;
          if (isShortLeave) {
            var empShortTotal = emp.shortTotal != null ? Number(emp.shortTotal) : getPolicyDays(st, 'short', 24);
            var empShortUsed = Number(emp.shortUsed || 0);
            if (empShortTotal - empShortUsed < 1) {
              showManagerInlineError('Cannot approve: employee has 0 Short Leaves remaining (' + empShortUsed + '/' + empShortTotal + ' used).');
              return;
            }
            emp.shortUsed = empShortUsed + 1;
          } else if (isHalfDay) {
            var empHalfTotal = emp.halfTotal != null ? Number(emp.halfTotal) : getPolicyDays(st, 'half_day', 12);
            var empHalfUsed = Number(emp.halfUsed || 0);
            if (empHalfTotal - empHalfUsed < 1) {
              showManagerInlineError('Cannot approve: employee has 0 Half-Day Leaves remaining (' + empHalfUsed + '/' + empHalfTotal + ' used).');
              return;
            }
            emp.halfUsed = empHalfUsed + 1;
          } else {
            var days = Number(target.daysCount || 0);
            var bucket = getLeaveBucket(target.category);
            var avail = bucket === 'sick'
              ? Math.max(0, Number(emp.sickTotal || 0) - Number(emp.sickUsed || 0))
              : bucket === 'wellness'
                ? Math.max(0, Number(emp.wellnessTotal || 0) - Number(emp.wellnessUsed || 0))
                : Math.max(0, Number(emp.annualTotal || 0) - Number(emp.annualUsed || 0));
            if (days <= 0 || days > avail) {
              showManagerInlineError('Cannot approve: requested ' + formatDaysCount(days) + ' days exceeds remaining balance (' + formatDaysCount(avail) + ' days available).');
              return;
            }
            if (bucket === 'sick') emp.sickUsed = Math.round((Number(emp.sickUsed || 0) + days) * 10) / 10;
            else if (bucket === 'wellness') emp.wellnessUsed = Math.round((Number(emp.wellnessUsed || 0) + days) * 10) / 10;
            else emp.annualUsed = Math.round((Number(emp.annualUsed || 0) + days) * 10) / 10;
          }
        }

        target.status = decision;
        target.justDecided = true;
        target.decisionAt = todayLabel();
        target.decisionIso = new Date().toISOString().slice(0, 10);
        target.decidedBy = (st.session && st.session.name) ? st.session.name : 'Department Manager';
        if (decision === 'Rejected' && rejectionReason) {
          target.rejectionReason = rejectionReason;
        }
        st.notifications.unshift({
          id: 'n-' + Date.now(),
          role: 'employee',
          title: target.id + ' ' + decision,
          desc: decision === 'Rejected' && rejectionReason
            ? target.category + ' rejected — Reason: ' + rejectionReason
            : target.category + ' marked as ' + decision + '.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        renderManager();

        var $flash = $('#mgr-decision-flash');
        if ($flash.length) {
          $flash
            .attr('class', 'flash-banner ' + (decision === 'Approved' ? 'success' : 'error'))
            .html(
              '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;width:100%;">' +
              '<span><strong>' + escapeHtml(target.id) + ' (' + escapeHtml(target.employeeName) + ')</strong> marked as <strong>' + escapeHtml(decision) + '</strong>.</span>' +
              '<button type="button" class="btn btn-outline js-mgr-download-slip" data-req-id="' + escapeHtml(target.id) + '" style="padding:6px 12px;font-size:12px;background:#FFFFFF;color:#0F172A;">Download Record Sheet</button>' +
              '</div>'
            )
            .prop('hidden', false);
        }
      }

      $(document).on('click', '.js-mgr-decide', function () {
        applyManagerDecision($(this).data('req-id'), $(this).data('decision'), '');
      });

      $(document).on('click', '.js-mgr-open-reject', function () {
        var $btn = $(this);
        var conflictSummary = String($btn.attr('data-event-conflict') || '').trim();
        var conflictReason = String($btn.attr('data-event-reason') || '').trim();
        $('#reject-req-id').val($btn.data('req-id'));
        $('#reject-modal-summary').text($btn.data('summary') || '');
        if (conflictSummary) {
          $('#reject-event-conflict-text').text(conflictSummary);
          $('#reject-use-event-reason-btn').data('reason', conflictReason);
          $('#reject-event-conflict-box').prop('hidden', false);
          $('#reject-reason-input').val(conflictReason);
        } else {
          $('#reject-event-conflict-box').prop('hidden', true);
          $('#reject-reason-input').val('');
        }
        $('#reject-reason-modal').prop('hidden', false);
        $('#reject-reason-input').trigger('focus');
      });

      $('#reject-use-event-reason-btn').on('click', function () {
        var r = String($(this).data('reason') || '').trim();
        if (r) $('#reject-reason-input').val(r).trigger('focus');
      });

      $(document).on('click', '.js-quick-reason', function () {
        $('#reject-reason-input').val($(this).data('reason')).trigger('focus');
      });

      $('#mgr-reject-form').on('submit', function (e) {
        e.preventDefault();
        var reasonEl = $('#reject-reason-input').get(0);
        var reason = String($('#reject-reason-input').val() || '').trim();
        reasonEl.setCustomValidity('');
        if (reason.length < 5) {
          reasonEl.setCustomValidity('Please enter a rejection reason (at least 5 characters).');
          reasonEl.reportValidity();
          return;
        }
        applyManagerDecision($('#reject-req-id').val(), 'Rejected', reason);
        $('#reject-reason-modal').prop('hidden', true);
      });

      $(document).on('change', '.js-mgr-presence', function () {
        var empId = $(this).data('emp-id');
        var val = $(this).val();
        var st = loadState();
        st.employees.forEach(function (e) {
          if (e.id === empId) {
            e.presence = val;
            e.status = val === 'On Leave' ? 'On Leave' : 'Active';
          }
        });
        saveState(st);
        renderManager();
      });

      $(document).on('click', '.js-mgr-download-slip', function () {
        var reqId = $(this).data('req-id');
        var st = loadState();
        var mgr = getActiveManager(st);
        var mgrDept = getActiveManagerDept(st);
        var r = st.requests.find(function (item) { return item.id === reqId; });
        if (!r || (r.status !== 'Approved' && r.status !== 'Rejected')) return;
        if (isManagerEmployee(st, r.employeeId)) return;
        var reqDept = getEmployeeDepartment(st, r.employeeId);
        if (mgrDept && reqDept && reqDept.toLowerCase() !== mgrDept.toLowerCase()) return;
        var emp = st.employees.find(function (e) { return e.id === r.employeeId; }) || null;
        var mgrName = mgr && mgr.name ? mgr.name : 'Department Manager';
        downloadDecisionSlip(r, emp, mgrName);
      });

      $(document).on('click', '.js-mgr-leave-mode-btn', function () {
        setMgrLeaveMode(String($(this).data('leave-mode') || 'annual'));
      });

      $('#mgr-leave-type, #mgr-leave-start, #mgr-leave-end').on('change', updateMgrLeaveCalc);

      $('#mgr-leave-doc-file').on('change', function () {
        readReceiptFile(this, function (att) {
          mgrLeaveDocDraft = att;
          $('#mgr-leave-doc-name').text('Attached: ' + att.name).prop('hidden', false);
        }, function () {
          mgrLeaveDocDraft = null;
          $('#mgr-leave-doc-name').prop('hidden', true).text('');
        });
      });

      $('#mgr-leave-form').on('submit', function (e) {
        e.preventDefault();
        var st = loadState();
        var mgr = getActiveManager(st);
        if (!mgr || isOwnPinLocked(st)) return;
        var days = updateMgrLeaveCalc();
        var startEl = $('#mgr-leave-start').get(0);
        var endEl = $('#mgr-leave-end').get(0);
        var noteEl = $('#mgr-leave-note').get(0);
        if (startEl && !startEl.checkValidity()) { startEl.reportValidity(); return; }
        if (endEl && !endEl.checkValidity()) { endEl.reportValidity(); return; }
        if (noteEl) {
          noteEl.setCustomValidity('');
          if ($('#mgr-leave-note').val().trim().length < 8) {
            noteEl.setCustomValidity('Please enter at least 8 characters for coverage / handoff note.');
          }
          if (!noteEl.checkValidity()) { noteEl.reportValidity(); return; }
        }
        var id = 'MGRL-' + Math.floor(100 + Math.random() * 899);
        var startVal = String($('#mgr-leave-start').val() || '');
        var endVal = String($('#mgr-leave-end').val() || '');
        var range = formatRange(startVal, endVal);
        var type = String($('#mgr-leave-type').val() || 'Annual Leave');
        var tsLabel = nowTimestampLabel();
        st.requests.unshift({
          id: id,
          kind: 'leave',
          employeeId: mgr.id,
          employeeName: mgr.name,
          category: type,
          summaryLine: type + ' · ' + days + ' days',
          startDate: startVal,
          endDate: endVal,
          dateOrRef: range,
          details: range + ' (' + days + ' days)',
          note: $('#mgr-leave-note').val().trim(),
          submittedAt: todayLabel(),
          submittedTimestamp: tsLabel,
          submittedIso: new Date().toISOString().slice(0, 10),
          status: 'Pending',
          daysCount: days,
          receipt: mgrLeaveDocDraft || undefined
        });
        st.notifications.unshift({
          id: 'n-' + Date.now(),
          role: 'admin',
          title: 'Manager Leave ' + id + ' from ' + mgr.name,
          desc: type + ' (' + range + ' · ' + mgr.department + ') awaiting HR Admin approval.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        $('#mgr-leave-feedback').text('Leave request ' + id + ' submitted to HR Admin for review!').prop('hidden', false);
        $('#mgr-leave-note').val('');
        $('#mgr-leave-doc-file').val('');
        $('#mgr-leave-doc-name').prop('hidden', true).text('');
        mgrLeaveDocDraft = null;
        renderManager();
      });

      $('#mgr-short-leave-start').on('change input', function () {
        var sMin = parseTimeToMinutes(String($(this).val() || ''));
        if (sMin !== null && sMin + 90 <= 1439) {
          var endTotal = sMin + 90;
          var hh = String(Math.floor(endTotal / 60)).padStart(2, '0');
          var mm = String(endTotal % 60).padStart(2, '0');
          $('#mgr-short-leave-end').val(hh + ':' + mm);
        }
      });

      $('#mgr-short-leave-date, #mgr-short-leave-start, #mgr-short-leave-end').on('change input', function () {
        refreshMgrQuickLeaveTimestamps();
        updateMgrShortLeaveCalc();
      });

      $('#mgr-short-leave-form').on('submit', function (e) {
        e.preventDefault();
        updateMgrShortLeaveCalc();
        var dateEl = $('#mgr-short-leave-date').get(0);
        var endEl = $('#mgr-short-leave-end').get(0);
        var noteEl = $('#mgr-short-leave-note').get(0);
        if (dateEl && !dateEl.checkValidity()) { dateEl.reportValidity(); return; }
        if (endEl && !endEl.checkValidity()) { endEl.reportValidity(); return; }
        if (noteEl) {
          noteEl.setCustomValidity('');
          if ($('#mgr-short-leave-note').val().trim().length < 5) {
            noteEl.setCustomValidity('Please enter a reason or coverage note (at least 5 characters).');
          }
          if (!noteEl.checkValidity()) { noteEl.reportValidity(); return; }
        }
        var st = loadState();
        var mgr = getActiveManager(st);
        if (!mgr || isOwnPinLocked(st)) return;
        var dateVal = String($('#mgr-short-leave-date').val() || '');
        var startT = String($('#mgr-short-leave-start').val() || '');
        var endT = String($('#mgr-short-leave-end').val() || '');
        var durMin = parseTimeToMinutes(endT) - parseTimeToMinutes(startT);
        var durLabel = formatDurationMinutes(durMin);
        var timeWin = formatTime12(startT) + ' – ' + formatTime12(endT);
        var datePretty = formatRange(dateVal, dateVal);
        var id = 'MSHT-' + Math.floor(100 + Math.random() * 899);
        var tsLabel = nowTimestampLabel();
        var refLabel = datePretty + ' · ' + timeWin;

        st.requests.unshift({
          id: id,
          kind: 'leave',
          employeeId: mgr.id,
          employeeName: mgr.name,
          category: 'Short Leave',
          summaryLine: 'Short Leave · ' + durLabel,
          startDate: dateVal,
          endDate: dateVal,
          leaveStartTime: startT,
          leaveEndTime: endT,
          dateOrRef: refLabel,
          details: refLabel + ' (' + durLabel + ')',
          note: $('#mgr-short-leave-note').val().trim(),
          submittedAt: todayLabel(),
          submittedTimestamp: tsLabel,
          submittedIso: new Date().toISOString().slice(0, 10),
          status: 'Pending',
          daysCount: 0
        });
        st.notifications.unshift({
          id: 'n-' + Date.now(),
          role: 'admin',
          title: 'Manager Short Leave ' + id + ' from ' + mgr.name,
          desc: refLabel + ' (' + durLabel + ' · ' + mgr.department + ') awaiting HR Admin approval.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        $('#mgr-short-leave-feedback').text('Short leave ' + id + ' submitted to HR Admin at ' + tsLabel + '!').prop('hidden', false);
        $('#mgr-short-leave-note').val('');
        refreshMgrQuickLeaveTimestamps();
        renderManager();
      });

      $('#mgr-half-leave-session').on('change', function () {
        if ($(this).val() === 'Second Half (Afternoon)') {
          $('#mgr-half-leave-start').val('13:00');
          $('#mgr-half-leave-end').val('17:00');
        } else {
          $('#mgr-half-leave-start').val('08:30');
          $('#mgr-half-leave-end').val('12:30');
        }
        refreshMgrQuickLeaveTimestamps();
        updateMgrHalfLeaveCalc();
      });

      $('#mgr-half-leave-date, #mgr-half-leave-start, #mgr-half-leave-end').on('change', function () {
        refreshMgrQuickLeaveTimestamps();
        updateMgrHalfLeaveCalc();
      });

      $('#mgr-half-leave-form').on('submit', function (e) {
        e.preventDefault();
        updateMgrHalfLeaveCalc();
        var dateEl = $('#mgr-half-leave-date').get(0);
        var endEl = $('#mgr-half-leave-end').get(0);
        var noteEl = $('#mgr-half-leave-note').get(0);
        if (dateEl && !dateEl.checkValidity()) { dateEl.reportValidity(); return; }
        if (endEl && !endEl.checkValidity()) { endEl.reportValidity(); return; }
        if (noteEl) {
          noteEl.setCustomValidity('');
          if ($('#mgr-half-leave-note').val().trim().length < 5) {
            noteEl.setCustomValidity('Please enter a reason or coverage note (at least 5 characters).');
          }
          if (!noteEl.checkValidity()) { noteEl.reportValidity(); return; }
        }
        var st = loadState();
        var mgr = getActiveManager(st);
        if (!mgr || isOwnPinLocked(st)) return;
        var dateVal = String($('#mgr-half-leave-date').val() || '');
        var session = String($('#mgr-half-leave-session').val() || 'First Half (Morning)');
        var startT = String($('#mgr-half-leave-start').val() || '');
        var endT = String($('#mgr-half-leave-end').val() || '');
        var timeWin = formatTime12(startT) + ' – ' + formatTime12(endT);
        var datePretty = formatRange(dateVal, dateVal);
        var id = 'MHLF-' + Math.floor(100 + Math.random() * 899);
        var tsLabel = nowTimestampLabel();

        st.requests.unshift({
          id: id,
          kind: 'leave',
          employeeId: mgr.id,
          employeeName: mgr.name,
          category: 'Half-Day Leave',
          leaveSession: session,
          summaryLine: 'Half-Day Leave · 1 half-day (0.5d)',
          startDate: dateVal,
          endDate: dateVal,
          leaveStartTime: startT,
          leaveEndTime: endT,
          dateOrRef: datePretty + ' · ' + session,
          details: datePretty + ' · ' + session + ' (' + timeWin + ', 1 half-day · 0.5d)',
          note: $('#mgr-half-leave-note').val().trim(),
          submittedAt: todayLabel(),
          submittedTimestamp: tsLabel,
          submittedIso: new Date().toISOString().slice(0, 10),
          status: 'Pending',
          daysCount: 0.5
        });
        st.notifications.unshift({
          id: 'n-' + Date.now(),
          role: 'admin',
          title: 'Manager Half-Day ' + id + ' from ' + mgr.name,
          desc: datePretty + ' · ' + session + ' (' + timeWin + ' · ' + mgr.department + ') awaiting HR Admin approval.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        $('#mgr-half-leave-feedback').text('Half-day leave ' + id + ' submitted to HR Admin at ' + tsLabel + '!').prop('hidden', false);
        $('#mgr-half-leave-note').val('');
        refreshMgrQuickLeaveTimestamps();
        renderManager();
      });

      $(document).on('click', '.js-mgr-withdraw-my-req', function () {
        var reqId = String($(this).data('req-id') || '');
        var st = loadState();
        var mgr = getActiveManager(st);
        if (!mgr) return;
        st.requests = (st.requests || []).filter(function (r) {
          return !(r.id === reqId && r.employeeId === mgr.id && r.status === 'Pending');
        });
        saveState(st);
        renderManager();
      });

      $(document).on('click', '.js-mgr-download-my-slip', function () {
        var reqId = String($(this).data('req-id') || '');
        var st = loadState();
        var mgr = getActiveManager(st);
        if (!mgr) return;
        var r = (st.requests || []).find(function (item) {
          return item.id === reqId && item.employeeId === mgr.id && (item.status === 'Approved' || item.status === 'Rejected');
        });
        if (!r) return;
        downloadDecisionSlip(r, mgr, r.decidedBy || 'HR Admin');
      });

      $('#mgr-download-decisions-csv').on('click', function () {
        var st = loadState();
        var mgr = getActiveManager(st);
        var mgrDept = getActiveManagerDept(st);
        var mgrName = mgr && mgr.name ? mgr.name : 'Department Manager';
        var list = st.requests.filter(function (r) {
          if (isManagerEmployee(st, r.employeeId)) return false;
          if (mgr && r.employeeId === mgr.id) return false;
          if (mgrDept && getEmployeeDepartment(st, r.employeeId).toLowerCase() !== mgrDept.toLowerCase()) return false;
          if (queueMode === 'approved') return r.status === 'Approved';
          if (queueMode === 'rejected') return r.status === 'Rejected';
          if (queueMode === 'pending') return r.status === 'Pending';
          return r.status === 'Approved' || r.status === 'Rejected';
        });
        var rows = [['Request ID', 'Employee ID', 'Employee Name', 'Department', 'Type', 'Category', 'Details', 'Submitted Date', 'Status', 'Decision Date', 'Reviewed By', 'Rejection Reason']];
        list.forEach(function (r) {
          var emp = st.employees.find(function (e) { return e.id === r.employeeId; });
          var isDecided = r.status === 'Approved' || r.status === 'Rejected';
          var decDate = isDecided ? (r.decisionIso || r.decisionAt || r.submittedAt) : 'Pending Review';
          rows.push([
            r.id,
            r.employeeId,
            r.employeeName || (emp && emp.name) || '',
            (emp && emp.department) || '',
            r.kind === 'expense' ? 'Expense' : 'Leave',
            r.category,
            r.details,
            r.submittedIso || r.submittedAt,
            r.status,
            decDate,
            isDecided ? (r.decidedBy || mgrName) : '',
            r.rejectionReason || ''
          ]);
        });
        var csv = rows.map(function (row) {
          return row.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
        }).join('\n');
        var suffix = queueMode === 'approved' ? 'approved-' : queueMode === 'rejected' ? 'rejected-' : '';
        triggerBlobDownload('workmate-manager-' + suffix + 'decisions-' + new Date().toISOString().slice(0, 7) + '.csv', csv, 'text/csv;charset=utf-8;');
      });

      var pendingSwitchDept = '';

      function selectGateDepartment(deptName) {
        var dept = String(deptName || '').trim();
        if (!dept) return;
        selectedGateDept = dept;
        $('.js-mgr-gate-dept-card').each(function () {
          var isMatch = String($(this).attr('data-dept') || '').toLowerCase() === dept.toLowerCase();
          $(this).attr('aria-checked', isMatch ? 'true' : 'false');
        });
        $('#mgr-gate-selected-dept').val(dept);
        $('#mgr-gate-selected-label').text(dept);
        $('#mgr-own-gate-submit').text('Open ' + dept + ' Dashboard');
        $('#mgr-own-gate-error').prop('hidden', true).text('');
        $('#mgr-own-gate-input').trigger('focus');
      }

      $(document).on('click', '.js-mgr-gate-dept-card', function () {
        selectGateDepartment($(this).attr('data-dept'));
      });

      $(document).on('keydown', '.js-mgr-gate-dept-card', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectGateDepartment($(this).attr('data-dept'));
        }
      });

      $('#mgr-own-dept-gate-form').on('submit', function (e) {
        e.preventDefault();
        var entered = String($('#mgr-own-gate-input').val() || '').trim();
        var $err = $('#mgr-own-gate-error');
        $err.prop('hidden', true).text('');
        var st = loadState();
        var mgr = getActiveManager(st);
        var ownDept = mgr && mgr.department ? String(mgr.department).trim() : '';
        var targetDept = String($('#mgr-gate-selected-dept').val() || selectedGateDept || ownDept || '').trim();
        if (!targetDept) {
          $err.text('Please click a department card above first.').prop('hidden', false);
          return;
        }
        if (!/^\d{5}$/.test(entered)) {
          $err.text('Please enter an exact 5-digit numeric password (numbers 0–9 only).').prop('hidden', false);
          return;
        }
        var isOwnDept = Boolean(ownDept && targetDept.toLowerCase() === ownDept.toLowerCase());
        var expected = isOwnDept
          ? ((mgr && mgr.managerPin) ? String(mgr.managerPin) : ((st.deptPasscodes && st.deptPasscodes[targetDept]) ? String(st.deptPasscodes[targetDept]) : ''))
          : ((st.deptPasscodes && st.deptPasscodes[targetDept]) ? String(st.deptPasscodes[targetDept]) : '');
        if (!expected) {
          $err.text('No 5-digit password has been set by HR Admin for ' + targetDept + ' yet. Ask HR Admin to set it.').prop('hidden', false);
          return;
        }
        if (entered !== expected) {
          $err.text('Incorrect 5-digit password for ' + targetDept + '.').prop('hidden', false);
          return;
        }
        if (st.session) {
          st.session.requiresOwnPin = false;
          st.session.unlockedDepts = [targetDept];
          st.session.activeDepartment = targetDept;
          saveState(st);
        }
        $('#mgr-own-gate-input').val('');
        $('#mgr-decision-flash')
          .attr('class', 'flash-banner success')
          .text('Welcome! Unlocked ' + targetDept + ' Department Dashboard.')
          .prop('hidden', false);
        renderManager();
      });

      $('#mgr-dept-select').on('change', function () {
        var chosen = String($(this).val() || '').trim();
        var st = loadState();
        var currentDept = getActiveManagerDept(st);
        if (!chosen) return;
        if (isDeptUnlocked(st, chosen)) {
          if (st.session) {
            st.session.activeDepartment = chosen;
            saveState(st);
          }
          $('#mgr-decision-flash').prop('hidden', true).empty();
          $('#mgr-decision-error').prop('hidden', true).empty();
          renderManager();
          return;
        }
        pendingSwitchDept = chosen;
        $(this).val(currentDept);
        $('#mgr-passcode-target-dept').text(chosen);
        $('#mgr-dept-passcode-input').val('');
        $('#mgr-dept-passcode-error').prop('hidden', true).text('');
        $('#mgr-dept-passcode-modal').prop('hidden', false);
        $('#mgr-dept-passcode-input').trigger('focus');
      });

      $('#mgr-dept-passcode-form').on('submit', function (e) {
        e.preventDefault();
        var entered = String($('#mgr-dept-passcode-input').val() || '').trim();
        var $err = $('#mgr-dept-passcode-error');
        $err.prop('hidden', true).text('');
        if (!/^\d{5}$/.test(entered)) {
          $err.text('Please enter an exact 5-digit numeric password (numbers 0–9 only).').prop('hidden', false);
          return;
        }
        if (!pendingSwitchDept) return;
        var st = loadState();
        var expected = (st.deptPasscodes && st.deptPasscodes[pendingSwitchDept]) ? String(st.deptPasscodes[pendingSwitchDept]) : '';
        if (!expected) {
          $err.text('No 5-digit manager password has been set by HR Admin for ' + pendingSwitchDept + ' yet.').prop('hidden', false);
          return;
        }
        if (entered !== expected) {
          $err.text('Incorrect 5-digit password for ' + pendingSwitchDept + '.').prop('hidden', false);
          return;
        }
        if (st.session) {
          var unlocked = getUnlockedDepts(st);
          unlocked.push(pendingSwitchDept);
          st.session.unlockedDepts = unlocked;
          st.session.activeDepartment = pendingSwitchDept;
          saveState(st);
        }
        $('#mgr-dept-passcode-modal').prop('hidden', true);
        $('#mgr-decision-flash')
          .attr('class', 'flash-banner success')
          .text('Unlocked ' + pendingSwitchDept + ' department approvals.')
          .prop('hidden', false);
        $('#mgr-decision-error').prop('hidden', true).empty();
        renderManager();
      });

      $('.js-queue-filter').on('click', function () {
        queueMode = $(this).data('mode');
        $('.js-queue-filter').attr('aria-selected', 'false');
        $(this).attr('aria-selected', 'true');
        renderManager();
      });

      $('#mgr-dir-search').on('input', function () {
        dirSearch = String($(this).val() || '');
        renderManager();
      });

      // Special Events CRUD (Add, Edit/Update, Delete)
      function syncSpecialEventDeptOptions(selectedVal) {
        var st = loadState();
        var mgrDept = getActiveManagerDept(st);
        var depts = ['All Departments', 'Engineering', 'Product Design', 'Growth & Sales', 'People & Ops'];
        st.employees.forEach(function (e) {
          var d = String(e.department || '').trim();
          if (d && depts.indexOf(d) === -1) depts.push(d);
        });
        if (mgrDept && depts.indexOf(mgrDept) === -1) depts.push(mgrDept);
        var $sel = $('#special-event-dept').empty();
        depts.forEach(function (d) {
          $sel.append($('<option>', {
            value: d,
            text: d === 'All Departments' ? 'All Departments (Company-wide)' : d
          }));
        });
        $sel.val(selectedVal || mgrDept || 'All Departments');
      }

      function showManagerEventFlash(msg, type) {
        var $f = $('#mgr-event-flash');
        if ($f.length) {
          $f.attr('class', 'flash-banner ' + (type === 'error' ? 'error' : 'success')).text(msg).prop('hidden', false);
        }
      }

      $(document).on('click', '.js-event-filter', function () {
        eventFilter = String($(this).data('filter') || 'all');
        $('.js-event-filter').attr('aria-selected', 'false');
        $(this).attr('aria-selected', 'true');
        renderManager();
      });

      $(document).on('click', '.js-radar-jump', function () {
        var evId = String($(this).data('event-id') || '').trim();
        if (eventFilter !== 'all') {
          eventFilter = 'all';
          $('.js-event-filter').attr('aria-selected', 'false').filter('[data-filter="all"]').attr('aria-selected', 'true');
          renderManager();
        }
        var target = document.getElementById('event-card-' + evId) || document.getElementById('special-events');
        if (target && target.scrollIntoView) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });

      $(document).on('click', '.js-open-add-event', function () {
        var st = loadState();
        var mgrDept = getActiveManagerDept(st);
        var todayIso = new Date().toISOString().slice(0, 10);
        $('#special-event-modal-title').text('Add Special Event');
        $('#special-event-submit-btn').text('Add Special Event');
        $('#special-event-id').val('');
        $('#special-event-title').val('');
        syncSpecialEventDeptOptions(mgrDept || 'All Departments');
        $('#special-event-start').val(todayIso);
        $('#special-event-end').val(todayIso);
        $('#special-event-notes').val('');
        $('#special-event-error').prop('hidden', true).text('');
        $('#special-event-modal').prop('hidden', false);
        $('#special-event-title').trigger('focus');
      });

      $(document).on('click', '.js-edit-event', function () {
        var evId = String($(this).data('event-id') || '').trim();
        var st = loadState();
        var ev = (st.specialEvents || []).find(function (item) { return item.id === evId; });
        if (!ev) return;
        $('#special-event-modal-title').text('Update Special Event');
        $('#special-event-submit-btn').text('Update Special Event');
        $('#special-event-id').val(ev.id);
        $('#special-event-title').val(ev.title);
        syncSpecialEventDeptOptions(ev.department || 'All Departments');
        $('#special-event-start').val(ev.startDate);
        $('#special-event-end').val(ev.endDate);
        $('#special-event-notes').val(ev.notes || '');
        $('#special-event-error').prop('hidden', true).text('');
        $('#special-event-modal').prop('hidden', false);
        $('#special-event-title').trigger('focus');
      });

      $(document).on('click', '.js-del-event', function () {
        var evId = String($(this).data('event-id') || '').trim();
        var st = loadState();
        if (isOwnPinLocked(st)) return;
        var existing = (st.specialEvents || []).find(function (item) { return item.id === evId; });
        if (!existing) return;
        st.specialEvents = (st.specialEvents || []).filter(function (item) { return item.id !== evId; });
        saveState(st);
        renderManager();
        showManagerEventFlash('Deleted special event "' + existing.title + '".');
      });

      $('#special-event-form').on('submit', function (e) {
        e.preventDefault();
        var $err = $('#special-event-error').prop('hidden', true).text('');
        var st = loadState();
        if (isOwnPinLocked(st)) {
          $err.text('Please unlock your department dashboard first.').prop('hidden', false);
          return;
        }
        var evId = String($('#special-event-id').val() || '').trim();
        var title = String($('#special-event-title').val() || '').trim();
        var department = String($('#special-event-dept').val() || 'All Departments').trim();
        var startDate = String($('#special-event-start').val() || '').trim();
        var endDate = String($('#special-event-end').val() || '').trim();
        var notes = String($('#special-event-notes').val() || '').trim();

        if (title.length < 3) {
          $err.text('Please enter an event name (at least 3 characters).').prop('hidden', false);
          return;
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
          $err.text('Please select valid start and end dates.').prop('hidden', false);
          return;
        }
        if (endDate < startDate) {
          $err.text('End date must be on or after the start date.').prop('hidden', false);
          return;
        }

        var mgr = getActiveManager(st);
        var mgrName = mgr && mgr.name ? mgr.name : 'Department Manager';

        if (!Array.isArray(st.specialEvents)) st.specialEvents = [];
        if (evId) {
          var target = st.specialEvents.find(function (item) { return item.id === evId; });
          if (!target) {
            $err.text('Special event not found.').prop('hidden', false);
            return;
          }
          target.title = title;
          target.department = department;
          target.startDate = startDate;
          target.endDate = endDate;
          target.notes = notes;
          saveState(st);
          $('#special-event-modal').prop('hidden', true);
          renderManager();
          showManagerEventFlash('Updated special event "' + title + '" (' + formatRange(startDate, endDate) + ').');
        } else {
          var newId = 'EVT-' + String(Math.floor(100 + Math.random() * 900)) + String(Date.now()).slice(-2);
          st.specialEvents.push({
            id: newId,
            title: title,
            department: department,
            startDate: startDate,
            endDate: endDate,
            notes: notes,
            createdBy: mgrName
          });
          saveState(st);
          $('#special-event-modal').prop('hidden', true);
          renderManager();
          showManagerEventFlash('Added special event "' + title + '" (' + formatRange(startDate, endDate) + ').');
        }
      });

      $('#mgr-complaint-scope').on('change', function () {
        var st = loadState();
        var mgr = getActiveManager(st);
        if (mgr) {
          populateManagerComplaintTargetSelect(st, mgr);
        }
        $('#mgr-complaint-ts-badge').text('Timestamp: ' + nowTimestampLabel());
      });

      $('#mgr-hr-complaint-form').on('submit', function (e) {
        e.preventDefault();
        var st = loadState();
        if (isOwnPinLocked(st)) {
          $('#mgr-complaint-feedback').text('Please unlock your department dashboard first.').prop('hidden', false);
          return;
        }
        var mgr = getActiveManager(st);
        if (!mgr) return;
        var targetId = String($('#mgr-complaint-target-id').val() || '');
        var targetEmp = (st.employees || []).find(function (c) {
          return c.id === targetId && c.id !== mgr.id && c.portalRole !== 'manager';
        });
        var targetEl = $('#mgr-complaint-target-id').get(0);
        if (targetEl) {
          targetEl.setCustomValidity('');
          if (!targetEmp) {
            targetEl.setCustomValidity('Please select an active employee.');
            targetEl.reportValidity();
            return;
          }
        }
        var details = String($('#mgr-complaint-details').val() || '').trim();
        var detailsEl = $('#mgr-complaint-details').get(0);
        if (detailsEl) {
          detailsEl.setCustomValidity('');
          if (details.length < 10) {
            detailsEl.setCustomValidity('Please describe the complaint in at least 10 characters.');
            detailsEl.reportValidity();
            return;
          }
        }
        var category = String($('#mgr-complaint-category').val() || 'Workplace Conduct');
        var cmpId = 'CMP-' + Math.floor(100 + Math.random() * 899);
        var tsLabel = nowTimestampLabel();
        st.complaints.unshift({
          id: cmpId,
          employeeId: mgr.id,
          employeeName: mgr.name,
          employeeDepartment: mgr.department,
          complainantRole: 'manager',
          targetType: 'employee',
          targetEmployeeId: targetEmp.id,
          targetEmployeeName: targetEmp.name,
          targetDepartment: targetEmp.department,
          targetRoleTitle: targetEmp.roleTitle,
          category: category,
          details: details,
          status: 'Pending',
          hrResponse: '',
          submittedAt: todayLabel(),
          submittedTimestamp: tsLabel,
          updatedAt: ''
        });
        st.notifications.unshift({
          id: 'n-' + Date.now(),
          role: 'admin',
          title: 'New Manager HR Complaint ' + cmpId,
          desc: mgr.name + ' (Manager) reported a ' + category + ' concern regarding ' + targetEmp.name + '.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        $('#mgr-complaint-details').val('');
        $('#mgr-complaint-feedback').text('Confidential complaint ' + cmpId + ' about ' + targetEmp.name + ' sent to HR Admin at ' + tsLabel + '.').prop('hidden', false);
        renderManager();
      });

      refreshActivePortalRender = renderManager;
      renderManager();
    }

