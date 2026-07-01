(function () {
  const SETTINGS_KEY = "banandiImmobilierSettings";
  const REQUESTS_KEY = "banandiImmobilierPublicationRequests";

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

  function isConfigured() {
    const config = window.BANANDI_SUPABASE || {};
    return Boolean(
      window.supabase &&
      config.url &&
      config.anonKey &&
      !config.url.includes("COLLE_ICI") &&
      !config.anonKey.includes("COLLE_ICI")
    );
  }

  const client = isConfigured()
    ? window.supabase.createClient(window.BANANDI_SUPABASE.url, window.BANANDI_SUPABASE.anonKey)
    : null;

  function getLocalSettings() {
    const savedSettings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    return {
      publicationPrices: {
        ...defaultSettings.publicationPrices,
        ...(savedSettings?.publicationPrices || {})
      },
      unlockPrice: savedSettings?.unlockPrice || defaultSettings.unlockPrice
    };
  }

  function saveLocalSettings(settings) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  function mapRequestFromSupabase(row) {
    return {
      id: row.id,
      status: row.status,
      createdAt: row.created_at,
      reviewedAt: row.reviewed_at,
      ownerName: row.owner_name,
      phone: row.phone,
      title: row.title,
      type: row.property_type,
      price: Number(row.price || 0),
      address: row.address,
      rooms: row.rooms ?? "",
      surface: row.surface ?? "",
      description: row.description,
      imageNames: row.image_names || [],
      imageUrls: row.image_urls || [],
      publicationPrice: Number(row.publication_price || 0)
    };
  }

  function mapRequestToSupabase(request) {
    return {
      status: request.status || "pending",
      owner_name: request.ownerName,
      phone: request.phone,
      title: request.title,
      property_type: request.type,
      price: request.price,
      address: request.address,
      rooms: request.rooms ? Number(request.rooms) : null,
      surface: request.surface ? Number(request.surface) : null,
      description: request.description,
      image_names: request.imageNames || [],
      image_urls: request.imageUrls || [],
      publication_price: request.publicationPrice || 0
    };
  }

  async function getSettings() {
    if (!client) return getLocalSettings();

    const { data, error } = await client
      .from("platform_settings")
      .select("publication_prices, unlock_price")
      .eq("id", 1)
      .single();

    if (error || !data) {
      console.warn("Supabase settings fallback:", error?.message);
      return getLocalSettings();
    }

    return {
      publicationPrices: {
        ...defaultSettings.publicationPrices,
        ...(data.publication_prices || {})
      },
      unlockPrice: Number(data.unlock_price || defaultSettings.unlockPrice)
    };
  }

  async function saveSettings(settings) {
    if (!client) {
      saveLocalSettings(settings);
      return;
    }

    const { error } = await client
      .from("platform_settings")
      .update({
        publication_prices: settings.publicationPrices,
        unlock_price: settings.unlockPrice
      })
      .eq("id", 1);

    if (error) throw error;
  }

  async function getRequests() {
    if (!client) {
      return JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]");
    }

    const { data, error } = await client
      .from("publication_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data.map(mapRequestFromSupabase);
  }

  async function uploadImages(files) {
    if (!files?.length) return [];
    if (!client) return [];

    const bucket = "publication_images";
    const folder = `publication_images/${Date.now()}`;
    const promises = [...files].map(async (file) => {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `${folder}/${safeName}`;

      const { error: uploadError } = await client.storage
        .from(bucket)
        .upload(filePath, file, { cacheControl: "3600", upsert: false });

      if (uploadError) {
        throw uploadError;
      }

      const { data, error: urlError } = client.storage.from(bucket).getPublicUrl(filePath);
      if (urlError) {
        throw urlError;
      }
      return data.publicUrl;
    });

    return Promise.all(promises);
  }

  async function createRequest(request) {
    if (!client) {
      const requests = JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]");
      requests.unshift(request);
      localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
      return request;
    }

    const { data, error } = await client
      .from("publication_requests")
      .insert(mapRequestToSupabase(request))
      .select()
      .single();

    if (error) throw error;
    return mapRequestFromSupabase(data);
  }

  async function updateRequestStatus(id, status) {
    if (!client) {
      const requests = JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]").map((request) => {
        if (request.id !== id) return request;
        return { ...request, status, reviewedAt: new Date().toISOString() };
      });
      localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
      return;
    }

    const { error } = await client
      .from("publication_requests")
      .update({
        status,
        reviewed_at: new Date().toISOString()
      })
      .eq("id", id);

    if (error) throw error;
  }

  async function deleteRequest(id) {
    if (!client) {
      const requests = JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]")
        .filter((request) => request.id !== id);
      localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
      return;
    }

    const { error } = await client
      .from("publication_requests")
      .delete()
      .eq("id", id);

    if (error) throw error;
  }

  window.BanandiDB = {
    isSupabaseConnected: Boolean(client),
    defaultSettings,
    getSettings,
    saveSettings,
    getRequests,
    createRequest,
    uploadImages,
    updateRequestStatus,
    deleteRequest
  };
})();
