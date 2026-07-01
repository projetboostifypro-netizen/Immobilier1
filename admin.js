// Admin authentication
const ADMIN_CODE = "BANANDI1832008";
const ADMIN_SESSION_KEY = "banandi_admin_session";

function checkAdminAuth() {
  const session = localStorage.getItem(ADMIN_SESSION_KEY);
  return session === ADMIN_CODE;
}

function showAdminContent() {
  document.getElementById("admin-login").style.display = "none";
  document.getElementById("admin-content").style.display = "block";
}

function hideAdminContent() {
  document.getElementById("admin-login").style.display = "block";
  document.getElementById("admin-content").style.display = "none";
}

// Initialize authentication on page load
if (checkAdminAuth()) {
  showAdminContent();
} else {
  hideAdminContent();
  const loginForm = document.getElementById("admin-login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = document.getElementById("admin-code").value;
      if (code === ADMIN_CODE) {
        localStorage.setItem(ADMIN_SESSION_KEY, ADMIN_CODE);
        showAdminContent();
      } else {
        alert("Code d'acces incorrect");
        document.getElementById("admin-code").value = "";
      }
    });
  }
}

const requestsContainer = document.getElementById("admin-requests");
const statusFilter = document.getElementById("status-filter");
const priceSettingsForm = document.getElementById("price-settings-form");
const pendingCount = document.getElementById("pending-count");
const approvedCount = document.getElementById("approved-count");
const rejectedCount = document.getElementById("rejected-count");

function formatPrice(price) {
  return new Intl.NumberFormat("fr-FR").format(Number(price || 0)) + " FCFA";
}

async function setRequestStatus(id, status) {
  try {
    await window.BanandiDB.updateRequestStatus(id, status);
    await renderDashboard();
  } catch (error) {
    console.error(error);
    alert("Impossible de modifier le statut de cette demande.");
  }
}

async function deleteRequest(id) {
  try {
    await window.BanandiDB.deleteRequest(id);
    await renderDashboard();
  } catch (error) {
    console.error(error);
    alert("Impossible de supprimer cette demande.");
  }
}

function renderStats(requests) {
  pendingCount.textContent = requests.filter((request) => request.status === "pending").length;
  approvedCount.textContent = requests.filter((request) => request.status === "approved").length;
  rejectedCount.textContent = requests.filter((request) => request.status === "rejected").length;
}

function createDetail(label, value) {
  const item = document.createElement("div");
  const strong = document.createElement("strong");
  const span = document.createElement("span");
  strong.textContent = label;
  span.textContent = value || "-";
  item.append(strong, span);
  return item;
}

function renderRequests(requests) {
  requestsContainer.innerHTML = "";

  const selectedStatus = statusFilter.value;
  const visibleRequests = selectedStatus === "all"
    ? requests
    : requests.filter((request) => request.status === selectedStatus);

  if (!visibleRequests.length) {
    requestsContainer.innerHTML = '<div class="empty-state">Aucune demande pour ce filtre.</div>';
    return;
  }

  visibleRequests.forEach((request) => {
    const card = document.createElement("article");
    card.className = `admin-request-card status-${request.status}`;

    const header = document.createElement("div");
    header.className = "admin-request-header";

    const titleBlock = document.createElement("div");
    const title = document.createElement("h3");
    const meta = document.createElement("p");
    title.textContent = request.title;
    meta.textContent = `${request.type} - ${formatPrice(request.price)} - Publication ${formatPrice(request.publicationPrice)}`;
    titleBlock.append(title, meta);

    const status = document.createElement("span");
    status.className = "request-status";
    status.textContent = request.status === "pending" ? "En attente" : request.status === "approved" ? "Validee" : "Refusee";
    header.append(titleBlock, status);

    const details = document.createElement("div");
    details.className = "request-details";
    details.append(
      createDetail("Proprietaire", request.ownerName),
      createDetail("Telephone", request.phone),
      createDetail("Adresse", request.address),
      createDetail("Pieces", request.rooms || "Non precise"),
      createDetail("Surface", request.surface ? `${request.surface} m2` : "Non precise"),
      createDetail("Images", request.imageNames?.length ? request.imageNames.join(", ") : "Aucune")
    );

    const description = document.createElement("p");
    description.className = "request-description";
    description.textContent = request.description;

    const actions = document.createElement("div");
    actions.className = "admin-actions";

    const approveButton = document.createElement("button");
    approveButton.type = "button";
    approveButton.textContent = "Valider";
    approveButton.addEventListener("click", () => setRequestStatus(request.id, "approved"));

    const rejectButton = document.createElement("button");
    rejectButton.type = "button";
    rejectButton.className = "secondary-admin-button";
    rejectButton.textContent = "Refuser";
    rejectButton.addEventListener("click", () => setRequestStatus(request.id, "rejected"));

    const pendingButton = document.createElement("button");
    pendingButton.type = "button";
    pendingButton.className = "secondary-admin-button";
    pendingButton.textContent = "Remettre en attente";
    pendingButton.addEventListener("click", () => setRequestStatus(request.id, "pending"));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "danger-admin-button";
    deleteButton.textContent = "Supprimer";
    deleteButton.addEventListener("click", () => deleteRequest(request.id));

    actions.append(approveButton, rejectButton, pendingButton, deleteButton);
    card.append(header, details, description, actions);
    requestsContainer.appendChild(card);
  });
}

function fillSettingsForm(settings) {
  Object.entries(settings.publicationPrices).forEach(([type, price]) => {
    priceSettingsForm.elements[type].value = price;
  });
  priceSettingsForm.elements.unlockPrice.value = settings.unlockPrice;
}

async function renderDashboard() {
  try {
    const [requests, settings] = await Promise.all([
      window.BanandiDB.getRequests(),
      window.BanandiDB.getSettings()
    ]);
    renderStats(requests);
    renderRequests(requests);
    fillSettingsForm(settings);
  } catch (error) {
    console.error(error);
    requestsContainer.innerHTML = '<div class="empty-state">Erreur de chargement des donnees Supabase.</div>';
  }
}

statusFilter.addEventListener("change", renderDashboard);

priceSettingsForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const settings = {
    publicationPrices: {
      Maison: Number(priceSettingsForm.elements.Maison.value),
      Appartement: Number(priceSettingsForm.elements.Appartement.value),
      Bureau: Number(priceSettingsForm.elements.Bureau.value),
      Villa: Number(priceSettingsForm.elements.Villa.value),
      Terrain: Number(priceSettingsForm.elements.Terrain.value)
    },
    unlockPrice: Number(priceSettingsForm.elements.unlockPrice.value)
  };

  try {
    await window.BanandiDB.saveSettings(settings);
    alert("Les tarifs ont ete enregistres.");
    await renderDashboard();
  } catch (error) {
    console.error(error);
    alert("Impossible d'enregistrer les tarifs.");
  }
});

renderDashboard();
