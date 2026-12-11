import { useEffect, useState } from "react";
import { loadCatalog } from "./loadCatalog";
import {
  loadUserCatalog,
  mergeCatalogEntries,
  saveUserCatalog,
} from "./userCatalog";

export function useCatalog() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;

    async function getCatalog() {
      let savedItems = [];
      let storageError = "";

      try {
        savedItems = loadUserCatalog();
      } catch (loadError) {
        storageError =
          loadError instanceof Error
            ? loadError.message
            : "Saved catalog items could not be restored.";
        setError(storageError);
      }

      try {
        const data = await loadCatalog();
        if (!isCurrent) return;

        setProducts((current) => {
          const currentUserItems = Array.isArray(current)
            ? current.filter((item) => item.userAdded)
            : [];
          return mergeCatalogEntries(
            currentUserItems,
            [...savedItems].reverse(),
            data
          );
        });

        if (!storageError) setError("");
      } catch (loadError) {
        if (!isCurrent) return;
        const catalogError =
          loadError instanceof Error
            ? loadError.message
            : "The show catalog could not be loaded.";
        setError(
          storageError ? `${storageError} ${catalogError}` : catalogError
        );
        setProducts((current) => {
          const currentUserItems = Array.isArray(current)
            ? current.filter((item) => item.userAdded)
            : [];
          const savedCatalog = mergeCatalogEntries(
            currentUserItems,
            [...savedItems].reverse()
          );
          return savedCatalog.length ? savedCatalog : current;
        });
      }
    }

    void getCatalog();

    return () => {
      isCurrent = false;
    };
  }, []);

  function addCatalogItem(item) {
    try {
      const savedItems = loadUserCatalog();
      saveUserCatalog([...savedItems, item]);
    } catch (saveError) {
      const message =
        saveError instanceof Error
          ? saveError.message
          : "The new item could not be saved in browser storage.";
      setError(message);
      return { ok: false, error: message };
    }

    setProducts((current) =>
      mergeCatalogEntries([item], Array.isArray(current) ? current : [])
    );
    return { ok: true };
  }

  return { products, setProducts, error, setError, addCatalogItem };
}