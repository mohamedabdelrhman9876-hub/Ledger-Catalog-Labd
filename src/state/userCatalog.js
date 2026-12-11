const STORAGE_KEY = "marquee-integration-lab:user-catalog";

function getStorage() {
  if (typeof window === "undefined") {
    throw new Error(
      "Browser storage is unavailable; catalog items cannot be saved."
    );
  }

  try {
    return window.localStorage;
  } catch (error) {
    throw new Error("Browser storage is blocked; catalog items cannot be saved.", {
      cause: error,
    });
  }
}

function isUserCatalogItem(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.id === "string" &&
    item.userAdded === true &&
    (item.type === "movie" || item.type === "show") &&
    typeof item.title === "string" &&
    typeof item.year === "string" &&
    Array.isArray(item.genres) &&
    item.genres.length <= 20 &&
    item.genres.every(
      (genre) => typeof genre === "string" && genre.length <= 80
    ) &&
    typeof item.rating === "number" &&
    Number.isFinite(item.rating) &&
    item.rating >= 0 &&
    item.rating <= 10 &&
    typeof item.image === "string" &&
    typeof item.imageLarge === "string" &&
    typeof item.summary === "string" &&
    typeof item.runtime === "string" &&
    typeof item.status === "string" &&
    typeof item.language === "string"
  );
}

export function loadUserCatalog() {
  let serialized;
  try {
    serialized = getStorage().getItem(STORAGE_KEY);
  } catch (error) {
    throw new Error(
      "Saved catalog items could not be read from browser storage.",
      { cause: error }
    );
  }

  if (!serialized) return [];

  let items;
  try {
    items = JSON.parse(serialized);
  } catch (error) {
    throw new Error(
      "Saved catalog data is unreadable. Your existing catalog was not changed.",
      { cause: error }
    );
  }

  if (!Array.isArray(items) || !items.every(isUserCatalogItem)) {
    throw new Error("Saved catalog data has an invalid format and could not be restored.");
  }

  return items;
}

export function saveUserCatalog(items) {
  try {
    getStorage().setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    throw new Error("The new item could not be saved in browser storage.", {
      cause: error,
    });
  }
}

export function mergeCatalogEntries(...groups) {
  const seen = new Set();
  const merged = [];

  for (const group of groups) {
    for (const item of group) {
      const id = String(item.id);
      if (seen.has(id)) continue;
      seen.add(id);
      merged.push(item);
    }
  }

  return merged;
}
