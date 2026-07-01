const publishForm = document.getElementById("publish-form");
const imageInput = document.getElementById("house-images");
const uploadPreview = document.getElementById("upload-preview");
const typeSelect = publishForm.elements.type;
const selectedPublicationPrice = document.getElementById("selected-publication-price");
const paymentAmount = document.getElementById("payment-amount");

let currentSettings = window.BanandiDB.defaultSettings;

function formatPrice(price) {
  return new Intl.NumberFormat("fr-FR").format(price) + " FCFA";
}

function updatePublicationPrice() {
  const selectedType = typeSelect.value;
  const price = currentSettings.publicationPrices[selectedType];

  if (!price) {
    selectedPublicationPrice.textContent = "Choisir un type";
    paymentAmount.textContent = "Montant a payer : choisissez un type de bien";
    return;
  }

  const formattedPrice = formatPrice(price);
  selectedPublicationPrice.textContent = formattedPrice;
  paymentAmount.textContent = `Montant a payer : ${formattedPrice}`;
}

function refreshTypeOptionLabels() {
  const prices = currentSettings.publicationPrices;
  [...typeSelect.options].forEach((option) => {
    if (!option.value || !prices[option.value]) return;
    option.textContent = `${option.value} - ${formatPrice(prices[option.value])}`;
  });
}

function getImageNames() {
  return [...imageInput.files].map((file) => file.name);
}

async function loadSettings() {
  currentSettings = await window.BanandiDB.getSettings();
  refreshTypeOptionLabels();
  updatePublicationPrice();
}

typeSelect.addEventListener("change", updatePublicationPrice);

imageInput.addEventListener("change", () => {
  uploadPreview.innerHTML = "";

  if (!imageInput.files.length) {
    const empty = document.createElement("span");
    empty.textContent = "Aucune image selectionnee";
    uploadPreview.appendChild(empty);
    return;
  }

  getImageNames().forEach((fileName) => {
    const item = document.createElement("div");
    item.className = "upload-item";
    item.textContent = fileName;
    uploadPreview.appendChild(item);
  });
});

publishForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const selectedType = typeSelect.value;
  const publicationPrice = currentSettings.publicationPrices[selectedType];

  const request = {
    id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    status: "pending",
    createdAt: new Date().toISOString(),
    ownerName: publishForm.elements.ownerName.value.trim(),
    phone: publishForm.elements.phone.value.trim(),
    title: publishForm.elements.title.value.trim(),
    type: selectedType,
    price: Number(publishForm.elements.price.value || 0),
    address: publishForm.elements.address.value.trim(),
    rooms: publishForm.elements.rooms.value,
    surface: publishForm.elements.surface.value,
    description: publishForm.elements.description.value.trim(),
    imageNames: getImageNames(),
    imageUrls: [],
    publicationPrice
  };

  try {
    let imageUrls = [];
    if (imageInput.files.length && window.BanandiDB.uploadImages) {
      imageUrls = await window.BanandiDB.uploadImages(imageInput.files);
    }
    request.imageUrls = imageUrls;
    await window.BanandiDB.createRequest(request);
    alert(`Votre demande a ete envoyee a l'admin. Montant de publication : ${formatPrice(publicationPrice)}.`);
    publishForm.reset();
    updatePublicationPrice();
    uploadPreview.innerHTML = "<span>Aucune image selectionnee</span>";
  } catch (error) {
    console.error(error);
    alert("Erreur pendant l'envoi de la demande. Verifiez la configuration Supabase.");
  }
});

loadSettings();
