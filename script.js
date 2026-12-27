const STORAGE_KEY = "jobApplications";

const STATUS_LABELS = {
  Applied: "Đã nộp",
  Interviewing: "Phỏng vấn",
  Offer: "Offer",
  Rejected: "Từ chối",
};

const state = {
  applications: [],
  search: "",
  status: "all",
  sort: "date-desc",
  editingId: null,
  deletingId: null,
};

const $ = (id) => document.getElementById(id);

const els = {
  addBtn: $("add-btn"),
  tableBody: $("table-body"),
  emptyState: $("empty-state"),
  emptyTitle: $("empty-title"),
  emptyText: $("empty-text"),
  listFooter: $("list-footer"),
  searchInput: $("search-input"),
  statusFilter: $("status-filter"),
  sortSelect: $("sort-select"),

  statTotal: $("stat-total"),
  statApplied: $("stat-applied"),
  statInterviewing: $("stat-interviewing"),
  statOffer: $("stat-offer"),
  statRejected: $("stat-rejected"),

  jobModal: $("job-modal"),
  modalTitle: $("modal-title"),
  modalClose: $("modal-close"),
  cancelBtn: $("cancel-btn"),
  form: $("job-form"),
  company: $("company"),
  title: $("title"),
  location: $("location"),
  appliedDate: $("appliedDate"),
  status: $("status"),

  confirmModal: $("confirm-modal"),
  confirmText: $("confirm-text"),
  confirmCancel: $("confirm-cancel"),
  confirmDelete: $("confirm-delete"),
};

function loadApplications() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Không đọc được dữ liệu từ localStorage:", error);
    return [];
  }
}

function saveApplications() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.applications));
  } catch (error) {
    console.error("Không lưu được dữ liệu vào localStorage:", error);
    alert("Không thể lưu dữ liệu. Có thể trình duyệt đang chặn localStorage hoặc đã hết dung lượng.");
  }
}

function escapeHTML(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  if (!dateString) return "";
  const parts = dateString.split("-");
  if (parts.length !== 3) return dateString;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getVisibleApplications() {
  const keyword = state.search.trim().toLowerCase();

  const filtered = state.applications.filter((app) => {
    const matchStatus = state.status === "all" || app.status === state.status;
    const searchable = `${app.company} ${app.title} ${app.location}`.toLowerCase();
    const matchSearch = !keyword || searchable.includes(keyword);
    return matchStatus && matchSearch;
  });

  return filtered.slice().sort((a, b) => {
    if (state.sort === "date-asc") {
      return a.appliedDate.localeCompare(b.appliedDate);
    }

    if (state.sort === "company-asc") {
      return a.company.localeCompare(b.company, "vi");
    }

    return b.appliedDate.localeCompare(a.appliedDate);
  });
}

function renderStats() {
  const countBy = (status) =>
    state.applications.filter((app) => app.status === status).length;

  els.statTotal.textContent = state.applications.length;
  els.statApplied.textContent = countBy("Applied");
  els.statInterviewing.textContent = countBy("Interviewing");
  els.statOffer.textContent = countBy("Offer");
  els.statRejected.textContent = countBy("Rejected");
}

function renderTable() {
  const visible = getVisibleApplications();
  const total = state.applications.length;

  els.tableBody.innerHTML = visible
    .map((app) => {
      const label = STATUS_LABELS[app.status] || app.status;
      return `
        <tr>
          <td class="cell-company">${escapeHTML(app.company)}</td>
          <td>${escapeHTML(app.title)}</td>
          <td class="cell-muted">${escapeHTML(app.location)}</td>
          <td class="cell-muted">${escapeHTML(formatDate(app.appliedDate))}</td>
          <td><span class="badge badge-${escapeHTML(app.status)}">${escapeHTML(label)}</span></td>
          <td class="col-actions">
            <div class="row-actions">
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHTML(app.id)}">Sửa</button>
              <button type="button" class="btn btn-sm btn-delete" data-action="delete" data-id="${escapeHTML(app.id)}">Xóa</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  if (visible.length === 0) {
    els.emptyState.hidden = false;

    if (total === 0) {
      els.emptyTitle.textContent = "Chưa có đơn ứng tuyển nào";
      els.emptyText.textContent = 'Bấm "Thêm mới" để ghi lại đơn ứng tuyển đầu tiên của bạn.';
    } else {
      els.emptyTitle.textContent = "Không tìm thấy kết quả";
      els.emptyText.textContent = "Hãy thử đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.";
    }
  } else {
    els.emptyState.hidden = true;
  }

  els.listFooter.textContent =
    total === 0 ? "" : `Hiển thị ${visible.length} / ${total} đơn ứng tuyển`;
}

function render() {
  renderStats();
  renderTable();
}

function clearErrors() {
  document.querySelectorAll(".error-text").forEach((el) => {
    el.textContent = "";
  });

  els.form.querySelectorAll(".input").forEach((el) => {
    el.classList.remove("is-invalid");
  });
}

function showErrors(errors) {
  Object.keys(errors).forEach((field) => {
    const errorEl = document.querySelector(`[data-error-for="${field}"]`);
    if (errorEl) errorEl.textContent = errors[field];

    const inputEl = $(field);
    if (inputEl) inputEl.classList.add("is-invalid");
  });
}

function openJobModal(id = null) {
  clearErrors();
  state.editingId = id;

  if (id) {
    const app = state.applications.find((item) => item.id === id);
    if (!app) return;

    els.modalTitle.textContent = "Sửa đơn ứng tuyển";
    els.company.value = app.company;
    els.title.value = app.title;
    els.location.value = app.location;
    els.appliedDate.value = app.appliedDate;
    els.status.value = app.status;
  } else {
    els.modalTitle.textContent = "Thêm đơn ứng tuyển";
    els.form.reset();
    els.appliedDate.value = getTodayString();
    els.status.value = "Applied";
  }

  els.jobModal.hidden = false;
  els.company.focus();
}

function closeJobModal() {
  els.jobModal.hidden = true;
  state.editingId = null;
}

function validateForm(values) {
  const errors = {};

  if (!values.company) errors.company = "Vui lòng nhập tên công ty.";
  if (!values.title) errors.title = "Vui lòng nhập vị trí ứng tuyển.";
  if (!values.location) errors.location = "Vui lòng nhập địa điểm.";
  if (!values.appliedDate) errors.appliedDate = "Vui lòng chọn ngày nộp.";

  return errors;
}

function handleFormSubmit(event) {
  event.preventDefault();
  clearErrors();

  const values = {
    company: els.company.value.trim(),
    title: els.title.value.trim(),
    location: els.location.value.trim(),
    appliedDate: els.appliedDate.value,
    status: els.status.value,
  };

  const errors = validateForm(values);

  if (Object.keys(errors).length > 0) {
    showErrors(errors);
    return;
  }

  if (state.editingId) {
    state.applications = state.applications.map((app) =>
      app.id === state.editingId ? { ...app, ...values } : app
    );
  } else {
    state.applications.push({ id: generateId(), ...values });
  }

  saveApplications();
  render();
  closeJobModal();
}

function openConfirmModal(id) {
  const app = state.applications.find((item) => item.id === id);
  if (!app) return;

  state.deletingId = id;

  els.confirmText.innerHTML =
    `Bạn sắp xóa đơn ứng tuyển <strong>${escapeHTML(app.title)}</strong> tại ` +
    `<strong>${escapeHTML(app.company)}</strong>. Hành động này không thể hoàn tác.`;

  els.confirmModal.hidden = false;
  els.confirmCancel.focus();
}

function closeConfirmModal() {
  els.confirmModal.hidden = true;
  state.deletingId = null;
}

function handleConfirmDelete() {
  if (!state.deletingId) return;

  state.applications = state.applications.filter(
    (app) => app.id !== state.deletingId
  );

  saveApplications();
  render();
  closeConfirmModal();
}

function bindEvents() {
  els.addBtn.addEventListener("click", () => openJobModal());

  els.modalClose.addEventListener("click", closeJobModal);
  els.cancelBtn.addEventListener("click", closeJobModal);

  els.jobModal.addEventListener("click", (event) => {
    if (event.target === els.jobModal) closeJobModal();
  });

  els.form.addEventListener("submit", handleFormSubmit);

  els.confirmCancel.addEventListener("click", closeConfirmModal);
  els.confirmDelete.addEventListener("click", handleConfirmDelete);

  els.confirmModal.addEventListener("click", (event) => {
    if (event.target === els.confirmModal) closeConfirmModal();
  });

  els.tableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const { action, id } = button.dataset;

    if (action === "edit") openJobModal(id);
    if (action === "delete") openConfirmModal(id);
  });

  els.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value;
    renderTable();
  });

  els.statusFilter.addEventListener("change", (event) => {
    state.status = event.target.value;
    renderTable();
  });

  els.sortSelect.addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderTable();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    if (!els.confirmModal.hidden) closeConfirmModal();
    else if (!els.jobModal.hidden) closeJobModal();
  });
}

function init() {
  state.applications = loadApplications();
  bindEvents();
  render();
}

init();