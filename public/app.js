const qs = (selector) => document.querySelector(selector);
const $all = (selector) => Array.from(document.querySelectorAll(selector));

const STORAGE_KEY = 'employee_leave_app_data';
const DEFAULT_ENTITLEMENT = 24;

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : { employees: [], leaves: [] };
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getSelectedEmployeeId() {
  return qs('#employee-select').value;
}

function getEmployeeById(id) {
  return loadData().employees.find((emp) => emp.id === id);
}

function formatDate(dateText) {
  return new Date(dateText).toLocaleDateString();
}

function leaveDays(from, to) {
  const fromDate = new Date(from);
  const toDate = new Date(to);
  const diff = Math.max(0, Math.floor((toDate - fromDate) / (1000 * 60 * 60 * 24)));
  return diff + 1;
}

function availableLeave(employee) {
  return Math.max(0, employee.entitlement - employee.used);
}

function renderUserSelect() {
  const data = loadData();
  const select = qs('#employee-select');
  select.innerHTML = '';
  if (!data.employees.length) {
    const placeholder = document.createElement('option');
    placeholder.textContent = 'No employees yet';
    placeholder.value = '';
    select.appendChild(placeholder);
    return;
  }
  data.employees.forEach((employee) => {
    const opt = document.createElement('option');
    opt.value = employee.id;
    opt.textContent = `${employee.name} (${employee.email})`;
    select.appendChild(opt);
  });
}

function renderEmployeeDashboard() {
  const selectedId = getSelectedEmployeeId();
  const employee = getEmployeeById(selectedId);
  const section = qs('#employee-section');
  const historyContainer = qs('#employee-history');

  if (!employee) {
    section.classList.add('hidden');
    return;
  }

  section.classList.remove('hidden');
  qs('#emp-name-display').textContent = employee.name;
  qs('#emp-entitlement').textContent = employee.entitlement;
  qs('#emp-used').textContent = employee.used;
  qs('#emp-remaining').textContent = availableLeave(employee);

  const data = loadData();
  const history = data.leaves
    .filter((leave) => leave.empId === employee.id)
    .sort((a, b) => new Date(b.requestedOn) - new Date(a.requestedOn));

  historyContainer.innerHTML = history.length
    ? history.map((leave) => `
        <div class="history-item">
          <div class="history-title">${leave.type} leave • ${formatDate(leave.from)} → ${formatDate(leave.to)} (${leave.days}d)</div>
          <div class="history-meta">Status: <strong>${leave.status}</strong> • Requested: ${formatDate(leave.requestedOn)}${leave.note ? ` • Note: ${leave.note}` : ''}</div>
        </div>
      `).join('')
    : '<p>No leave history yet.</p>';
}

function renderAdminDashboard() {
  const data = loadData();
  const balanceContainer = qs('#balance-table');
  const pendingContainer = qs('#pending-requests');
  const historyContainer = qs('#admin-history');

  balanceContainer.innerHTML = data.employees.length
    ? `
        <table>
          <thead>
            <tr><th>Name</th><th>Email</th><th>Entitlement</th><th>Used</th><th>Remaining</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${data.employees.map((employee) => `
              <tr>
                <td>${employee.name}</td>
                <td>${employee.email}</td>
                <td>${employee.entitlement}</td>
                <td>${employee.used}</td>
                <td>${availableLeave(employee)}</td>
                <td><button class="mini" data-action="delete-employee" data-id="${employee.id}">Delete</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
    : '<p>No employees have been added yet.</p>';

  const pendingLeaves = data.leaves.filter((leave) => leave.status === 'Pending');
  pendingContainer.innerHTML = pendingLeaves.length
    ? pendingLeaves.map((leave) => {
        const employee = data.employees.find((emp) => emp.id === leave.empId) || { name: 'Unknown' };
        return `
          <div class="history-item">
            <div class="history-title">${employee.name} requested ${leave.type} leave (${leave.days}d)</div>
            <div class="history-meta">${formatDate(leave.from)} → ${formatDate(leave.to)} • Requested: ${formatDate(leave.requestedOn)}${leave.note ? ` • Note: ${leave.note}` : ''}</div>
            <div class="action-buttons">
              <button data-action="approve-leave" data-id="${leave.id}">Approve</button>
              <button class="secondary" data-action="reject-leave" data-id="${leave.id}">Reject</button>
              <button class="danger" data-action="delete-leave" data-id="${leave.id}">Delete</button>
            </div>
          </div>
        `;
      }).join('')
    : '<p>No pending leave requests.</p>';

  historyContainer.innerHTML = data.leaves.length
    ? data.leaves.map((leave) => {
        const employee = data.employees.find((emp) => emp.id === leave.empId) || { name: 'Unknown' };
        return `
          <div class="history-item">
            <div class="history-title">${employee.name} • ${leave.type} • ${leave.status}</div>
            <div class="history-meta">${formatDate(leave.from)} → ${formatDate(leave.to)} (${leave.days} days) • Requested: ${formatDate(leave.requestedOn)}</div>
          </div>
        `;
      }).join('')
    : '<p>No leave requests have been recorded yet.</p>';
}

function setRoleView() {
  const role = qs('#user-role').value;
  const isAdmin = role === 'admin';
  qs('#admin-section').classList.toggle('hidden', !isAdmin);
  qs('#employee-section').classList.toggle('hidden', isAdmin);
  qs('#employee-login').classList.toggle('hidden', isAdmin);
  if (!isAdmin) {
    renderEmployeeDashboard();
  }
}

function createEmployee(name, email, entitlement) {
  const data = loadData();
  data.employees.push({ id: uid(), name, email, entitlement, used: 0 });
  saveData(data);
  renderAdminDashboard();
  renderUserSelect();
  renderEmployeeDashboard();
}

function deleteEmployee(employeeId) {
  const data = loadData();
  data.employees = data.employees.filter((emp) => emp.id !== employeeId);
  data.leaves = data.leaves.filter((leave) => leave.empId !== employeeId);
  saveData(data);
  renderAdminDashboard();
  renderUserSelect();
  renderEmployeeDashboard();
}

function submitLeaveRequest(empId, from, to, type, note) {
  const data = loadData();
  const employee = data.employees.find((emp) => emp.id === empId);
  const days = leaveDays(from, to);
  if (!employee) {
    alert('Employee not found.');
    return;
  }
  if (days < 1) {
    alert('The end date must be the same or after the start date.');
    return;
  }
  if (days > availableLeave(employee)) {
    alert('Not enough remaining leave days for this request.');
    return;
  }

  data.leaves.push({
    id: uid(),
    empId,
    from,
    to,
    type,
    note: note.trim(),
    status: 'Pending',
    days,
    requestedOn: new Date().toISOString(),
  });
  saveData(data);
  renderEmployeeDashboard();
  renderAdminDashboard();
  qs('#leave-request-form').reset();
}

function updateLeaveStatus(leaveId, status) {
  const data = loadData();
  const leave = data.leaves.find((item) => item.id === leaveId);
  if (!leave) return;
  const employee = data.employees.find((emp) => emp.id === leave.empId);
  if (!employee) return;

  if (leave.status === 'Approved' && status !== 'Approved') {
    employee.used = Math.max(0, employee.used - leave.days);
  }
  if (leave.status !== 'Approved' && status === 'Approved') {
    employee.used += leave.days;
  }

  leave.status = status;
  saveData(data);
  renderEmployeeDashboard();
  renderAdminDashboard();
}

function deleteLeave(leaveId) {
  const data = loadData();
  const leave = data.leaves.find((item) => item.id === leaveId);
  if (leave && leave.status === 'Approved') {
    const employee = data.employees.find((emp) => emp.id === leave.empId);
    if (employee) {
      employee.used = Math.max(0, employee.used - leave.days);
    }
  }
  data.leaves = data.leaves.filter((item) => item.id !== leaveId);
  saveData(data);
  renderEmployeeDashboard();
  renderAdminDashboard();
}

function setupEventListeners() {
  qs('#user-role').addEventListener('change', setRoleView);
  qs('#employee-select').addEventListener('change', renderEmployeeDashboard);

  qs('#employee-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = qs('#emp-name').value.trim();
    const email = qs('#emp-email').value.trim();
    const entitlement = Number(qs('#emp-entitlement').value) || DEFAULT_ENTITLEMENT;
    if (!name || !email) {
      alert('Please fill in both name and email for the employee.');
      return;
    }
    createEmployee(name, email, entitlement);
    qs('#employee-form').reset();
  });

  qs('#leave-request-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const empId = getSelectedEmployeeId();
    const from = qs('#leave-from').value;
    const to = qs('#leave-to').value;
    const type = qs('#leave-type').value;
    const note = qs('#leave-note').value;
    if (!empId) {
      alert('Select an employee before submitting leave.');
      return;
    }
    submitLeaveRequest(empId, from, to, type, note);
  });

  document.body.addEventListener('click', (event) => {
    const action = event.target.dataset.action;
    const id = event.target.dataset.id;
    if (!action || !id) return;

    switch (action) {
      case 'approve-leave':
        updateLeaveStatus(id, 'Approved');
        break;
      case 'reject-leave':
        updateLeaveStatus(id, 'Rejected');
        break;
      case 'delete-leave':
        deleteLeave(id);
        break;
      case 'delete-employee':
        if (confirm('Remove this employee and all related leave history?')) {
          deleteEmployee(id);
        }
        break;
      default:
        break;
    }
  });
}

function showInitialState() {
  renderUserSelect();
  setRoleView();
  renderAdminDashboard();
}

document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  showInitialState();
});
