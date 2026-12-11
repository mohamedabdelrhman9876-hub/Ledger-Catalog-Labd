import { useEffect, useRef, useState } from "react";
import { Poster } from "./Poster";
import { askClaudeAboutShow } from "../services/aiService";

export function MovieDetail({ movie, onClose }) {
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const requestIdRef = useRef(0);
  const isSendingRef = useRef(false);
  const movieId = movie?.id;

  useEffect(() => {
    requestIdRef.current += 1;
    isSendingRef.current = false;
    setQuestion("");
    setAnswers([]);
    setError("");
    setIsLoading(false);
  }, [movieId]);

  if (!movie) return null;
  const isMovie = movie.type === "movie";
  const details = [
    movie.year,
    movie.runtime,
    movie.status,
    movie.language,
  ].filter(Boolean);

  async function submitShowQuestion(event) {
    event.preventDefault();

    if (isSendingRef.current) return;

    isSendingRef.current = true;
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;
    const submittedQuestion = question.trim();
    setError("");
    setIsLoading(true);

    try {
      const text = await askClaudeAboutShow({
        show: movie,
        userQuestion: submittedQuestion || undefined,
      });

      if (requestId === requestIdRef.current) {
        setAnswers((current) => [
          ...current,
          { question: submittedQuestion, text },
        ]);
        setQuestion("");
      }
    } catch (requestError) {
      if (requestId === requestIdRef.current) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not get information about this item. Please try again."
        );
      }
    } finally {
      if (requestId === requestIdRef.current) {
        isSendingRef.current = false;
        setIsLoading(false);
      }
    }
  }

  return (
    <article className="detail">
      <Poster src={movie.imageLarge || movie.image} title={movie.title} />
      <div>
        <p className="eyebrow">{isMovie ? "Movie" : "TV show"}</p>
        <h2>{movie.title}</h2>
        <p className="quiet">
          {details.join(" · ") || "No additional details"}
        </p>
        <p className="quiet">
          {movie.genres.join(", ") || "No genres"} · Rating {movie.rating}
        </p>
        <p className="full-summary">{movie.summary || "No description was provided."}</p>
        <section className="detail-ai" aria-labelledby="detail-ai-heading">
          <h3 id="detail-ai-heading">
            Ask Claude about this {isMovie ? "movie" : "show"}
          </h3>
          <form onSubmit={submitShowQuestion}>
            <label htmlFor="show-question">Question (optional)</label>
            <input
              id="show-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={`Leave blank for a ${
                isMovie ? "movie" : "show"
              } overview`}
              disabled={isLoading}
            />
            <button className="primary" type="submit" disabled={isLoading}>
              {isLoading ? "Thinking…" : "Ask Claude"}
            </button>
          </form>
          {error && (
            <p className="detail-ai-error" role="alert">
              {error}
            </p>
          )}
          {answers.map((answer, index) => (
            <article
              className="detail-ai-response"
              key={`${index}-${answer.question}`}
              aria-live="polite"
            >
              <p className="quiet">
                {answer.question || `${isMovie ? "Movie" : "Show"} overview`}
              </p>
              <p>{answer.text}</p>
            </article>
          ))}
        </section>
        <button type="button" className="step" onClick={onClose}>
          Close
        </button>
      </div>
    </article>
  );
}
