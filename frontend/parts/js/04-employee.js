      function getActiveEmployee(st) {
        if (!st.session) return null;
        var match = st.employees.find(function (e) { return e.id === st.session.id; });
        if (!match) {
          match = $.extend(true, {}, BACKEND_ACCOUNTS[0], st.session, {
            annualUsed: 0,
            annualTotal: getPolicyDays(st, 'annual', 20),
            sickUsed: 0,
            sickTotal: getPolicyDays(st, 'sick', 10),
            wellnessUsed: 0,
            wellnessTotal: getPolicyDays(st, 'wellness', 5),
            shortUsed: 0,
            shortTotal: getPolicyDays(st, 'short', 24),
            halfUsed: 0,
            halfTotal: getPolicyDays(st, 'half_day', 12),
            presence: 'In Office',
            status: 'Active'
          });
          st.employees.push(match);
          saveState(st);
        }
        return match;
      }

      function renderBirthdaysCard(st) {
        var $todayList = $('#emp-bday-today-list');
        var $upcomingList = $('#emp-bday-upcoming-list');
        if (!$todayList.length || !$upcomingList.length) return;

        var today = new Date();
        today.setHours(0, 0, 0, 0);
        var todayYear = today.getFullYear();
        var todayMonth = today.getMonth() + 1;
        var todayDay = today.getDate();
        var todayShort = today.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        $('#emp-bday-today-date').text(todayShort);

        var todayMatches = [];
        var upcomingMatches = [];

        (st.employees || []).forEach(function (item) {
          var raw = String(item.birthDate || '').trim();
          var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
          if (!m) return;
          var bMonth = parseInt(m[2], 10);
          var bDay = parseInt(m[3], 10);
          if (!bMonth || !bDay || bMonth < 1 || bMonth > 12 || bDay < 1 || bDay > 31) return;

          if (bMonth === todayMonth && bDay === todayDay) {
            todayMatches.push({
              name: item.name,
              department: item.department,
              avatarUrl: getEmployeeAvatarUrl(st, item),
              dateLabel: 'Today · ' + todayShort
            });
            return;
          }

          function safeBirthdayDate(yr, mo, dy) {
            var dt = new Date(yr, mo - 1, dy);
            if (dt.getMonth() !== mo - 1 || dt.getDate() !== dy) {
              // Leap day fallback on non-leap years -> Mar 1
              dt = new Date(yr, 2, 1);
            }
            dt.setHours(0, 0, 0, 0);
            return dt;
          }

          var nextDt = safeBirthdayDate(todayYear, bMonth, bDay);
          if (nextDt < today) {
            nextDt = safeBirthdayDate(todayYear + 1, bMonth, bDay);
          }
          var diffDays = Math.round((nextDt.getTime() - today.getTime()) / 86400000);
          if (diffDays >= 1 && diffDays <= 30) {
            upcomingMatches.push({
              name: item.name,
              department: item.department,
              avatarUrl: getEmployeeAvatarUrl(st, item),
              dateLabel: nextDt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
              diffDays: diffDays
            });
          }
        });

        upcomingMatches.sort(function (a, b) { return a.diffDays - b.diffDays; });

        $todayList.empty();
        if (!todayMatches.length) {
          $todayList.html('<p class="birthday-empty">No employee birthdays today.</p>');
        } else {
          todayMatches.forEach(function (b) {
            $todayList.append(
              '<div class="birthday-row is-today">' +
              '  <div style="display:flex;align-items:center;gap:10px;min-width:0;">' + renderAvatarHtml(b.name, 32, b.avatarUrl) +
              '    <div class="birthday-person">' +
              '      <span class="birthday-name">' + escapeHtml(b.name) + '</span>' +
              '      <span class="birthday-dept">' + escapeHtml(b.department) + '</span>' +
              '    </div>' +
              '  </div>' +
              '  <span class="birthday-date-pill tabular-nums">' + escapeHtml(b.dateLabel) + '</span>' +
              '</div>'
            );
          });
        }

        $upcomingList.empty();
        if (!upcomingMatches.length) {
          $upcomingList.html('<p class="birthday-empty">No upcoming birthdays in the next 30 days.</p>');
        } else {
          upcomingMatches.forEach(function (b) {
            $upcomingList.append(
              '<div class="birthday-row is-upcoming">' +
              '  <div style="display:flex;align-items:center;gap:10px;min-width:0;">' + renderAvatarHtml(b.name, 32, b.avatarUrl) +
              '    <div class="birthday-person">' +
              '      <span class="birthday-name">' + escapeHtml(b.name) + '</span>' +
              '      <span class="birthday-dept">' + escapeHtml(b.department) + '</span>' +
              '    </div>' +
              '  </div>' +
              '  <span class="birthday-date-pill tabular-nums">' + escapeHtml(b.dateLabel) + '</span>' +
              '</div>'
            );
          });
        }
      }

      function renderEmployee() {
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;

        var empAvatar = getEmployeeAvatarUrl(st, emp);
        $('#emp-empty-banner').prop('hidden', true);
        $('#emp-workspace-sections').prop('hidden', false);
        $('#sidebar-emp-avatar').html(renderAvatarHtml(emp.name, 40, empAvatar));
        $('#emp-header-avatar').html(renderAvatarHtml(emp.name, 44, empAvatar));
        $('#sidebar-emp-name').text(emp.name);
        $('#sidebar-emp-role').text(emp.roleTitle);
        $('#emp-greeting').text('Welcome, ' + emp.name);

        var annLeft = Math.round(Math.max(0, Number(emp.annualTotal || 0) - Number(emp.annualUsed || 0)) * 10) / 10;
        var sickLeft = Math.round(Math.max(0, Number(emp.sickTotal || 0) - Number(emp.sickUsed || 0)) * 10) / 10;
        var wellLeft = Math.round(Math.max(0, Number(emp.wellnessTotal || 0) - Number(emp.wellnessUsed || 0)) * 10) / 10;
        var shortTotal = emp.shortTotal != null ? Number(emp.shortTotal) : getPolicyDays(st, 'short', 24);
        var shortUsed = Number(emp.shortUsed || 0);
        var shortLeft = Math.max(0, shortTotal - shortUsed);
        var halfTotal = emp.halfTotal != null ? Number(emp.halfTotal) : getPolicyDays(st, 'half_day', 12);
        var halfUsed = Number(emp.halfUsed || 0);
        var halfLeft = Math.max(0, halfTotal - halfUsed);

        var doInitialEmpSweep = !animFirstSweepDone.employee && !motionReduced && Boolean(window.requestAnimationFrame);
        animFirstSweepDone.employee = true;

        var annPctBar = Math.round((annLeft / Math.max(1, emp.annualTotal)) * 100);
        var sickPctBar = Math.round((sickLeft / Math.max(1, emp.sickTotal)) * 100);
        var wellPctBar = Math.round((wellLeft / Math.max(1, emp.wellnessTotal)) * 100);
        var halfPctBar = halfTotal > 0 ? Math.round((halfLeft / halfTotal) * 100) : 0;
        var shortPctBar = shortTotal > 0 ? Math.round((shortLeft / shortTotal) * 100) : 0;

        animateNumericText($('#ann-left'), annLeft);
        $('#ann-meta').text(formatDaysCount(emp.annualUsed) + ' used of ' + emp.annualTotal + ' days');

        animateNumericText($('#sick-left'), sickLeft);
        $('#sick-meta').text(formatDaysCount(emp.sickUsed) + ' used of ' + emp.sickTotal + ' days total');

        animateNumericText($('#well-left'), wellLeft);
        $('#well-meta').text(formatDaysCount(emp.wellnessUsed) + ' used of ' + emp.wellnessTotal + ' days total');

        animateNumericText($('#half-left'), halfLeft);
        $('#half-meta').text(halfUsed + ' used of ' + halfTotal + ' / year');

        animateNumericText($('#short-left'), shortLeft);
        $('#short-meta').text(shortUsed + ' used of ' + shortTotal + ' / year');

        if (doInitialEmpSweep) {
          $('#ann-bar, #sick-bar, #well-bar, #half-bar, #short-bar').css('width', '0%');
          window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
              $('#ann-bar').css('width', annPctBar + '%');
              $('#sick-bar').css('width', sickPctBar + '%');
              $('#well-bar').css('width', wellPctBar + '%');
              $('#half-bar').css('width', halfPctBar + '%');
              $('#short-bar').css('width', shortPctBar + '%');
            });
          });
        } else {
          $('#ann-bar').css('width', annPctBar + '%');
          $('#sick-bar').css('width', sickPctBar + '%');
          $('#well-bar').css('width', wellPctBar + '%');
          $('#half-bar').css('width', halfPctBar + '%');
          $('#short-bar').css('width', shortPctBar + '%');
        }

        $('#policy-ann-days').text(emp.annualTotal + ' days / year');
        $('#policy-sick-days').text(emp.sickTotal + ' days / year');
        $('#policy-well-days').text(emp.wellnessTotal + ' days / year');
        $('#policy-half-days').text(halfTotal + ' / year');
        $('#policy-short-days').text(shortTotal + ' / year');
        $('#policy-total-days').text((emp.annualTotal + emp.sickTotal + emp.wellnessTotal) + 'd + ' + halfTotal + ' half + ' + shortTotal + ' short / yr');

        var allMyReqs = st.requests.filter(function (r) { return r.employeeId === emp.id; });
        $('#nav-emp-req-count').text(allMyReqs.length);

        // Leave & Expense Summary KPIs + SVG Charts
        var grantedDays = emp.annualTotal + emp.sickTotal + emp.wellnessTotal;
        var usedDays = Math.round((Number(emp.annualUsed || 0) + Number(emp.sickUsed || 0) + Number(emp.wellnessUsed || 0)) * 10) / 10;
        var remainingDays = Math.round((annLeft + sickLeft + wellLeft) * 10) / 10;
        var pendingLeaves = allMyReqs.filter(function (r) { return r.kind === 'leave' && r.status === 'Pending'; });
        var pendingLeaveDays = Math.round(pendingLeaves.reduce(function (s, r) { return s + Number(r.daysCount || 0); }, 0) * 10) / 10;

        $('#emp-kpi-leave-granted').text(grantedDays + ' days');
        $('#emp-kpi-leave-used').text(formatDaysCount(usedDays) + ' days');
        $('#emp-kpi-leave-left').text(formatDaysCount(remainingDays) + ' days');
        $('#emp-kpi-leave-pending').text(pendingLeaves.length + ' req');
        $('#emp-kpi-leave-pending-sub').text(formatDaysCount(pendingLeaveDays) + ' days awaiting review');

        var chartCirc = 2 * Math.PI * 42;
        var leaveUsedPct = grantedDays > 0 ? Math.round((usedDays / grantedDays) * 100) : 0;
        var leaveRingOffset = (chartCirc - (leaveUsedPct / 100) * chartCirc).toFixed(2);
        $('#emp-leave-donut-ring').attr('stroke-dasharray', chartCirc.toFixed(2));
        if (doInitialEmpSweep) {
          $('#emp-leave-donut-ring').attr('stroke-dashoffset', chartCirc.toFixed(2));
          window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
              $('#emp-leave-donut-ring').attr('stroke-dashoffset', leaveRingOffset);
            });
          });
        } else {
          $('#emp-leave-donut-ring').attr('stroke-dashoffset', leaveRingOffset);
        }
        animateNumericText($('#emp-leave-donut-pct'), leaveUsedPct, '%');
        $('#emp-leave-donut-sub').text(formatDaysCount(usedDays) + ' used / ' + grantedDays + ' days');

        var leaveBars = [
          { used: emp.annualUsed, total: emp.annualTotal },
          { used: emp.sickUsed, total: emp.sickTotal },
          { used: emp.wellnessUsed, total: emp.wellnessTotal },
          { used: shortUsed, total: shortTotal, isCountOnly: true },
          { used: halfUsed, total: halfTotal, isCountOnly: true }
        ];
        leaveBars.forEach(function (b, idx) {
          var w = b.total > 0 ? Math.round((Math.min(b.used, b.total) / b.total) * 132) : 0;
          if (doInitialEmpSweep) {
            $('#emp-leave-bar-' + idx).attr('width', 0);
            window.requestAnimationFrame(function () {
              window.requestAnimationFrame(function () {
                $('#emp-leave-bar-' + idx).attr('width', w);
              });
            });
          } else {
            $('#emp-leave-bar-' + idx).attr('width', w);
          }
          $('#emp-leave-lbl-' + idx).text(b.isCountOnly ? (b.used + '/' + b.total) : (formatDaysCount(b.used) + '/' + b.total + 'd'));
        });

        var myExpenses = allMyReqs.filter(function (r) { return r.kind === 'expense'; });
        var expTotalAmt = 0;
        var expApprovedAmt = 0;
        var expApprovedCnt = 0;
        var expPendingAmt = 0;
        var expPendingCnt = 0;
        var expRejectedAmt = 0;
        var expRejectedCnt = 0;
        var expCategories = ['Client Travel', 'Software & Tools', 'Team Lunch', 'Home Office'];
        var expCatTotals = [0, 0, 0, 0];

        myExpenses.forEach(function (r) {
          var amt = Number(r.amountLkr != null ? r.amountLkr : (r.amountUsd || 0));
          expTotalAmt += amt;
          if (r.status === 'Approved') {
            expApprovedAmt += amt;
            expApprovedCnt++;
          } else if (r.status === 'Rejected') {
            expRejectedAmt += amt;
            expRejectedCnt++;
          } else {
            expPendingAmt += amt;
            expPendingCnt++;
          }
          var det = String(r.expenseCategory || r.details || '');
          for (var i = 0; i < expCategories.length; i++) {
            if (det.indexOf(expCategories[i]) === 0 || det.indexOf(expCategories[i]) >= 0) {
              expCatTotals[i] += amt;
              break;
            }
          }
        });

        $('#emp-kpi-exp-total').text(formatLkr(expTotalAmt));
        $('#emp-kpi-exp-count').text(myExpenses.length + (myExpenses.length === 1 ? ' expense claim' : ' expense claims'));
        $('#emp-kpi-exp-approved').text(formatLkr(expApprovedAmt));
        $('#emp-kpi-exp-approved-cnt').text(expApprovedCnt + ' approved');
        $('#emp-kpi-exp-pending').text(formatLkr(expPendingAmt));
        $('#emp-kpi-exp-pending-cnt').text(expPendingCnt + ' awaiting review');
        $('#emp-kpi-exp-rejected').text(formatLkr(expRejectedAmt));
        $('#emp-kpi-exp-rejected-cnt').text(expRejectedCnt + ' rejected');

        var expPct = expTotalAmt > 0 ? Math.round((expApprovedAmt / expTotalAmt) * 100) : 0;
        var expRingOffset = (chartCirc - (expPct / 100) * chartCirc).toFixed(2);
        $('#emp-exp-donut-ring').attr('stroke-dasharray', chartCirc.toFixed(2));
        if (doInitialEmpSweep) {
          $('#emp-exp-donut-ring').attr('stroke-dashoffset', chartCirc.toFixed(2));
          window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
              $('#emp-exp-donut-ring').attr('stroke-dashoffset', expRingOffset);
            });
          });
        } else {
          $('#emp-exp-donut-ring').attr('stroke-dashoffset', expRingOffset);
        }
        animateNumericText($('#emp-exp-donut-pct'), expPct, '%');
        $('#emp-exp-donut-sub').text(expApprovedCnt + ' of ' + myExpenses.length + ' claims');

        var maxExpCat = Math.max(1, Math.max.apply(null, expCatTotals));
        expCatTotals.forEach(function (val, idx) {
          var w = Math.round((val / maxExpCat) * 116);
          if (doInitialEmpSweep) {
            $('#emp-exp-bar-' + idx).attr('width', 0);
            window.requestAnimationFrame(function () {
              window.requestAnimationFrame(function () {
                $('#emp-exp-bar-' + idx).attr('width', w);
              });
            });
          } else {
            $('#emp-exp-bar-' + idx).attr('width', w);
          }
          $('#emp-exp-lbl-' + idx).text('Rs. ' + Math.round(val).toLocaleString('en-US'));
        });

        // Employee Birthdays Side Card (Today vs Upcoming in distinct colors; Name, Department, Date only)
        renderBirthdaysCard(st);

        // Team Roster Card (real employees only)
        var $colleagues = $('#team-colleagues-list').empty();
        var others = st.employees.filter(function (c) { return c.id !== emp.id; });
        if (!others.length) {
          $colleagues.html('<p style="font-size:13px;color:var(--on-surface-variant);margin:4px 0;">No other team members registered yet.</p>');
        } else {
          others.forEach(function (c) {
            var pCls = c.presence === 'On Leave' ? 'pill-pending' : 'pill-approved';
            $colleagues.append(
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:14px;background:var(--surface-low);border:1px solid var(--outline-variant);">' +
              '<div style="display:flex;align-items:center;gap:10px;">' + renderAvatarHtml(c.name, 36, getEmployeeAvatarUrl(st, c)) +
              '<div><strong style="display:block;font-size:14px;">' + escapeHtml(c.name) + '</strong><span style="font-size:12px;color:var(--on-surface-variant);">' + escapeHtml(c.roleTitle) + ' · ' + escapeHtml(c.department) + '</span></div></div>' +
              '<span class="pill ' + pCls + '">' + escapeHtml(c.presence) + '</span></div>'
            );
          });
        }

        // Tracking Tables (scoped to logged-in employee, separated into Leave vs Expense Claims)
        var filteredByStatus = allMyReqs.filter(function (r) {
          return statusFilter === 'All' ? true : r.status === statusFilter;
        });
        var leaveReqs = filteredByStatus.filter(function (r) { return r.kind !== 'expense'; });
        var expenseReqs = filteredByStatus.filter(function (r) { return r.kind === 'expense'; });

        $('#emp-leave-tracking-count').text(leaveReqs.length + (leaveReqs.length === 1 ? ' request' : ' requests'));
        $('#emp-expense-tracking-count').text(expenseReqs.length + (expenseReqs.length === 1 ? ' claim' : ' claims'));

        var $leaveTb = $('#emp-leave-tracking-tbody').empty();
        if (!leaveReqs.length) {
          $leaveTb.html('<tr><td colspan="7" style="text-align:center;color:var(--on-surface-variant);padding:22px;">No leave requests' + (statusFilter === 'All' ? ' submitted yet.' : ' with status ' + escapeHtml(statusFilter) + '.') + '</td></tr>');
        } else {
          leaveReqs.forEach(function (r) {
            var cls = r.status === 'Approved' ? 'pill-approved' : r.status === 'Rejected' ? 'pill-rejected' : 'pill-pending';
            var isDecided = r.status === 'Approved' || r.status === 'Rejected';
            var decDateText = isDecided ? (r.decisionAt || r.submittedAt || 'Finalized') : 'Pending review';
            var actBtn = r.status === 'Pending'
              ? '<button type="button" class="js-withdraw-req" data-req-id="' + escapeHtml(r.id) + '" style="background:none;border:0;color:var(--error);font-weight:600;cursor:pointer;">Withdraw</button>'
              : '<button type="button" class="js-download-decision-slip" data-req-id="' + escapeHtml(r.id) + '" style="background:none;border:0;color:var(--primary);font-weight:600;cursor:pointer;">Download Record</button>';
            var reasonHtml = (r.status === 'Rejected' && r.rejectionReason)
              ? '<div style="margin-top:4px;font-size:12px;color:var(--error);"><strong>Reason:</strong> ' + escapeHtml(r.rejectionReason) + '</div>'
              : '';
            $leaveTb.append(
              '<tr><td class="font-mono tabular-nums">' + escapeHtml(r.id) + '</td>' +
              '<td>' + escapeHtml(r.category) + '</td>' +
              '<td class="tabular-nums" style="color:var(--on-surface-variant);">' + escapeHtml(r.details) + reasonHtml + '</td>' +
              '<td class="tabular-nums" style="color:var(--on-surface-variant);font-size:12px;">' + escapeHtml(r.submittedTimestamp || r.submittedAt) + '</td>' +
              '<td><span class="pill ' + cls + '">' + escapeHtml(r.status) + '</span></td>' +
              '<td class="tabular-nums" style="color:var(--on-surface-variant);font-size:12px;">' + escapeHtml(decDateText) + '</td>' +
              '<td style="text-align:right;white-space:nowrap;">' + actBtn + '</td></tr>'
            );
          });
        }

        var $expTb = $('#emp-expense-tracking-tbody').empty();
        if (!expenseReqs.length) {
          $expTb.html('<tr><td colspan="8" style="text-align:center;color:var(--on-surface-variant);padding:22px;">No expense claims' + (statusFilter === 'All' ? ' submitted yet.' : ' with status ' + escapeHtml(statusFilter) + '.') + '</td></tr>');
        } else {
          expenseReqs.forEach(function (r) {
            var cls = r.status === 'Approved' ? 'pill-approved' : r.status === 'Rejected' ? 'pill-rejected' : 'pill-pending';
            var recBtn = r.receipt
              ? '<button type="button" class="js-view-receipt" data-req-id="' + escapeHtml(r.id) + '" style="background:none;border:0;color:var(--primary);font-weight:600;cursor:pointer;">View</button>'
              : '<span style="color:var(--outline);">—</span>';
            var isDecided = r.status === 'Approved' || r.status === 'Rejected';
            var decDateText = isDecided ? (r.decisionAt || r.submittedAt || 'Finalized') : 'Pending review';
            var actBtn = r.status === 'Pending'
              ? '<button type="button" class="js-withdraw-req" data-req-id="' + escapeHtml(r.id) + '" style="background:none;border:0;color:var(--error);font-weight:600;cursor:pointer;">Withdraw</button>'
              : (r.status === 'Rejected'
                ? '<button type="button" class="js-resubmit-expense" data-req-id="' + escapeHtml(r.id) + '" style="background:none;border:0;color:var(--secondary);font-weight:700;cursor:pointer;margin-right:10px;">Edit &amp; Resubmit</button>' +
                  '<button type="button" class="js-download-decision-slip" data-req-id="' + escapeHtml(r.id) + '" style="background:none;border:0;color:var(--primary);font-weight:600;cursor:pointer;">Download Record</button>'
                : '<button type="button" class="js-download-decision-slip" data-req-id="' + escapeHtml(r.id) + '" style="background:none;border:0;color:var(--primary);font-weight:600;cursor:pointer;">Download Record</button>');
            var reasonHtml = (r.status === 'Rejected' && r.rejectionReason)
              ? '<div style="margin-top:4px;font-size:12px;color:var(--error);"><strong>Reason:</strong> ' + escapeHtml(r.rejectionReason) + '</div>'
              : '';
            $expTb.append(
              '<tr><td class="font-mono tabular-nums">' + escapeHtml(r.id) + '</td>' +
              '<td>' + escapeHtml(r.category) + '</td>' +
              '<td class="tabular-nums" style="color:var(--on-surface-variant);">' + escapeHtml(r.details) + reasonHtml + '</td>' +
              '<td>' + recBtn + '</td>' +
              '<td class="tabular-nums" style="color:var(--on-surface-variant);font-size:12px;">' + escapeHtml(r.submittedAt) + '</td>' +
              '<td><span class="pill ' + cls + '">' + escapeHtml(r.status) + '</span></td>' +
              '<td class="tabular-nums" style="color:var(--on-surface-variant);font-size:12px;">' + escapeHtml(decDateText) + '</td>' +
              '<td style="text-align:right;white-space:nowrap;">' + actBtn + '</td></tr>'
            );
          });
        }
        renderEmployeeComplaints(st, emp);
        renderNotifications('employee');
        updateLeaveCalc();
        updateShortLeaveCalc();
        updateHalfDayLeaveCalc();
        maybePromptFirstLoginPasswordChange(st);
      }

      function populateComplaintTargetSelect(st, emp) {
        var $sel = $('#complaint-target-id');
        if (!$sel.length || !emp) return;
        var targetType = String($('#complaint-target-type').val() || 'employee');
        var prevVal = String($sel.val() || '');
        var matches = (st.employees || []).filter(function (c) {
          if (!c || c.id === emp.id || c.status === 'Inactive') return false;
          if (targetType === 'manager') return c.portalRole === 'manager';
          return c.portalRole !== 'manager';
        });
        $sel.empty();
        if (!matches.length) {
          $sel.append('<option value="">No matching person found</option>');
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

      function renderEmployeeComplaints(st, emp) {
        if (!emp) return;
        populateComplaintTargetSelect(st, emp);
        $('#complaint-ts-badge').text('Timestamp: ' + nowTimestampLabel());
        var myCmps = (st.complaints || []).filter(function (c) { return c.employeeId === emp.id; });
        $('#emp-complaints-count').text(myCmps.length);
        $('#nav-emp-comp-count').text(myCmps.length);
        var $list = $('#emp-complaints-list').empty();
        if (!myCmps.length) {
          $list.html('<p style="margin:6px 0;font-size:13px;color:var(--on-surface-variant);">No complaints submitted to HR yet.</p>');
          return;
        }
        myCmps.forEach(function (cmp) {
          var statusPill = cmp.status === 'Informed' ? 'pill-approved' : (cmp.status === 'Under Consideration' ? 'pill-purple' : 'pill-pending');
          var statusLabel = cmp.status === 'Under Consideration' ? 'We Consider That' : (cmp.status === 'Informed' ? 'HR Informed' : 'Pending HR Review');
          var roleBadge = cmp.targetType === 'manager' ? 'Department Manager' : 'Employee';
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
            '      <span class="font-mono tabular-nums" style="font-size:12px;font-weight:700;color:var(--primary);">' + escapeHtml(cmp.id) + '</span>' +
            '      <span class="pill pill-pending" style="font-size:10px;">' + escapeHtml(roleBadge) + '</span>' +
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

      $('.js-service-tab').on('click', function () {
        var tab = $(this).data('tab');
        $('.js-service-tab').attr('aria-selected', 'false');
        $(this).attr('aria-selected', 'true');
        $('#leave-panel-wrap').prop('hidden', tab !== 'leave');
        $('#expense-form').prop('hidden', tab !== 'expense');
      });

      var activeLeaveMode = '';
      function refreshQuickLeaveTimestamps() {
        var ts = nowTimestampLabel();
        $('#short-leave-ts-badge').text('Timestamp: ' + ts);
        $('#half-leave-ts-badge').text('Timestamp: ' + ts);
      }

      function setLeaveMode(mode) {
        activeLeaveMode = mode;
        $('.js-leave-mode-btn').each(function () {
          $(this).attr('aria-pressed', $(this).data('leave-mode') === mode ? 'true' : 'false');
        });
        $('#leave-mode-prompt').prop('hidden', Boolean(mode));
        $('#leave-form').prop('hidden', mode !== 'annual');
        $('#short-leave-form').prop('hidden', mode !== 'short');
        $('#half-day-leave-form').prop('hidden', mode !== 'half');
        refreshQuickLeaveTimestamps();
        if (mode === 'annual') {
          updateLeaveCalc();
          $('#leave-start').trigger('focus');
        } else if (mode === 'short') {
          updateShortLeaveCalc();
          $('#short-leave-date').trigger('focus');
        } else if (mode === 'half') {
          updateHalfDayLeaveCalc();
          $('#half-leave-date').trigger('focus');
        }
      }

      $(document).on('click', '.js-leave-mode-btn', function () {
        setLeaveMode(String($(this).data('leave-mode') || 'annual'));
      });

      function updateLeaveCalc() {
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return 0;
        var type = String($('#leave-type').val() || '');
        var bucket = getLeaveBucket(type);
        var approvedLeft = bucket === 'sick' ? Math.max(0, emp.sickTotal - emp.sickUsed)
          : bucket === 'wellness' ? Math.max(0, emp.wellnessTotal - emp.wellnessUsed)
          : Math.max(0, emp.annualTotal - emp.annualUsed);
        var pendingHeld = getPendingLeaveDays(st, emp.id, bucket);
        var avail = Math.round(Math.max(0, approvedLeft - pendingHeld) * 10) / 10;
        var start = $('#leave-start').val();
        var end = $('#leave-end').val();
        var days = calculateBusinessDays(start, end);
        var proj = Math.round((avail - days) * 10) / 10;
        var overlap = findOverlappingLeave(st, emp.id, start, end);

        var statusHtml = 'Available: <strong>' + formatDaysCount(avail) + 'd</strong>' +
          (pendingHeld > 0 ? ' <span style="color:var(--on-surface-variant);">(' + formatDaysCount(pendingHeld) + 'd pending)</span>' : '') +
          ' · Business Days: <strong style="color:var(--primary)">' + days + 'd</strong> · Projected Left: <strong style="color:' + (proj < 0 ? 'var(--error)' : 'var(--success)') + '">' + formatDaysCount(proj) + 'd</strong>';
        if (overlap) {
          statusHtml += '<div style="margin-top:6px;color:var(--error);font-weight:600;">Overlaps existing ' + escapeHtml(overlap.status) + ' leave (' + escapeHtml(overlap.id) + ': ' + escapeHtml(overlap.dateOrRef) + ').</div>';
        }
        $('#leave-calc-status').html(statusHtml);

        var endEl = $('#leave-end').get(0);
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

      $('#leave-type, #leave-start, #leave-end').on('change', updateLeaveCalc);

      function updateShortLeaveCalc() {
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        var dateVal = String($('#short-leave-date').val() || '');
        var startT = String($('#short-leave-start').val() || '');
        var endT = String($('#short-leave-end').val() || '');
        var sMin = parseTimeToMinutes(startT);
        var eMin = parseTimeToMinutes(endT);
        var durMin = (sMin !== null && eMin !== null) ? (eMin - sMin) : 0;
        var shortTotal = emp.shortTotal != null ? Number(emp.shortTotal) : getPolicyDays(st, 'short', 24);
        var shortUsed = Number(emp.shortUsed || 0);
        var approvedShortLeft = Math.max(0, shortTotal - shortUsed);
        var pendingShort = getPendingShortCount(st, emp.id);
        var availShort = Math.max(0, approvedShortLeft - pendingShort);
        var projShort = availShort - 1;
        var overlap = dateVal && durMin > 0
          ? findOverlappingLeave(st, emp.id, dateVal, dateVal, null, false, startT, endT)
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
        $('#short-leave-status').html(infoHtml);

        var dateEl = $('#short-leave-date').get(0);
        var endEl = $('#short-leave-end').get(0);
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

      $('#short-leave-start').on('change input', function () {
        var sMin = parseTimeToMinutes(String($(this).val() || ''));
        if (sMin !== null && sMin + 90 <= 1439) {
          var endTotal = sMin + 90;
          var hh = String(Math.floor(endTotal / 60)).padStart(2, '0');
          var mm = String(endTotal % 60).padStart(2, '0');
          $('#short-leave-end').val(hh + ':' + mm);
        }
      });

      $('#short-leave-date, #short-leave-start, #short-leave-end').on('change input', function () {
        refreshQuickLeaveTimestamps();
        updateShortLeaveCalc();
      });

      $('#short-leave-form').on('submit', function (e) {
        e.preventDefault();
        updateShortLeaveCalc();
        var dateEl = $('#short-leave-date').get(0);
        var endEl = $('#short-leave-end').get(0);
        var noteEl = $('#short-leave-note').get(0);
        if (dateEl && !dateEl.checkValidity()) { dateEl.reportValidity(); return; }
        if (endEl && !endEl.checkValidity()) { endEl.reportValidity(); return; }
        if (noteEl) {
          noteEl.setCustomValidity('');
          if ($('#short-leave-note').val().trim().length < 5) {
            noteEl.setCustomValidity('Please enter a reason or handoff note (at least 5 characters).');
          }
          if (!noteEl.checkValidity()) { noteEl.reportValidity(); return; }
        }
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        var dateVal = String($('#short-leave-date').val() || '');
        var startT = String($('#short-leave-start').val() || '');
        var endT = String($('#short-leave-end').val() || '');
        var durMin = parseTimeToMinutes(endT) - parseTimeToMinutes(startT);
        var durLabel = formatDurationMinutes(durMin);
        var timeWin = formatTime12(startT) + ' – ' + formatTime12(endT);
        var datePretty = formatRange(dateVal, dateVal);
        var id = 'SHRT-' + Math.floor(100 + Math.random() * 899);
        var tsLabel = nowTimestampLabel();
        var refLabel = datePretty + ' · ' + timeWin;

        st.requests.unshift({
          id: id,
          kind: 'leave',
          employeeId: emp.id,
          employeeName: emp.name,
          category: 'Short Leave',
          summaryLine: 'Short Leave · ' + durLabel,
          startDate: dateVal,
          endDate: dateVal,
          leaveStartTime: startT,
          leaveEndTime: endT,
          dateOrRef: refLabel,
          details: refLabel + ' (' + durLabel + ')',
          note: $('#short-leave-note').val().trim(),
          submittedAt: todayLabel(),
          submittedTimestamp: tsLabel,
          submittedIso: new Date().toISOString().slice(0, 10),
          status: 'Pending',
          daysCount: 0
        });
        st.notifications.unshift({
          id: 'n-' + Date.now(),
          role: 'manager',
          department: emp.department,
          title: 'New short leave ' + id + ' from ' + emp.name,
          desc: refLabel + ' (' + durLabel + ') needs review.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        $('#short-leave-feedback').text('Short leave ' + id + ' submitted at ' + tsLabel + '!').prop('hidden', false);
        $('#short-leave-note').val('');
        refreshQuickLeaveTimestamps();
        renderEmployee();
      });

      function updateHalfDayLeaveCalc() {
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        var halfTotal = emp.halfTotal != null ? Number(emp.halfTotal) : getPolicyDays(st, 'half_day', 12);
        var halfUsed = Number(emp.halfUsed || 0);
        var pendingHalf = getPendingHalfCount(st, emp.id);
        var availHalf = Math.max(0, halfTotal - halfUsed - pendingHalf);
        var projHalf = availHalf - 1;
        var dateVal = String($('#half-leave-date').val() || '');
        var startT = String($('#half-leave-start').val() || '');
        var endT = String($('#half-leave-end').val() || '');
        var sMin = parseTimeToMinutes(startT);
        var eMin = parseTimeToMinutes(endT);
        var bizDays = dateVal ? calculateBusinessDays(dateVal, dateVal) : 0;
        var overlap = dateVal && sMin !== null && eMin !== null && eMin > sMin
          ? findOverlappingLeave(st, emp.id, dateVal, dateVal, null, false, startT, endT)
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
        $('#half-leave-status').html(infoHtml);

        var endEl = $('#half-leave-end').get(0);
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

      $('#half-leave-session').on('change', function () {
        if ($(this).val() === 'Second Half (Afternoon)') {
          $('#half-leave-start').val('13:00');
          $('#half-leave-end').val('17:00');
        } else {
          $('#half-leave-start').val('08:30');
          $('#half-leave-end').val('12:30');
        }
        refreshQuickLeaveTimestamps();
        updateHalfDayLeaveCalc();
      });

      $('#half-leave-date, #half-leave-start, #half-leave-end').on('change', function () {
        refreshQuickLeaveTimestamps();
        updateHalfDayLeaveCalc();
      });

      $('#half-day-leave-form').on('submit', function (e) {
        e.preventDefault();
        updateHalfDayLeaveCalc();
        var dateEl = $('#half-leave-date').get(0);
        var endEl = $('#half-leave-end').get(0);
        var noteEl = $('#half-leave-note').get(0);
        if (dateEl && !dateEl.checkValidity()) { dateEl.reportValidity(); return; }
        if (endEl && !endEl.checkValidity()) { endEl.reportValidity(); return; }
        if (noteEl) {
          noteEl.setCustomValidity('');
          if ($('#half-leave-note').val().trim().length < 5) {
            noteEl.setCustomValidity('Please enter a reason or handoff note (at least 5 characters).');
          }
          if (!noteEl.checkValidity()) { noteEl.reportValidity(); return; }
        }
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        var dateVal = String($('#half-leave-date').val() || '');
        var session = String($('#half-leave-session').val() || 'First Half (Morning)');
        var startT = String($('#half-leave-start').val() || '');
        var endT = String($('#half-leave-end').val() || '');
        var timeWin = formatTime12(startT) + ' – ' + formatTime12(endT);
        var datePretty = formatRange(dateVal, dateVal);
        var id = 'HALF-' + Math.floor(100 + Math.random() * 899);
        var tsLabel = nowTimestampLabel();

        st.requests.unshift({
          id: id,
          kind: 'leave',
          employeeId: emp.id,
          employeeName: emp.name,
          category: 'Half-Day Leave',
          leaveSession: session,
          summaryLine: 'Half-Day Leave · 1 half-day (0.5d)',
          startDate: dateVal,
          endDate: dateVal,
          leaveStartTime: startT,
          leaveEndTime: endT,
          dateOrRef: datePretty + ' · ' + session,
          details: datePretty + ' · ' + session + ' (' + timeWin + ', 1 half-day · 0.5d)',
          note: $('#half-leave-note').val().trim(),
          submittedAt: todayLabel(),
          submittedTimestamp: tsLabel,
          submittedIso: new Date().toISOString().slice(0, 10),
          status: 'Pending',
          daysCount: 0.5
        });
        st.notifications.unshift({
          id: 'n-' + Date.now(),
          role: 'manager',
          department: emp.department,
          title: 'New half-day leave ' + id + ' from ' + emp.name,
          desc: datePretty + ' · ' + session + ' (' + timeWin + ') needs review.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        $('#half-leave-feedback').text('Half-day leave ' + id + ' submitted at ' + tsLabel + '!').prop('hidden', false);
        $('#half-leave-note').val('');
        refreshQuickLeaveTimestamps();
        renderEmployee();
      });

      var leaveStep = 1;
      var expenseStep = 1;

      function setLeaveStep(step) {
        leaveStep = step;
        $('#leave-form .step-panel').each(function () {
          $(this).prop('hidden', Number($(this).data('step')) !== step);
        });
        $('#leave-form .step-item').each(function () {
          var s = Number($(this).data('step'));
          $(this).toggleClass('done', s < step);
          if (s === step) $(this).attr('aria-current', 'step');
          else $(this).removeAttr('aria-current');
        });
        if (step === 3) {
          var days = updateLeaveCalc();
          $('#leave-review-summary').html(
            '<div><strong>Leave Type:</strong> ' + escapeHtml($('#leave-type').val()) + '</div>' +
            '<div><strong>Dates:</strong> ' + escapeHtml(formatRange($('#leave-start').val(), $('#leave-end').val())) + ' (' + days + ' business days)</div>' +
            '<div><strong>Handoff Note:</strong> ' + escapeHtml($('#leave-note').val().trim()) + '</div>' +
            (leaveDocDraft ? '<div><strong>Document:</strong> ' + escapeHtml(leaveDocDraft.name) + '</div>' : '')
          );
        }
      }

      function validateLeaveStep(stepNum) {
        if (stepNum === 1) {
          updateLeaveCalc();
          var startEl = $('#leave-start').get(0);
          var endEl = $('#leave-end').get(0);
          if (!startEl.checkValidity()) {
            setLeaveStep(1);
            startEl.reportValidity();
            return false;
          }
          if (!endEl.checkValidity()) {
            setLeaveStep(1);
            endEl.reportValidity();
            return false;
          }
        }
        if (stepNum === 2) {
          var noteEl = $('#leave-note').get(0);
          noteEl.setCustomValidity('');
          if ($('#leave-note').val().trim().length < 8) {
            noteEl.setCustomValidity('Please enter at least 8 characters for handoff note.');
          }
          if (!noteEl.checkValidity()) {
            setLeaveStep(2);
            noteEl.reportValidity();
            return false;
          }
        }
        return true;
      }

      $('#leave-form').on('click', '[data-next-step]', function () {
        var next = Number($(this).data('next-step'));
        if (next === 2 && !validateLeaveStep(1)) return;
        if (next === 3 && (!validateLeaveStep(1) || !validateLeaveStep(2))) return;
        setLeaveStep(next);
      }).on('click', '[data-prev-step]', function () {
        setLeaveStep(Number($(this).data('prev-step')));
      }).on('click keydown', '.step-item', function (e) {
        if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
        if (e.type === 'keydown') e.preventDefault();
        var target = Number($(this).data('step'));
        if (target <= leaveStep) {
          setLeaveStep(target);
          return;
        }
        if (target >= 2 && !validateLeaveStep(1)) return;
        if (target >= 3 && !validateLeaveStep(2)) return;
        setLeaveStep(target);
      });

      $('#leave-doc-file').on('change', function () {
        readReceiptFile(this, function (att) {
          leaveDocDraft = att;
          $('#leave-doc-name').text('Attached: ' + att.name).prop('hidden', false);
        }, function () {
          leaveDocDraft = null;
          $('#leave-doc-name').prop('hidden', true).text('');
        });
      });

      $('#leave-form').on('submit', function (e) {
        e.preventDefault();
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        if (!validateLeaveStep(1) || !validateLeaveStep(2)) return;
        var days = updateLeaveCalc();
        var id = 'REQ-' + Math.floor(1000 + Math.random() * 8999);
        var startVal = $('#leave-start').val();
        var endVal = $('#leave-end').val();
        var range = formatRange(startVal, endVal);
        var type = $('#leave-type').val();
        st.requests.unshift({
          id: id,
          kind: 'leave',
          employeeId: emp.id,
          employeeName: emp.name,
          category: type,
          summaryLine: type + ' · ' + days + ' days',
          startDate: startVal,
          endDate: endVal,
          dateOrRef: range,
          details: range + ' (' + days + ' days)',
          note: $('#leave-note').val().trim(),
          submittedAt: todayLabel(),
          submittedTimestamp: nowTimestampLabel(),
          submittedIso: new Date().toISOString().slice(0, 10),
          status: 'Pending',
          daysCount: days,
          receipt: leaveDocDraft || undefined
        });
        st.notifications.unshift({
          id: 'n-' + Date.now(),
          role: 'manager',
          department: emp.department,
          title: 'New request ' + id + ' from ' + emp.name,
          desc: type + ' (' + range + ') needs review.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        $('#leave-feedback').text('Request ' + id + ' submitted!').prop('hidden', false);
        $('#leave-note').val('');
        $('#leave-doc-file').val('');
        $('#leave-doc-name').prop('hidden', true);
        leaveDocDraft = null;
        setLeaveStep(1);
        renderEmployee();
      });

      function setExpenseStep(step) {
        expenseStep = step;
        $('#expense-form .step-panel').each(function () {
          $(this).prop('hidden', Number($(this).data('step')) !== step);
        });
        $('#expense-form .step-item').each(function () {
          var s = Number($(this).data('step'));
          $(this).toggleClass('done', s < step);
          if (s === step) $(this).attr('aria-current', 'step');
          else $(this).removeAttr('aria-current');
        });
        if (step === 3) {
          var amt = Number($('#expense-amount').val()) || 0;
          var cat = $('#expense-cat').val();
          var note = $('#expense-note').val().trim();
          var recHtml = '';
          if (expenseReceiptDraft) {
            var sizeKb = Math.max(1, Math.round((expenseReceiptDraft.sizeBytes || 0) / 1024));
            recHtml = '<div><strong>Receipt:</strong> ' + escapeHtml(expenseReceiptDraft.name) + ' (' + sizeKb + ' KB)</div>';
            if (expenseReceiptDraft.mimeType.indexOf('image/') === 0) {
              recHtml += '<img src="' + expenseReceiptDraft.dataUrl + '" alt="Receipt preview" style="max-height:84px;border-radius:8px;margin-top:8px;display:block;">';
            }
          }
          $('#expense-review-summary').html(
            '<div><strong>Category:</strong> ' + escapeHtml(cat) + '</div>' +
            '<div><strong>Amount (LKR):</strong> <span class="tabular-nums">' + escapeHtml(formatLkr(amt)) + '</span></div>' +
            '<div><strong>Merchant &amp; Note:</strong> ' + escapeHtml(note) + '</div>' +
            recHtml
          );
        }
      }

      function validateExpenseStep(stepNum) {
        if (stepNum === 1) {
          var amtEl = $('#expense-amount').get(0);
          amtEl.setCustomValidity('');
          var val = Number($('#expense-amount').val());
          if (!$('#expense-amount').val() || isNaN(val) || val < 1 || val > 10000000) {
            amtEl.setCustomValidity('Enter an amount between Rs. 1.00 and Rs. 10,000,000.00.');
          }
          if (!amtEl.checkValidity()) {
            setExpenseStep(1);
            amtEl.reportValidity();
            return false;
          }
        }
        if (stepNum === 2) {
          var fileEl = $('#expense-file').get(0);
          var noteEl = $('#expense-note').get(0);
          fileEl.setCustomValidity('');
          noteEl.setCustomValidity('');
          if (!expenseReceiptDraft) {
            setExpenseStep(2);
            fileEl.setCustomValidity('Please upload a PDF or image receipt.');
            fileEl.reportValidity();
            return false;
          }
          if ($('#expense-note').val().trim().length < 5) {
            setExpenseStep(2);
            noteEl.setCustomValidity('Enter merchant and receipt reference (min 5 characters).');
            noteEl.reportValidity();
            return false;
          }
        }
        return true;
      }

      $('#expense-file').on('change', function () {
        readReceiptFile(this, function (att) {
          expenseReceiptDraft = att;
          var sizeKb = Math.max(1, Math.round((att.sizeBytes || 0) / 1024));
          var $box = $('#expense-preview-box').empty().prop('hidden', false);
          if (att.mimeType.indexOf('image/') === 0) {
            $box.append('<img src="' + att.dataUrl + '" alt="Receipt preview" style="max-height:96px;border-radius:8px;display:block;margin-bottom:6px;">');
          }
          $box.append('<span style="font-size:12px;color:var(--success);font-weight:600;">Attached: ' + escapeHtml(att.name) + ' (' + sizeKb + ' KB)</span>');
        }, function () {
          expenseReceiptDraft = null;
          $('#expense-preview-box').prop('hidden', true).empty();
        });
      });

      $('#expense-form').on('click', '[data-next-step]', function () {
        var next = Number($(this).data('next-step'));
        if (next === 2 && !validateExpenseStep(1)) return;
        if (next === 3 && (!validateExpenseStep(1) || !validateExpenseStep(2))) return;
        setExpenseStep(next);
      }).on('click', '[data-prev-step]', function () {
        setExpenseStep(Number($(this).data('prev-step')));
      }).on('click keydown', '.step-item', function (e) {
        if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
        if (e.type === 'keydown') e.preventDefault();
        var target = Number($(this).data('step'));
        if (target <= expenseStep) {
          setExpenseStep(target);
          return;
        }
        if (target >= 2 && !validateExpenseStep(1)) return;
        if (target >= 3 && !validateExpenseStep(2)) return;
        setExpenseStep(target);
      });

      $('#expense-form').on('submit', function (e) {
        e.preventDefault();
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        if (!validateExpenseStep(1) || !validateExpenseStep(2)) return;
        var amt = Number($('#expense-amount').val());
        var cat = $('#expense-cat').val();
        var id = 'EXP-' + Math.floor(100 + Math.random() * 899);
        var formattedLkr = formatLkr(amt);
        st.requests.unshift({
          id: id,
          kind: 'expense',
          employeeId: emp.id,
          employeeName: emp.name,
          category: 'Expense Claim',
          expenseCategory: cat,
          summaryLine: 'Expense Claim · ' + formattedLkr,
          dateOrRef: id + ' · ' + cat,
          details: cat + ' — ' + formattedLkr,
          note: $('#expense-note').val().trim(),
          submittedAt: todayLabel(),
          submittedIso: new Date().toISOString().slice(0, 10),
          status: 'Pending',
          amountLkr: amt,
          amountUsd: amt,
          receipt: expenseReceiptDraft
        });
        st.notifications.unshift({
          id: 'n-' + Date.now(),
          role: 'manager',
          department: emp.department,
          title: 'New expense ' + id + ' (' + formattedLkr + ')',
          desc: emp.name + ' submitted ' + cat + ' claim.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        $('#expense-feedback').text('Expense ' + id + ' (' + formattedLkr + ') submitted with receipt!').prop('hidden', false);
        $('#expense-amount').val('');
        $('#expense-note').val('');
        $('#expense-file').val('');
        $('#expense-preview-box').prop('hidden', true).empty();
        expenseReceiptDraft = null;
        setExpenseStep(1);
        renderEmployee();
      });

      $(document).on('click', '.js-withdraw-req', function () {
        var id = $(this).data('req-id');
        var st = loadState();
        st.requests = st.requests.filter(function (r) { return r.id !== id; });
        saveState(st);
        renderEmployee();
      });

      function detectExpenseCategory(r) {
        if (r.expenseCategory) return r.expenseCategory;
        var det = String(r.details || '');
        var cats = ['Client Travel', 'Software & Tools', 'Team Lunch', 'Home Office'];
        for (var i = 0; i < cats.length; i++) {
          if (det.indexOf(cats[i]) >= 0) return cats[i];
        }
        return 'Client Travel';
      }

      $(document).on('click', '.js-resubmit-expense', function () {
        var reqId = String($(this).data('req-id') || '');
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        var r = st.requests.find(function (item) {
          return item.id === reqId && item.employeeId === emp.id && item.kind === 'expense' && item.status === 'Rejected';
        });
        if (!r) return;

        resubmitReceiptDraft = null;
        $('#resubmit-exp-id').val(r.id);
        $('#resubmit-exp-id-badge').text(r.id);
        $('#resubmit-exp-cat').val(detectExpenseCategory(r));
        $('#resubmit-exp-amount').val(Number(r.amountLkr != null ? r.amountLkr : (r.amountUsd || 0)).toFixed(2));
        $('#resubmit-exp-note').val(r.note || '');
        $('#resubmit-exp-file').val('');
        $('#resubmit-exp-error').prop('hidden', true).text('');

        if (r.rejectionReason) {
          $('#resubmit-exp-reason-text').text(r.rejectionReason);
          $('#resubmit-exp-reason-box').prop('hidden', false);
        } else {
          $('#resubmit-exp-reason-box').prop('hidden', true);
        }

        if (r.receipt && r.receipt.name) {
          $('#resubmit-exp-current-file').text('Current bill: ' + r.receipt.name + ' (upload a clearer file to replace it, or leave blank to keep current).');
          var $prev = $('#resubmit-exp-preview').empty().prop('hidden', false);
          if (r.receipt.mimeType && r.receipt.mimeType.indexOf('image/') === 0 && r.receipt.dataUrl) {
            $prev.append('<img src="' + r.receipt.dataUrl + '" alt="Current receipt" style="max-height:90px;border-radius:8px;display:block;margin-bottom:6px;">');
          }
          $prev.append('<span style="font-size:12px;color:var(--on-surface-variant);">Current attachment: ' + escapeHtml(r.receipt.name) + '</span>');
        } else {
          $('#resubmit-exp-current-file').text('No receipt attached yet — please upload a clear PDF or image bill.');
          $('#resubmit-exp-preview').empty().prop('hidden', true);
        }

        $('#resubmit-expense-modal').prop('hidden', false);
        $('#resubmit-exp-file').trigger('focus');
      });

      $('#resubmit-exp-file').on('change', function () {
        readReceiptFile(this, function (att) {
          resubmitReceiptDraft = att;
          var sizeKb = Math.max(1, Math.round((att.sizeBytes || 0) / 1024));
          var $box = $('#resubmit-exp-preview').empty().prop('hidden', false);
          if (att.mimeType.indexOf('image/') === 0) {
            $box.append('<img src="' + att.dataUrl + '" alt="New receipt preview" style="max-height:96px;border-radius:8px;display:block;margin-bottom:6px;">');
          }
          $box.append('<span style="font-size:12px;color:var(--success);font-weight:600;">New bill ready: ' + escapeHtml(att.name) + ' (' + sizeKb + ' KB)</span>');
        }, function () {
          resubmitReceiptDraft = null;
        });
      });

      $('#resubmit-expense-form').on('submit', function (e) {
        e.preventDefault();
        var $err = $('#resubmit-exp-error').prop('hidden', true).text('');
        var reqId = String($('#resubmit-exp-id').val() || '');
        var amt = Number($('#resubmit-exp-amount').val());
        var cat = String($('#resubmit-exp-cat').val() || 'Client Travel');
        var note = String($('#resubmit-exp-note').val() || '').trim();

        if (!reqId) return;
        if (isNaN(amt) || amt < 1 || amt > 10000000) {
          $err.text('Enter a valid amount between Rs. 1.00 and Rs. 10,000,000.00.').prop('hidden', false);
          return;
        }
        if (note.length < 5) {
          $err.text('Please enter merchant and note details (at least 5 characters).').prop('hidden', false);
          return;
        }

        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        var target = st.requests.find(function (item) {
          return item.id === reqId && item.employeeId === emp.id && item.kind === 'expense';
        });
        if (!target || target.status !== 'Rejected') {
          $err.text('Only rejected expense claims can be edited and resubmitted.').prop('hidden', false);
          return;
        }
        if (!resubmitReceiptDraft && !target.receipt) {
          $err.text('Please upload a clear payment bill or receipt file before resubmitting.').prop('hidden', false);
          return;
        }

        var formattedLkr = formatLkr(amt);
        target.expenseCategory = cat;
        target.summaryLine = 'Expense Claim · ' + formattedLkr;
        target.dateOrRef = target.id + ' · ' + cat + ' (Resubmitted)';
        target.details = cat + ' — ' + formattedLkr;
        target.note = note;
        target.amountLkr = amt;
        target.amountUsd = amt;
        if (resubmitReceiptDraft) {
          target.receipt = resubmitReceiptDraft;
        }
        target.status = 'Pending';
        target.rejectionReason = '';
        target.justDecided = false;
        target.decisionAt = '';
        target.decisionIso = '';
        target.decidedBy = '';
        target.submittedAt = todayLabel();
        target.submittedIso = new Date().toISOString().slice(0, 10);

        st.notifications.unshift({
          id: 'n-' + Date.now(),
          role: 'manager',
          department: emp.department,
          title: 'Resubmitted expense ' + target.id + ' (' + formattedLkr + ')',
          desc: emp.name + ' updated receipt & details for previously rejected claim.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        resubmitReceiptDraft = null;
        $('#resubmit-expense-modal').prop('hidden', true);
        $('#expense-feedback').text('Claim ' + target.id + ' (' + formattedLkr + ') updated and resubmitted for manager review!').prop('hidden', false);
        renderEmployee();
      });

      $('.js-status-filter').on('click', function () {
        statusFilter = $(this).data('status');
        $('.js-status-filter').attr('aria-selected', 'false');
        $(this).attr('aria-selected', 'true');
        renderEmployee();
      });

      $(document).on('click', '.js-download-decision-slip', function () {
        var reqId = $(this).data('req-id');
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        var r = st.requests.find(function (item) { return item.id === reqId && item.employeeId === emp.id; });
        downloadDecisionSlip(r, emp);
      });

      function downloadEmployeeCsv(kindFilter) {
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        var list = st.requests.filter(function (r) {
          if (r.employeeId !== emp.id) return false;
          if (kindFilter === 'leave' && r.kind === 'expense') return false;
          if (kindFilter === 'expense' && r.kind !== 'expense') return false;
          return statusFilter === 'All' ? true : r.status === statusFilter;
        });
        var rows = [['Employee ID', 'Employee Name', 'Request ID', 'Type', 'Category', 'Details', 'Submitted Date', 'Status', 'Decision Date', 'Rejection Reason']];
        list.forEach(function (r) {
          var isDecided = r.status === 'Approved' || r.status === 'Rejected';
          var decDate = isDecided ? (r.decisionIso || r.decisionAt || r.submittedAt) : 'Pending Review';
          rows.push([
            emp.id,
            emp.name,
            r.id,
            r.kind === 'expense' ? 'Expense' : 'Leave',
            r.category,
            r.details,
            r.submittedTimestamp || r.submittedIso || r.submittedAt,
            r.status,
            decDate,
            r.rejectionReason || ''
          ]);
        });
        var csv = rows.map(function (row) {
          return row.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
        }).join('\n');
        var prefix = kindFilter === 'leave' ? 'workmate-my-leave-decisions-' : kindFilter === 'expense' ? 'workmate-my-expense-decisions-' : 'workmate-my-decisions-';
        triggerBlobDownload(prefix + new Date().toISOString().slice(0, 7) + '.csv', csv, 'text/csv;charset=utf-8;');
      }

      $('#emp-download-decisions-csv').on('click', function () {
        downloadEmployeeCsv('all');
      });
      $('#emp-download-leave-csv').on('click', function () {
        downloadEmployeeCsv('leave');
      });
      $('#emp-download-expense-csv').on('click', function () {
        downloadEmployeeCsv('expense');
      });

      $('#complaint-target-type').on('change', function () {
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (emp) {
          populateComplaintTargetSelect(st, emp);
        }
        $('#complaint-ts-badge').text('Timestamp: ' + nowTimestampLabel());
      });

      $('#hr-complaint-form').on('submit', function (e) {
        e.preventDefault();
        var st = loadState();
        var emp = getActiveEmployee(st);
        if (!emp) return;
        var targetId = String($('#complaint-target-id').val() || '');
        var targetEmp = (st.employees || []).find(function (c) { return c.id === targetId && c.id !== emp.id; });
        var targetEl = $('#complaint-target-id').get(0);
        if (targetEl) {
          targetEl.setCustomValidity('');
          if (!targetEmp) {
            targetEl.setCustomValidity('Please select an employee or department manager.');
            targetEl.reportValidity();
            return;
          }
        }
        var details = String($('#complaint-details').val() || '').trim();
        var detailsEl = $('#complaint-details').get(0);
        if (detailsEl) {
          detailsEl.setCustomValidity('');
          if (details.length < 10) {
            detailsEl.setCustomValidity('Please describe the complaint in at least 10 characters.');
            detailsEl.reportValidity();
            return;
          }
        }
        var targetType = targetEmp.portalRole === 'manager' ? 'manager' : 'employee';
        var category = String($('#complaint-category').val() || 'Workplace Conduct');
        var cmpId = 'CMP-' + Math.floor(100 + Math.random() * 899);
        var tsLabel = nowTimestampLabel();
        st.complaints.unshift({
          id: cmpId,
          employeeId: emp.id,
          employeeName: emp.name,
          employeeDepartment: emp.department,
          targetType: targetType,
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
          title: 'New HR Complaint ' + cmpId,
          desc: emp.name + ' reported a ' + category + ' concern regarding ' + targetEmp.name + '.',
          time: 'Just now',
          unread: true
        });
        saveState(st);
        $('#complaint-details').val('');
        $('#complaint-feedback').text('Confidential complaint ' + cmpId + ' sent to HR Admin at ' + tsLabel + '.').prop('hidden', false);
        renderEmployee();
      });

      refreshActivePortalRender = renderEmployee;
      renderEmployee();
    }

