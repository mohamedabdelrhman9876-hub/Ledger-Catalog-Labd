import { useRef, useState } from "react";

const EMPTY_DRAFT = {
  type: "show",
  title: "",
  year: "",
  genres: "",
  rating: "",
  runtime: "",
  status: "",
  image: "",
  summary: "",
};

function validateDraft(draft) {
  const errors = {};
  const title = draft.title.trim();
  const year = draft.year.trim();
  const rating = draft.rating.trim();
  const genres = draft.genres
    .split(",")
    .map((genre) => genre.trim())
    .filter(Boolean);

  if (!title) {
    errors.title = "Enter a title.";
  } else if (title.length > 200) {
    errors.title = "Titles must be 200 characters or fewer.";
  }

  const numericYear = Number(year);
  if (!/^\d{4}$/.test(year) || numericYear < 1870 || numericYear > 2100) {
    errors.year = "Enter a four-digit year between 1870 and 2100.";
  }

  if (!rating) {
    errors.rating = "Enter a rating from 0 to 10.";
  } else if (
    !Number.isFinite(Number(rating)) ||
    Number(rating) < 0 ||
    Number(rating) > 10
  ) {
    errors.rating = "Rating must be a number from 0 to 10.";
  }

  if (genres.length > 20) {
    errors.genres = "Add no more than 20 genres.";
  } else if (genres.some((genre) => genre.length > 80)) {
    errors.genres = "Each genre must be 80 characters or fewer.";
  }

  const runtime = draft.runtime.trim();
  if (
    runtime &&
    (!/^\d+$/.test(runtime) ||
      Number(runtime) < 1 ||
      Number(runtime) > 1440)
  ) {
    errors.runtime = "Runtime must be a whole number from 1 to 1440 minutes.";
  }

  if (draft.type === "show" && draft.status.trim().length > 100) {
    errors.status = "Status must be 100 characters or fewer.";
  }

  if (draft.summary.trim().length > 10000) {
    errors.summary = "Description must be 10,000 characters or fewer.";
  }

  if (draft.image.trim()) {
    let url;
    try {
      url = new URL(draft.image.trim());
    } catch {
      errors.image = "Enter a valid direct image URL.";
    }

    if (url) {
      const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
      const isYouTube =
        hostname === "youtu.be" ||
        hostname === "youtube.com" ||
        hostname.endsWith(".youtube.com") ||
        hostname === "youtube-nocookie.com";

      if (isYouTube) {
        errors.image = "YouTube links cannot be used as poster images.";
      } else if (!["http:", "https:"].includes(url.protocol)) {
        errors.image = "Use a direct HTTP or HTTPS image URL.";
      }
    }
  }

  return errors;
}

function verifyPosterImage(url) {
  if (!url) return Promise.resolve("");

  return new Promise((resolve) => {
    const image = new Image();
    const timeoutId = window.setTimeout(
      () => finish("The image could not be loaded. Check the URL and try again."),
      10000
    );

    function finish(error = "") {
      window.clearTimeout(timeoutId);
      image.onload = null;
      image.onerror = null;
      resolve(error);
    }

    image.onload = () =>
      finish(
        image.naturalWidth > 0
          ? ""
          : "The URL did not return a usable image."
      );
    image.onerror = () =>
      finish("The image could not be loaded. Check the URL and try again.");
    image.src = url;
  });
}

function createCatalogItem(draft) {
  const image = draft.image.trim();
  const runtime = draft.runtime.trim();

  return {
    id: `user-${
      globalThis.crypto?.randomUUID?.() ??
      `${Date.now()}-${Math.random().toString(36).slice(2)}`
    }`,
    userAdded: true,
    type: draft.type,
    title: draft.title.trim(),
    year: draft.year.trim(),
    genres: draft.genres
      .split(",")
      .map((genre) => genre.trim())
      .filter(Boolean),
    rating: Number(draft.rating),
    image,
    imageLarge: image,
    summary: draft.summary.trim(),
    runtime: runtime ? `${runtime} min` : "",
    status: draft.type === "show" ? draft.status.trim() : "",
    language: "",
  };
}

function FieldError({ id, message }) {
  return message ? (
    <span className="field-error" id={id} role="alert">
      {message}
    </span>
  ) : null;
}

export function MovieForm({ onAdd }) {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  function updateField(event) {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setFeedback({ type: "", message: "" });
  }

  async function addMovie(event) {
    event.preventDefault();
    if (isSubmittingRef.current) return;

    const validationErrors = validateDraft(draft);
    setErrors(validationErrors);
    setFeedback({ type: "", message: "" });

    if (Object.keys(validationErrors).length > 0) return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const posterError = await verifyPosterImage(draft.image.trim());
      if (posterError) {
        setErrors((current) => ({ ...current, image: posterError }));
        return;
      }

      const result = onAdd(createCatalogItem(draft));
      if (!result?.ok) {
        setFeedback({
          type: "error",
          message: result?.error || "This item could not be saved.",
        });
        return;
      }

      setDraft({ ...EMPTY_DRAFT, type: draft.type });
      setErrors({});
      setFeedback({
        type: "success",
        message: `${draft.type === "movie" ? "Movie" : "TV show"} added to your catalog and saved.`,
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "This item could not be added. Please try again.",
      });
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form className="panel" noValidate onSubmit={addMovie}>
      <p className="eyebrow">Add</p>
      <h2>New catalog item</h2>

      <label>
        Content type (required)
        <select
          name="type"
          value={draft.type}
          onChange={updateField}
          required
          aria-required="true"
        >
          <option value="show">TV show</option>
          <option value="movie">Movie</option>
        </select>
      </label>

      <label>
        Title (required)
        <input
          name="title"
          value={draft.title}
          onChange={updateField}
          maxLength={201}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "add-title-error" : undefined}
        />
        <FieldError id="add-title-error" message={errors.title} />
      </label>

      <label>
        Year (required)
        <input
          name="year"
          type="number"
          inputMode="numeric"
          min="1870"
          max="2100"
          step="1"
          value={draft.year}
          onChange={updateField}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.year)}
          aria-describedby={errors.year ? "add-year-error" : undefined}
        />
        <FieldError id="add-year-error" message={errors.year} />
      </label>

      <label>
        Genres (optional)
        <input
          name="genres"
          value={draft.genres}
          onChange={updateField}
          placeholder="Drama, Crime"
          aria-invalid={Boolean(errors.genres)}
          aria-describedby={errors.genres ? "add-genres-error" : "add-genres-help"}
        />
        <span className="field-help" id="add-genres-help">
          Separate genres with commas. Custom genre names are welcome.
        </span>
        <FieldError id="add-genres-error" message={errors.genres} />
      </label>

      <label>
        Rating (required, 0–10)
        <input
          name="rating"
          type="number"
          inputMode="decimal"
          min="0"
          max="10"
          step="any"
          value={draft.rating}
          onChange={updateField}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.rating)}
          aria-describedby={errors.rating ? "add-rating-error" : undefined}
        />
        <FieldError id="add-rating-error" message={errors.rating} />
      </label>

      <label>
        {draft.type === "movie"
          ? "Runtime (minutes, optional)"
          : "Episode runtime (minutes, optional)"}
        <input
          name="runtime"
          type="number"
          inputMode="numeric"
          min="1"
          max="1440"
          step="1"
          value={draft.runtime}
          onChange={updateField}
          aria-invalid={Boolean(errors.runtime)}
          aria-describedby={errors.runtime ? "add-runtime-error" : undefined}
        />
        <FieldError id="add-runtime-error" message={errors.runtime} />
      </label>

      {draft.type === "show" && (
        <label>
          Status (optional)
          <input
            name="status"
            value={draft.status}
            onChange={updateField}
            maxLength={101}
            placeholder="Running, Ended"
            aria-invalid={Boolean(errors.status)}
            aria-describedby={errors.status ? "add-status-error" : undefined}
          />
          <FieldError id="add-status-error" message={errors.status} />
        </label>
      )}

      <label>
        Poster URL (optional)
        <input
          name="image"
          type="url"
          inputMode="url"
          value={draft.image}
          onChange={updateField}
          placeholder="https://example.com/poster.jpg"
          aria-invalid={Boolean(errors.image)}
          aria-describedby={errors.image ? "add-image-error" : "add-image-help"}
        />
        <span className="field-help" id="add-image-help">
          Direct image links; JPG, JPEG, PNG, and WebP are supported. YouTube
          links are not posters.
        </span>
        <FieldError id="add-image-error" message={errors.image} />
      </label>

      <label>
        Description (optional)
        <textarea
          name="summary"
          rows="3"
          value={draft.summary}
          onChange={updateField}
          aria-invalid={Boolean(errors.summary)}
          aria-describedby={errors.summary ? "add-summary-error" : undefined}
        />
        <FieldError id="add-summary-error" message={errors.summary} />
      </label>

      {feedback.message && (
        <p
          className={`form-feedback ${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </p>
      )}

      <button className="primary" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Checking poster…" : "Add to catalog"}
      </button>
    </form>
  );
}
