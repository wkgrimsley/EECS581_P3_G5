// A local fortune for each calendar day. No API or account is needed.
const FORTUNES = [
  'A tiny victory awaits. Yes, checking one thing off counts.',
  'Your next brilliant idea may arrive at a very inconvenient time.',
  'Today favors bold moves and a second cup of coffee.',
  'A mysterious force will guide you toward the snack drawer.',
  'Something you thought was complicated may be simpler than it looks.',
  'The universe recommends fewer tabs and more adventures.',
  'An unexpected detour may become the best part of your day.',
  'A small act of kindness may have a surprisingly large effect.',
  'Your future self appreciates whatever you do in the next five minutes.',
  'Today is a good day to ask the question you have been avoiding.',
  'A very ordinary moment may turn out to be memorable.',
  'Beware of the phrase: just one more episode.',
  'Your curiosity is a better compass than your to-do list.',
  'A good idea is worth writing down before it escapes.',
  'The stars suggest taking the scenic route, at least metaphorically.',
  'You may discover that the hard part was getting started.',
  'An old favorite may surprise you in a new way.',
  'Your luck increases when you remember where you put your keys.',
  'Make room for one pleasant surprise today.',
  'Today, done is a perfectly respectable alternative to perfect.',
  'A conversation may send your day in an unexpected direction.',
  'The egg refuses to predict your Wi-Fi connection.',
  'A small change of scenery might spark a big idea.',
  'Expect at least one plot twist. Bring snacks.',
  'Your best idea today might be the weird one.',
  'A little patience will save you from a very silly mistake.',
  'Today is an excellent day to investigate something pointless and delightful.',
  'The next chapter begins with an ordinary little decision.',
  'Someone might appreciate a message you have been meaning to send.',
  'Good things can happen even when the plan changes.',
  'Fortune favors the person who saves their work before closing the laptop.',
]

export interface DailyFortune {
  date: string
  message: string
}

export function fortuneForDate(now: Date): DailyFortune {
  const year = now.getFullYear()
  const month = now.getMonth()
  const day = now.getDate()
  const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  // Use the local calendar date, not UTC time of day; this avoids DST shifts.
  const dayNumber = Math.floor(Date.UTC(year, month, day) / 86400000)
  const index = ((dayNumber % FORTUNES.length) + FORTUNES.length) % FORTUNES.length
  return { date, message: FORTUNES[index] }
}

export async function loadFortune(): Promise<DailyFortune> {
  return fortuneForDate(new Date())
}
