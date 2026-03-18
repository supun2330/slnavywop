// ---- CREDENTIALS ----
const VALID_USER = "SLNWOP";
const VALID_PASS = "79992";
const UPLOAD_PASS = "#s23#S/S";

// ---- STORAGE KEY ----
const STORAGE_KEY = "wop_documents";

// ---- LOGIN ----
function doLogin() {
  const user = document.getElementById("username").value.trim();
  const pass = document.getElementById("password").value;
  const err  = document.getElementById("error-msg");

  if (user === VALID_USER && pass === VALID_PASS) {
    sessionStorage.setItem("wop_auth", "true");
    window.location.href = "dashboard.html";
  } else {
    err.classList.remove("hidden");
  }
}

// Allow Enter key on login
document.addEventListener("DOMContentLoaded", () => {
  const inputs = document.querySelectorAll(".login-box input");
  if (inputs.length) {
    inputs.forEach(inp => inp.addEventListener("keydown", e => {
      if (e.key === "Enter") doLogin();
    }));
  }

  // Guard dashboard
  if (window.location.pathname.includes("dashboard")) {
    if (sessionStorage.getItem("wop_auth") !== "true") {
      window.location.href = "index.html";
    } else {
      renderDocList("all");
    }
  }
});

function logout() {
  sessionStorage.removeItem("wop_auth");
  window.location.href = "index.html";
}

// ---- UPLOAD MODAL ----
function openUploadModal() {
  document.getElementById("upload-modal").classList.remove("hidden");
  document.getElementById("upload-pass").value = "";
  document.getElementById("upload-error").classList.add("hidden");
}

function closeUploadModal() {
  document.getElementById("upload-modal").classList.add("hidden");
}

function verifyUploadPass() {
  const pass = document.getElementById("upload-pass").value;
  if (pass === UPLOAD_PASS) {
    closeUploadModal();
    document.getElementById("file-upload-area").classList.remove("hidden");
    document.getElementById("file-input").value = "";
    document.getElementById("upload-success").classList.add("hidden");
  } else {
    document.getElementById("upload-error").classList.remove("hidden");
  }
}

function closeFileArea() {
  document.getElementById("file-upload-area").classList.add("hidden");
  renderDocList(currentFilter);
  document.getElementById("download-section").classList.remove("hidden");
}

// ---- FILE UPLOAD ----
function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const docs = getDocs();
    const type = getFileType(file.name);
    docs.push({
      id: Date.now(),
      name: file.name,
      type: type,
      data: e.target.result,
      date: new Date().toLocaleDateString("en-GB")
    });
    saveDocs(docs);

    const msg = document.getElementById("upload-success");
    msg.textContent = `"${file.name}" uploaded successfully.`;
    msg.classList.remove("hidden");
    document.getElementById("file-input").value = "";
  };
  reader.readAsDataURL(file);
}

function getFileType(name) {
  const ext = name.split(".").pop().toLowerCase();
  if (ext === "pdf") return "pdf";
  if (["xlsx","xls","csv"].includes(ext)) return "excel";
  if (["doc","docx"].includes(ext)) return "word";
  return "other";
}

// ---- STORAGE ----
function getDocs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch { return []; }
}

function saveDocs(docs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
}

// ---- DOWNLOAD SECTION ----
let currentFilter = "all";

function openDownloadSection() {
  currentFilter = "all";
  document.getElementById("download-section").classList.remove("hidden");
  renderDocList("all");
  document.getElementById("download-section").scrollIntoView({ behavior: "smooth" });
}

function filterDocs(type, btn) {
  currentFilter = type;
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderDocList(type);
}

function renderDocList(type) {
  const list = document.getElementById("doc-list");
  if (!list) return;

  let docs = getDocs();
  if (type !== "all") docs = docs.filter(d => d.type === type);

  // Sort A to Z by name
  docs.sort((a, b) => a.name.localeCompare(b.name));

  if (docs.length === 0) {
    list.innerHTML = `<p style="color:#aac4e0;font-size:14px;padding:10px 0;">No documents found.</p>`;
    return;
  }

  list.innerHTML = docs.map(doc => `
    <div class="doc-item">
      <div class="doc-item-left">
        <span class="doc-type-icon ${doc.type}-icon">${typeIcon(doc.type)}</span>
        <div>
          <div class="doc-name">${escHtml(doc.name)}</div>
          <div class="doc-date">Uploaded: ${doc.date}</div>
        </div>
      </div>
      <div class="doc-actions">
        <button class="view-btn" onclick="viewDoc(${doc.id})"><i class="fa-solid fa-eye"></i> View</button>
        <button onclick="downloadDoc(${doc.id})"><i class="fa-solid fa-download"></i> Download</button>
      </div>
    </div>
  `).join("");
}

function typeIcon(type) {
  if (type === "pdf")   return '<i class="fa-solid fa-file-pdf"></i>';
  if (type === "excel") return '<i class="fa-solid fa-file-excel"></i>';
  if (type === "word")  return '<i class="fa-solid fa-file-word"></i>';
  return '<i class="fa-solid fa-file"></i>';
}

function escHtml(str) {
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

// ---- VIEW ----
let currentViewId = null;

function viewDoc(id) {
  const doc = getDocs().find(d => d.id === id);
  if (!doc) return;
  currentViewId = id;

  document.getElementById("view-title").textContent = doc.name;
  const content = document.getElementById("view-content");

  if (doc.type === "pdf") {
    content.innerHTML = `<iframe src="${doc.data}" style="width:100%;height:360px;border:none;border-radius:6px;"></iframe>`;
  } else {
    content.innerHTML = `<p style="color:#aac4e0;padding:20px;text-align:center;">
      <i class="fa-solid fa-file" style="font-size:40px;display:block;margin-bottom:12px;"></i>
      Preview not available for this file type.<br/>Click Download to open it.
    </p>`;
  }

  document.getElementById("view-modal").classList.remove("hidden");
}

function closeViewModal() {
  document.getElementById("view-modal").classList.add("hidden");
  currentViewId = null;
}

function downloadCurrentDoc() {
  if (currentViewId) downloadDoc(currentViewId);
}

// ---- DOWNLOAD ----
function downloadDoc(id) {
  const doc = getDocs().find(d => d.id === id);
  if (!doc) return;
  const a = document.createElement("a");
  a.href = doc.data;
  a.download = doc.name;
  a.click();
}
