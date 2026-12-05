import { MOVIE_TRIVIA } from '../data/movieTrivia'
import type { MovieTriviaQuestion } from '../types'

export async function fetchMovieTrivia(): Promise<MovieTriviaQuestion> {
  const now = new Date()
  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
  const dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000)
  const prompt = MOVIE_TRIVIA[dayNumber % MOVIE_TRIVIA.length]

  if (!prompt) throw new Error('No movie trivia prompts are available.')

  return { clue: prompt.clue, movie: prompt.movie, date }
}
