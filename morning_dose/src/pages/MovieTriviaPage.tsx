import { useState } from 'react'
import type { FormEvent } from 'react'
import type { MovieTriviaQuestion } from '../types'

function normalizeTitle(title: string): string {
  return title.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
}

export default function MovieTriviaPage({ data }: { data: MovieTriviaQuestion }) {
  const [guess, setGuess] = useState('')
  const [correct, setCorrect] = useState<boolean | null>(null)

  const submitGuess = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!guess.trim() || correct !== null) return
    setCorrect(normalizeTitle(guess) === normalizeTitle(data.movie))
  }

  const date = new Date(`${data.date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="movie-trivia">
      <p className="muted small">{date} · Name the movie from this original clue.</p>
      <p className="movie-trivia-clue">{data.clue}</p>
      <form onSubmit={submitGuess}>
        <label htmlFor="movie-trivia-guess">Movie title</label>
        <input
          id="movie-trivia-guess"
          autoComplete="off"
          value={guess}
          onChange={(event) => setGuess(event.target.value)}
          disabled={correct !== null}
          required
        />
        <button className="button secondary small-btn" type="submit" disabled={correct !== null}>
          Check answer
        </button>
      </form>
      {correct !== null && (
        <p className={`movie-trivia-result ${correct ? 'correct' : 'incorrect'}`} role={correct ? 'status' : 'alert'}>
          {correct ? 'Correct!' : 'Not quite.'} The answer is {data.movie}.
        </p>
      )}
    </div>
  )
}
