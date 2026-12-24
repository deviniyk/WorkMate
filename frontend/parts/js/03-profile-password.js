    // Shared Profile Picture ("Pro Pic") Upload / Preview / Remove Modal
    var avatarDraftDataUrl = '';
    function resizeAvatarToDataUrl(file, onReady, onErr) {
      if (!file) {
        onErr('Please select an image file first.');
        return;
      }
      var allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
      var mime = String(file.type || '').toLowerCase();
      var extOk = /\.(png|jpe?g|webp|gif)$/i.test(file.name || '');
      if (allowed.indexOf(mime) === -1 && !extOk) {
        onErr('Please upload a PNG, JPG, WEBP, or GIF image.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        onErr('Image file must be 5 MB or smaller.');
        return;
      }
      var reader = new FileReader();
      reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          try {
            var size = 256;
            var canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            var ctx = canvas.getContext('2d');
            var side = Math.min(img.width, img.height);
            var sx = Math.max(0, Math.floor((img.width - side) / 2));
            var sy = Math.max(0, Math.floor((img.height - side) / 2));
            ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
            var out = canvas.toDataURL('image/jpeg', 0.86);
            onReady(out);
          } catch (err) {
            onErr('Could not process this image. Please try another PNG or JPG photo.');
          }
        };
        img.onerror = function () {
          onErr('Invalid or corrupted image file.');
        };
        img.src = ev.target.result;
      };
      reader.onerror = function () {
        onErr('Could not read the selected image file. Please try another PNG or JPG photo.');
      };
      reader.readAsDataURL(file);
    }

    function ensureProfileAvatarModal() {
      var $m = $('#profile-avatar-modal');
      if ($m.length) return $m;
      var saveBtnCls = page === 'manager' ? 'btn btn-teal' : page === 'admin' ? 'btn btn-orange' : 'btn btn-purple';
      $m = $(
        '<div id="profile-avatar-modal" class="modal-backdrop" hidden role="dialog" aria-modal="true" aria-labelledby="profile-avatar-title">' +
        '  <div class="modal-panel" style="max-width:460px;">' +
        '    <header style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;">' +
        '      <div>' +
        '        <h2 id="profile-avatar-title" class="font-headline" style="margin:0;font-size:19px;">Profile Picture</h2>' +
        '        <p style="margin:3px 0 0;font-size:12px;color:var(--on-surface-variant);">Your photo displays across team cards, birthdays, approvals, and HR directory.</p>' +
        '      </div>' +
        '      <button type="button" class="icon-btn js-close-modal" aria-label="Close profile picture dialog">&times;</button>' +
        '    </header>' +
        '    <div class="avatar-modal-preview">' +
        '      <span id="profile-avatar-preview-wrap"></span>' +
        '      <div style="min-width:0;">' +
        '        <strong id="profile-avatar-user-name" style="display:block;font-size:15px;"></strong>' +
        '        <span id="profile-avatar-user-meta" style="display:block;font-size:12px;color:var(--on-surface-variant);margin-top:2px;"></span>' +
        '      </div>' +
        '    </div>' +
        '    <div style="margin-top:14px;display:flex;flex-direction:column;gap:10px;">' +
        '      <label style="display:block;">' +
        '        <span style="font-size:12px;font-weight:600;display:block;margin-bottom:6px;">Choose Photo (PNG, JPG, WEBP, or GIF · Max 5 MB)</span>' +
        '        <input id="profile-avatar-file" type="file" accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif" class="input">' +
        '      </label>' +
        '      <p id="profile-avatar-error" hidden class="alert-error" style="margin:0;"></p>' +
        '      <p id="profile-avatar-info" hidden style="margin:0;font-size:12px;color:var(--success);font-weight:600;"></p>' +
        '    </div>' +
        '    <footer style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:18px;padding-top:14px;border-top:1px solid var(--outline-variant);">' +
        '      <button id="profile-avatar-remove-btn" type="button" class="btn btn-outline" style="color:var(--error);border-color:rgba(248,113,113,0.4);">Remove Photo</button>' +
        '      <div style="display:flex;gap:8px;">' +
        '        <button type="button" class="btn btn-outline js-close-modal">Cancel</button>' +
        '        <button id="profile-avatar-save-btn" type="button" class="' + saveBtnCls + '">Save Profile Picture</button>' +
        '      </div>' +
        '    </footer>' +
        '  </div>' +
        '</div>'
      ).appendTo('body');

      $m.on('click', function (ev) {
        if (ev.target === this) $m.prop('hidden', true);
      });

      $('#profile-avatar-file').on('change', function () {
        $('#profile-avatar-error').prop('hidden', true).text('');
        $('#profile-avatar-info').prop('hidden', true).text('');
        var f = this.files && this.files[0];
        if (!f) return;
        resizeAvatarToDataUrl(
          f,
          function (dataUrl) {
            avatarDraftDataUrl = dataUrl;
            var st = loadState();
            var cur = st.session ? (findEmployeeRecord(st, st.session.id) || st.session) : null;
            $('#profile-avatar-preview-wrap').html(renderAvatarHtml(cur ? cur.name : 'WM', 68, dataUrl));
            $('#profile-avatar-info').text('Preview ready — click "Save Profile Picture" to apply everywhere.').prop('hidden', false);
          },
          function (errMsg) {
            avatarDraftDataUrl = '';
            $('#profile-avatar-file').val('');
            $('#profile-avatar-error').text(errMsg).prop('hidden', false);
          }
        );
      });

      $('#profile-avatar-save-btn').on('click', function () {
        if (!avatarDraftDataUrl) {
          $('#profile-avatar-error').text('Please choose an image file first.').prop('hidden', false);
          return;
        }
        var st = loadState();
        if (!st.session || !st.session.id) return;
        var emp = st.employees.find(function (e) { return e.id === st.session.id; });
        if (emp) emp.avatarUrl = avatarDraftDataUrl;
        st.session.avatarUrl = avatarDraftDataUrl;
        saveState(st);
        $m.prop('hidden', true);
        if (typeof refreshActivePortalRender === 'function') refreshActivePortalRender();
      });

      $('#profile-avatar-remove-btn').on('click', function () {
        var st = loadState();
        if (!st.session || !st.session.id) return;
        var emp = st.employees.find(function (e) { return e.id === st.session.id; });
        if (emp) delete emp.avatarUrl;
        delete st.session.avatarUrl;
        avatarDraftDataUrl = '';
        saveState(st);
        $m.prop('hidden', true);
        if (typeof refreshActivePortalRender === 'function') refreshActivePortalRender();
      });

      return $m;
    }

    function openProfileAvatarModal() {
      var st = loadState();
      if (!st.session || !st.session.id) return;
      var emp = findEmployeeRecord(st, st.session.id) || st.session;
      var currentSrc = getEmployeeAvatarUrl(st, emp);
      var $m = ensureProfileAvatarModal();
      avatarDraftDataUrl = '';
      $('#profile-avatar-file').val('');
      $('#profile-avatar-error').prop('hidden', true).text('');
      $('#profile-avatar-info').prop('hidden', true).text('');
      $('#profile-avatar-preview-wrap').html(renderAvatarHtml(emp.name, 68, currentSrc));
      $('#profile-avatar-user-name').text(emp.name);
      $('#profile-avatar-user-meta').text((emp.roleTitle || '') + (emp.department ? ' · ' + emp.department : ''));
      $('#profile-avatar-remove-btn').prop('hidden', !currentSrc);
      $m.prop('hidden', false);
      $('#profile-avatar-file').trigger('focus');
    }

    $(document).on('click', '.js-open-avatar-modal', function () {
      openProfileAvatarModal();
    });

    // Shared Change Password Modal + Live Password Rules (First-Login & Anytime)
    function evaluatePasswordRules(newPw, confirmPw, currentPw) {
      var val = String(newPw || '');
      var conf = String(confirmPw || '');
      var cur = String(currentPw || '');
      return {
        length: val.length >= 8 && val.length <= 128,
        upper: /[A-Z]/.test(val),
        lower: /[a-z]/.test(val),
        number: /[0-9]/.test(val),
        special: /[^A-Za-z0-9\s]/.test(val),
        noSpace: val.length > 0 && !/\s/.test(val),
        different: val.length > 0 && val !== cur,
        match: val.length > 0 && val === conf
      };
    }

    function updatePasswordRulesChecklist() {
      var cur = String($('#cpw-current').val() || '');
      var next = String($('#cpw-new').val() || '');
      var conf = String($('#cpw-confirm').val() || '');
      var rules = evaluatePasswordRules(next, conf, cur);

      ['length', 'upper', 'lower', 'number', 'special', 'noSpace', 'different', 'match'].forEach(function (k) {
        var $item = $('.js-pw-rule[data-rule="' + k + '"]');
        var ok = Boolean(rules[k]);
        var hasInput = k === 'match' ? conf.length > 0 : next.length > 0;
        $item.toggleClass('is-met', ok);
        $item.toggleClass('is-error', !ok && hasInput);
        $item.find('.pw-rule-dot').text(ok ? '✓' : (hasInput ? '!' : '•'));
      });
      return rules;
    }

    function ensureChangePasswordModal() {
      var $m = $('#change-password-modal');
      if ($m.length) return $m;
      var saveBtnCls = page === 'manager' ? 'btn btn-teal' : page === 'admin' ? 'btn btn-orange' : 'btn btn-purple';
      $m = $(
        '<div id="change-password-modal" class="modal-backdrop" hidden role="dialog" aria-modal="true" aria-labelledby="cpw-title">' +
        '  <div class="modal-panel" style="max-width:490px;">' +
        '    <header style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;">' +
        '      <div>' +
        '        <h2 id="cpw-title" class="font-headline" style="margin:0;font-size:19px;">Change Password</h2>' +
        '        <p id="cpw-subtitle" style="margin:3px 0 0;font-size:12px;color:var(--on-surface-variant);">Create a strong personal password for your WorkMate account.</p>' +
        '      </div>' +
        '      <button id="cpw-close-x" type="button" class="icon-btn js-close-modal" aria-label="Close change password dialog">&times;</button>' +
        '    </header>' +
        '    <div id="cpw-first-login-banner" hidden class="pw-first-login-banner" style="margin-bottom:12px;">' +
        '      First-login security check: Your HR Administrator gave you a temporary password. Please set your own new password before continuing.' +
        '    </div>' +
        '    <form id="change-password-form" style="display:flex;flex-direction:column;gap:12px;" novalidate>' +
        '      <label style="display:block;">' +
        '        <span style="font-size:12px;font-weight:600;display:block;margin-bottom:5px;">Current / Temporary Password</span>' +
        '        <div class="pw-input-wrap">' +
        '          <input id="cpw-current" type="password" required class="input" placeholder="Enter password given by HR Admin" autocomplete="current-password">' +
        '          <button type="button" class="pw-toggle-btn js-pw-toggle" data-target="#cpw-current">Show</button>' +
        '        </div>' +
        '      </label>' +
        '      <label style="display:block;">' +
        '        <span style="font-size:12px;font-weight:600;display:block;margin-bottom:5px;">New Password</span>' +
        '        <div class="pw-input-wrap">' +
        '          <input id="cpw-new" type="password" required minlength="8" class="input" placeholder="Create strong password" autocomplete="new-password">' +
        '          <button type="button" class="pw-toggle-btn js-pw-toggle" data-target="#cpw-new">Show</button>' +
        '        </div>' +
        '      </label>' +
        '      <div class="pw-rules-box" aria-live="polite">' +
        '        <span class="pw-rules-title">Password Rules</span>' +
        '        <ul class="pw-rules-list">' +
        '          <li class="pw-rule-item js-pw-rule" data-rule="length"><span class="pw-rule-dot" aria-hidden="true">•</span><span>At least 8 characters</span></li>' +
        '          <li class="pw-rule-item js-pw-rule" data-rule="upper"><span class="pw-rule-dot" aria-hidden="true">•</span><span>1 uppercase letter (A–Z)</span></li>' +
        '          <li class="pw-rule-item js-pw-rule" data-rule="lower"><span class="pw-rule-dot" aria-hidden="true">•</span><span>1 lowercase letter (a–z)</span></li>' +
        '          <li class="pw-rule-item js-pw-rule" data-rule="number"><span class="pw-rule-dot" aria-hidden="true">•</span><span>1 number (0–9)</span></li>' +
        '          <li class="pw-rule-item js-pw-rule" data-rule="special"><span class="pw-rule-dot" aria-hidden="true">•</span><span>1 special char (!@#$…)</span></li>' +
        '          <li class="pw-rule-item js-pw-rule" data-rule="noSpace"><span class="pw-rule-dot" aria-hidden="true">•</span><span>No spaces</span></li>' +
        '          <li class="pw-rule-item js-pw-rule" data-rule="different"><span class="pw-rule-dot" aria-hidden="true">•</span><span>Different from current</span></li>' +
        '          <li class="pw-rule-item js-pw-rule" data-rule="match"><span class="pw-rule-dot" aria-hidden="true">•</span><span>Matches confirmation</span></li>' +
        '        </ul>' +
        '      </div>' +
        '      <label style="display:block;">' +
        '        <span style="font-size:12px;font-weight:600;display:block;margin-bottom:5px;">Confirm New Password</span>' +
        '        <div class="pw-input-wrap">' +
        '          <input id="cpw-confirm" type="password" required minlength="8" class="input" placeholder="Re-enter new password" autocomplete="new-password">' +
        '          <button type="button" class="pw-toggle-btn js-pw-toggle" data-target="#cpw-confirm">Show</button>' +
        '        </div>' +
        '      </label>' +
        '      <p id="cpw-error" hidden class="alert-error" style="margin:0;"></p>' +
        '      <p id="cpw-success" hidden style="margin:0;font-size:12.5px;color:var(--success);font-weight:600;"></p>' +
        '      <footer style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px;padding-top:14px;border-top:1px solid var(--outline-variant);">' +
        '        <a id="cpw-signout-link" href="index.html" class="btn btn-outline js-cpw-signout" hidden>Sign Out</a>' +
        '        <div style="display:flex;gap:8px;margin-left:auto;">' +
        '          <button id="cpw-cancel-btn" type="button" class="btn btn-outline js-close-modal">Cancel</button>' +
        '          <button id="cpw-submit-btn" type="submit" class="' + saveBtnCls + '">Save New Password</button>' +
        '        </div>' +
        '      </footer>' +
        '    </form>' +
        '  </div>' +
        '</div>'
      ).appendTo('body');

      $m.on('click', '.js-pw-toggle', function () {
        var $inp = $($(this).data('target'));
        if (!$inp.length) return;
        var isPw = $inp.attr('type') === 'password';
        $inp.attr('type', isPw ? 'text' : 'password');
        $(this).text(isPw ? 'Hide' : 'Show');
      });

      $('#cpw-current, #cpw-new, #cpw-confirm').on('input', function () {
        $('#cpw-error').prop('hidden', true).text('');
        updatePasswordRulesChecklist();
      });

      $('#change-password-form').on('submit', function (e) {
        e.preventDefault();
        $('#cpw-error').prop('hidden', true).text('');
        $('#cpw-success').prop('hidden', true).text('');

        var currentPw = String($('#cpw-current').val() || '');
        var newPw = String($('#cpw-new').val() || '');
        var confirmPw = String($('#cpw-confirm').val() || '');
        var rules = updatePasswordRulesChecklist();

        var st = loadState();
        if (!st.session || !st.session.id) return;
        st.employees = Array.isArray(st.employees) ? st.employees : [];
        var emp = st.employees.find(function (e) { return e.id === st.session.id; }) || null;
        if (!emp && st.session.email) {
          var sEmail = String(st.session.email).trim().toLowerCase();
          emp = st.employees.find(function (e) { return String(e.email || '').trim().toLowerCase() === sEmail; }) || null;
        }
        var fallbackAcc = BACKEND_ACCOUNTS.find(function (a) { return a.id === st.session.id; }) || null;
        var expectedPw = emp && emp.password ? String(emp.password) : (fallbackAcc && fallbackAcc.password ? String(fallbackAcc.password) : '');

        if (!currentPw) {
          $('#cpw-error').text('Please enter your current / temporary password.').prop('hidden', false);
          $('#cpw-current').trigger('focus');
          return;
        }
        if (expectedPw && currentPw !== expectedPw) {
          $('#cpw-error').text('Current password is incorrect.').prop('hidden', false);
          $('#cpw-current').trigger('focus');
          return;
        }
        if (!rules.length) {
          $('#cpw-error').text('New password must be at least 8 characters long.').prop('hidden', false);
          $('#cpw-new').trigger('focus');
          return;
        }
        if (!rules.noSpace) {
          $('#cpw-error').text('New password cannot contain spaces.').prop('hidden', false);
          $('#cpw-new').trigger('focus');
          return;
        }
        if (!rules.upper || !rules.lower || !rules.number || !rules.special) {
          $('#cpw-error').text('New password must include uppercase, lowercase, number, and special character.').prop('hidden', false);
          $('#cpw-new').trigger('focus');
          return;
        }
        if (!rules.different) {
          $('#cpw-error').text('New password must be different from your current temporary password.').prop('hidden', false);
          $('#cpw-new').trigger('focus');
          return;
        }
        if (!rules.match) {
          $('#cpw-error').text('New password and confirmation do not match.').prop('hidden', false);
          $('#cpw-confirm').trigger('focus');
          return;
        }

        if (!emp) {
          emp = $.extend(true, {}, fallbackAcc || {}, {
            id: st.session.id,
            name: st.session.name || 'WorkMate User',
            email: String(st.session.email || '').trim().toLowerCase(),
            roleTitle: st.session.roleTitle || 'Team Member',
            department: st.session.department || 'Engineering',
            portalRole: st.session.portalRole || 'employee',
            presence: 'In Office',
            status: 'Active'
          });
          st.employees.push(emp);
        }
        emp.password = newPw;
        emp.mustChangePassword = false;
        st.session.mustChangePassword = false;
        saveState(st);

        $m.removeAttr('data-lock-dismiss');
        $('#cpw-success').text('Password updated! Use your new password on future sign-ins.').prop('hidden', false);
        setTimeout(function () {
          $m.prop('hidden', true);
          if (typeof refreshActivePortalRender === 'function') refreshActivePortalRender();
        }, 850);
      });

      return $m;
    }

    function openChangePasswordModal(forceFirstLogin) {
      var $m = ensureChangePasswordModal();
      var forced = Boolean(forceFirstLogin);

      $('#cpw-current, #cpw-new, #cpw-confirm').val('').attr('type', 'password');
      $m.find('.js-pw-toggle').text('Show');
      $('#cpw-error').prop('hidden', true).text('');
      $('#cpw-success').prop('hidden', true).text('');
      updatePasswordRulesChecklist();

      if (forced) {
        $m.attr('data-lock-dismiss', 'true');
        $('#cpw-title').text('Set Your New Password');
        $('#cpw-subtitle').text('First sign-in security requirement for your account.');
        $('#cpw-first-login-banner').prop('hidden', false);
        $('#cpw-close-x, #cpw-cancel-btn').prop('hidden', true);
        $('#cpw-signout-link').prop('hidden', false);
      } else {
        $m.removeAttr('data-lock-dismiss');
        $('#cpw-title').text('Change Password');
        $('#cpw-subtitle').text('Create a strong personal password for your WorkMate account.');
        $('#cpw-first-login-banner').prop('hidden', true);
        $('#cpw-close-x, #cpw-cancel-btn').prop('hidden', false);
        $('#cpw-signout-link').prop('hidden', true);
      }

      $m.prop('hidden', false);
      $('#cpw-current').trigger('focus');
    }

    function maybePromptFirstLoginPasswordChange(st) {
      if (!st || !st.session || !st.session.id) return;
      var emp = findEmployeeRecord(st, st.session.id);
      var needsChange = Boolean(st.session.mustChangePassword || (emp && emp.mustChangePassword));
      if (!needsChange) return;
      var $existing = $('#change-password-modal');
      if ($existing.length && !$existing.prop('hidden')) return;
      openChangePasswordModal(true);
    }

    $(document).on('click', '.js-open-change-password-modal', function () {
      openChangePasswordModal(false);
    });

    if (page === 'employee') {
      var leaveDocDraft = null;
      var expenseReceiptDraft = null;
      var resubmitReceiptDraft = null;
      var statusFilter = 'All';

