const grid = document.getElementById("property-grid");
const resultCount = document.getElementById("result-count");
const searchForm = document.getElementById("search-form");
const typeFilter = document.getElementById("type-filter");
const budgetFilter = document.getElementById("budget-filter");
const resetFilters = document.getElementById("reset-filters");
const favorites = new Set();
const SETTINGS_KEY = "banandiImmobilierSettings";

const defaultSettings = {
  publicationPrices: {
    Maison: 500,
    Appartement: 2500,
    Bureau: 3000,
    Villa: 10000,
    Terrain: 10000
  },
  unlockPrice: 1000
};

let allProperties = [];

function getSettings() {
  const savedSettings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
  return {
    publicationPrices: {
      ...defaultSettings.publicationPrices,
      ...(savedSettings?.publicationPrices || {})
    },
    unlockPrice: savedSettings?.unlockPrice || defaultSettings.unlockPrice
  };
}

function mapRequestToProperty(request) {
  return {
    title: request.title,
    location: request.address,
    type: request.type,
    price: Number(request.price || 0),
    rooms: Number(request.rooms || 0),
    surface: Number(request.surface || 0),
    status: "Valide admin",
    lockedInfo: `Contact ${request.ownerName}, numero ${request.phone}, adresse exacte et details de visite`,
    image: request.imageUrls?.[0] || ""
  };
}

async function getApprovedProperties() {
  try {
    const requests = await window.BanandiDB.getRequests();
    return requests.filter((request) => request.status === "approved").map(mapRequestToProperty);
  } catch (error) {
    console.error(error);
    return [];
  }
}

function formatPrice(price) {
  return new Intl.NumberFormat("fr-FR").format(price) + " FCFA";
}

function renderProperties(items) {
  grid.innerHTML = "";
  resultCount.textContent = `${items.length} bien${items.length > 1 ? "s" : ""} trouve${items.length > 1 ? "s" : ""}`;

  if (!items.length) {
    grid.innerHTML = `<article class="property-card"><div class="property-content"><h3>Aucun bien trouve</h3><p>Les annonces apparaissent ici une fois qu'elles sont validees dans Supabase.</p></div></article>`;
    return;
  }

  items.forEach((property) => {
    const card = document.createElement("article");
    card.className = "property-card";

    const image = document.createElement("div");
    image.className = "property-image";
    if (property.image) {
      image.style.backgroundImage = `url("${property.image}")`;
    } else {
      image.classList.add("property-image-placeholder");
    }

    const badge = document.createElement("span");
    badge.className = "property-badge";
    badge.textContent = property.status;

    const favorite = document.createElement("button");
    favorite.className = "favorite";
    favorite.type = "button";
    favorite.textContent = favorites.has(property.title) ? "★" : "☆";
    favorite.setAttribute("aria-label", "Ajouter aux favoris");
    favorite.classList.toggle("is-active", favorites.has(property.title));
    favorite.addEventListener("click", () => {
      if (favorites.has(property.title)) {
        favorites.delete(property.title);
      } else {
        favorites.add(property.title);
      }
      saveFavorites();
      renderProperties(getFilteredProperties());
    });

    image.append(badge, favorite);

    const content = document.createElement("div");
    content.className = "property-content";
    const price = document.createElement("span");
    price.className = "price";
    price.textContent = formatPrice(property.price);

    const title = document.createElement("h3");
    title.textContent = property.title;

    const meta = document.createElement("div");
    meta.className = "property-meta";
    [property.type, `${property.rooms || "Terrain"} pieces`, `${property.surface} m2`].forEach((value) => {
      const item = document.createElement("span");
      item.textContent = value;
      meta.appendChild(item);
    });

    const locked = document.createElement("div");
    locked.className = "locked-info";

    const lockIcon = document.createElement("span");
    lockIcon.className = "lock-icon";
    lockIcon.textContent = "Infos";

    const lockedText = document.createElement("div");
    const lockedTitle = document.createElement("strong");
    lockedTitle.textContent = "Informations verrouillees";
    const lockedDescription = document.createElement("p");
    lockedDescription.textContent = "Contact du proprietaire, adresse exacte et details de visite";
    lockedText.append(lockedTitle, lockedDescription);
    locked.append(lockIcon, lockedText);

    const unlockButton = document.createElement("button");
    unlockButton.className = "unlock-button";
    unlockButton.type = "button";
    unlockButton.textContent = `Debloquer les infos - ${formatPrice(getSettings().unlockPrice)}`;
    unlockButton.addEventListener("click", () => {
      alert(`Le systeme de paiement sera ajoute ensuite. Montant de deblocage : ${formatPrice(getSettings().unlockPrice)}.`);
    });

    content.append(price, title, meta, locked, unlockButton);

    card.append(image, content);
    grid.appendChild(card);
  });
}

function loadFavorites() {
  try {
    const raw = localStorage.getItem('banandiFavorites');
    if (raw) {
      const arr = JSON.parse(raw);
      arr.forEach((t) => favorites.add(t));
    }
  } catch (e) {
    console.error('Failed to load favorites', e);
  }
}

function saveFavorites() {
  try {
    localStorage.setItem('banandiFavorites', JSON.stringify([...favorites]));
  } catch (e) {
    console.error('Failed to save favorites', e);
  }
}

function getFilteredProperties() {
  const type = typeFilter.value;
  const budget = budgetFilter.value;

  return allProperties.filter((property) => {
    const matchesType = type === "all" || property.type === type;
    const matchesBudget = budget === "all" || property.price <= Number(budget);
    return matchesType && matchesBudget;
  });
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderProperties(getFilteredProperties());
  document.getElementById("biens").scrollIntoView({ behavior: "smooth", block: "start" });
});

resetFilters.addEventListener("click", () => {
  typeFilter.value = "all";
  budgetFilter.value = "all";
  renderProperties(getFilteredProperties());
});

async function loadProperties() {
  allProperties = await getApprovedProperties();
  renderProperties(getFilteredProperties());
}

// Load persisted favorites first so UI renders with correct state
loadFavorites();
renderProperties([]);
loadProperties();
