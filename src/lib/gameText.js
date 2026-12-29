// Every piece of text on the game screen, in both languages.
export const LANGUAGES = [
  { code: 'bs', name: 'Bosanski' },
  { code: 'en', name: 'English' },
]

// Only x2 is applied by the app. The players carry out the others themselves.
export const GAME_TEXT = {
  en: {
    teams: { t1: 'Blue Team', t2: 'Red Team' },
    teamNameLabel: { t1: 'Blue team name', t2: 'Red team name' },
    powerups: {
      swap: { label: 'Swap', hint: 'Swap this question for another one with the same points.' },
      x2: {
        label: '2× pts',
        hint: 'Your next correct answer is worth double. Points are added automatically.',
      },
      x3: { label: '3 tries', hint: 'Your team gets three attempts at this question.' },
      block: {
        label: 'Block',
        hint: 'Stop the other team from using a power-up on this question.',
      },
      ban: {
        label: 'Ban',
        hint: 'Pick a category the other team cannot choose on their next turn.',
      },
      steal: { label: 'Steal', hint: 'Answer the other team’s question and take the points.' },
    },
    timerHint: 'Answer timer',
    noTimer: 'No timer',
    timer: (seconds) => `Timer ${seconds}s`,
    language: 'Language',
    reset: 'Reset game',
    confirmReset: 'Reset scores and the board?',
    loading: 'Loading board…',
    notFound: 'Quiz not found',
    back: 'Back to all quizzes',
    loadError: 'Could not load this quiz',
    noSets: 'This quiz has no playable sets',
    unavailable: (n) => `Sets hidden because they are no longer approved: ${n}`,
    points: (n) => `${n} pts`,
    questionImage: 'Question picture',
    reveal: 'Reveal Answer',
    space: 'Space',
    answer: 'Answer',
    wrong: 'Wrong',
    gameOver: 'Game over',
    tie: "It's a tie!",
    wins: (name) => `${name} wins!`,
    close: 'Close',
    playAgain: 'Play again',
  },
  bs: {
    teams: { t1: 'Plavi tim', t2: 'Crveni tim' },
    teamNameLabel: { t1: 'Ime plavog tima', t2: 'Ime crvenog tima' },
    powerups: {
      swap: { label: 'Zamjena', hint: 'Zamijenite ovo pitanje za drugo s istim brojem bodova.' },
      x2: {
        label: '2× bodovi',
        hint: 'Vaš sljedeći tačan odgovor vrijedi duplo. Bodovi se dodaju automatski.',
      },
      x3: { label: '3 pokušaja', hint: 'Vaš tim ima tri pokušaja za ovo pitanje.' },
      block: { label: 'Blokada', hint: 'Protivnički tim ne može koristiti pomoć na ovom pitanju.' },
      ban: {
        label: 'Zabrana',
        hint: 'Odaberite kategoriju koju protivnički tim ne smije birati u sljedećem potezu.',
      },
      steal: { label: 'Krađa', hint: 'Odgovorite na pitanje protivničkog tima i uzmite bodove.' },
    },
    timerHint: 'Vrijeme za odgovor',
    noTimer: 'Bez tajmera',
    timer: (seconds) => `Tajmer ${seconds}s`,
    language: 'Jezik',
    reset: 'Nova igra',
    confirmReset: 'Poništiti bodove i početi ispočetka?',
    loading: 'Učitavanje table…',
    notFound: 'Kviz nije pronađen',
    back: 'Nazad na sve kvizove',
    loadError: 'Kviz se ne može učitati',
    noSets: 'Ovaj kviz nema dostupnih setova',
    unavailable: (n) => `Broj setova koji su skriveni jer više nisu odobreni: ${n}`,
    points: (n) => `${n} bodova`,
    questionImage: 'Slika uz pitanje',
    reveal: 'Prikaži odgovor',
    space: 'Razmak',
    answer: 'Odgovor',
    wrong: 'Netačno',
    gameOver: 'Kraj igre',
    tie: 'Neriješeno!',
    wins: (name) => `Pobjednik: ${name}!`,
    close: 'Zatvori',
    playAgain: 'Igraj ponovo',
  },
}

// Translates a team name only if the players have not changed it.
export function translateTeamName(name, team, language) {
  const isDefault = Object.values(GAME_TEXT).some((text) => text.teams[team] === name)
  return isDefault ? GAME_TEXT[language].teams[team] : name
}
