const genreOrder = [
  "Comedy", "Romance", "Drama", "Horror", "Thriller",
  "Action", "Science-Fiction", "Family", "Anime", "Fantasy",
  "Crime", "Medical", "Mystery", "Adventure", "Supernatural",
  "Music", "Western", "Espionage", "Legal", "History",
];

export function CategoryStats({ movies, selectedGenre, onSelect }) {
  const counts = {};

  if (Array.isArray(movies)) {
    movies.forEach((movie) => {
      movie.genres.forEach((genre) => {
        counts[genre] = (counts[genre] || 0) + 1;
      });
    });
  }

  const genres = [
    ...genreOrder.filter((genre) => counts[genre]),
    ...Object.keys(counts).filter((genre) => !genreOrder.includes(genre)),
  ];

  return (
    <div className="genre-stats">
      {genres.map((genre) => (
        <button
          type="button"
          className={`genre-chip ${selectedGenre === genre ? "is-on" : ""}`}
          key={genre}
          onClick={() => onSelect(genre)}
          aria-pressed={selectedGenre === genre}
        >
          {genre} <strong>{counts[genre]}</strong>
        </button>
      ))}
    </div>
  );
}