 export async function loadCatalog() {
  const response = await fetch("https://api.tvmaze.com/shows?page=0");

  if (!response.ok) {
    throw new Error("Failed to load shows from TVMaze");
  }

  const shows = await response.json();

  if (!Array.isArray(shows)) {
    throw new Error("Invalid data received from TVMaze");
  }

  return shows.slice(0, 100).map((show) => ({
    id: show.id,
    type: "show",
    title: show.name,
    year: show.premiered ? show.premiered.slice(0, 4) : "Unknown",
    genres: show.genres || [],
    rating: show.rating?.average ?? 0,
    image: show.image?.medium || "",
    imageLarge: show.image?.original || show.image?.medium || "",
    summary: show.summary
      ? new DOMParser().parseFromString(show.summary, "text/html").body.textContent
      : "",
    runtime: show.averageRuntime
      ? `${show.averageRuntime} min`
      : show.runtime
        ? `${show.runtime} min`
        : "Unknown",
    status: show.status || "Unknown",
    language: show.language || "Unknown",
  }));
}