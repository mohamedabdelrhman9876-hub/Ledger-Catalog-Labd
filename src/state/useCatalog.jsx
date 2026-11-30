 import { useEffect, useState } from "react";
import { loadCatalog } from "./loadCatalog";

export function useCatalog() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function getCatalog() {
      try {
        const data = await loadCatalog();

        console.log("API data received:", data.length);
        console.log("First show:", data[0]);

        setProducts(data);
      } catch (err) {
        setError(err.message);
      }
    }

    getCatalog();
  }, []);

  return { products, setProducts, error, setError };
}