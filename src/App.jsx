 import { useState } from "react";
import { AppShell } from "./components/AppShell";
import { CatalogTable } from "./components/CatalogTable";
import { CatalogToolbar } from "./components/CatalogToolbar";
import { CategoryStats } from "./components/CategoryStats";
import { ChatSection } from "./components/ChatSection";
import { EditDialog } from "./components/EditDialog";
import { ErrorNote } from "./components/ErrorNote";
import { MovieDetail } from "./components/MovieDetail";
import { MovieForm } from "./components/MovieForm";
import { PaginationBar } from "./components/PaginationBar";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { StaticPreview } from "./components/StaticPreview";
import { useCatalog } from "./state/useCatalog";
import { usePaging } from "./state/usePaging";
import { useSort } from "./state/useSort";

export default function App() {
  const { products, setProducts, error, setError, addCatalogItem } = useCatalog();
  const { sorted, key, choose } = useSort(products);

  const [editing, setEditing] = useState(null);
  const [openMovie, setOpenMovie] = useState(null);
  const [selectedGenre, setSelectedGenre] = useState(null);

  const filtered = selectedGenre
    ? sorted.filter((movie) => movie.genres.includes(selectedGenre))
    : sorted;

  const { page, setPage, pageCount, rows } = usePaging(filtered);

  const loaded = Array.isArray(products);

  function handleAddCatalogItem(item) {
    const result = addCatalogItem(item);
    if (result.ok) {
      setSelectedGenre(null);
      setPage(1);
    }
    return result;
  }

  return (
    <AppShell>
      <SiteHeader />

      <main className="page">
        <section className="intro">
          <p className="eyebrow">Integration lab</p>
          <h1>One hundred shows, ten per page.</h1>
          <p className="lede">
            The table below is static. Load the free show API, then page it,
            sort it, and open a show for the full poster and description.
          </p>
        </section>

        <ErrorNote message={error} />

        <MovieDetail
          movie={openMovie}
          onClose={() => setOpenMovie(null)}
        />

        {loaded ? null : (
          <StaticPreview
            onEdit={setEditing}
            onOpen={setOpenMovie}
          />
        )}

        <section className="live">
          <div className="live-head">
            <h2>
              {loaded
                ? "Live shows"
                : "Live shows wait for the request"}
            </h2>

            <CatalogToolbar
              sortKey={key}
              onChoose={choose}
            />
          </div>

          <CategoryStats
            movies={sorted}
            selectedGenre={selectedGenre}
            onSelect={(genre) => {
              setSelectedGenre((current) =>
                current === genre ? null : genre
              );
              setPage(1);
            }}
          />

          <CatalogTable
            rows={loaded ? rows : []}
            onEdit={setEditing}
            onOpen={setOpenMovie}
          />

          <PaginationBar
            page={page}
            pageCount={pageCount}
            onPage={setPage}
          />
        </section>

        <MovieForm onAdd={handleAddCatalogItem} />

        <ChatSection catalog={loaded ? products : []} />
      </main>

      <SiteFooter />

      <EditDialog
        movie={editing}
        onClose={() => setEditing(null)}
        setMovies={setProducts}
        setError={setError}
      />
    </AppShell>
  );
}