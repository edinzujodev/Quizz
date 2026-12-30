// Every piece of text on the game screen, in both languages.
export const LANGUAGES = [
  { code: 'bs', name: 'Bosanski' },
  { code: 'en', name: 'English' },
]

// Blue, red, green and purple, in team order.
export const TEAM_COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#a855f7']

// The app applies x2 and steal. The players carry out the others themselves.
export const GAME_TEXT = {
  en: {
    teams: { t1: 'Blue Team', t2: 'Red Team', t3: 'Green Team', t4: 'Purple Team' },
    powerups: {
      swap: { label: 'Swap', hint: 'Swap this question for another one with the same points.' },
      x2: {
        label: '2× pts',
        hint: 'Your next correct answer is worth double. Points are added automatically.',
      },
      x3: { label: '3 tries', hint: 'Your team gets three attempts at this question.' },
      block: {
        label: 'Block',
        hint: 'Stop another team from using a power-up on this question.',
      },
      ban: {
        label: 'Ban',
        hint: 'Pick a category that another team cannot choose on its next turn.',
      },
      steal: {
        label: 'Steal',
        hint: 'Answer for the team that is playing. Turn this on and a button to take the points appears with the answer.',
      },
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
    correct: 'Correct',
    wrong: 'Wrong',
    stealBy: (name) => `${name} steals`,
    teamCount: 'How many teams?',
    teamNames: 'Team names',
    teamName: (n) => `Name of team ${n}`,
    start: 'Start game',
    onTurn: 'Now playing',
    upNext: 'Up next',
    giveTurn: (name) => `Give the turn to ${name}`,
    addPoints: 'Add 100 points',
    removePoints: 'Remove 100 points',
    fullscreen: 'Full screen',
    gameOver: 'Game over',
    tie: "It's a tie!",
    wins: (name) => `${name} wins!`,
    close: 'Close',
    playAgain: 'Play again',
  },
  bs: {
    teams: { t1: 'Plavi tim', t2: 'Crveni tim', t3: 'Zeleni tim', t4: 'Ljubičasti tim' },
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
      steal: {
        label: 'Krađa',
        hint: 'Odgovorite umjesto tima na potezu. Uključite pomoć i uz odgovor će se pojaviti dugme za preuzimanje bodova.',
      },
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
    correct: 'Tačno',
    wrong: 'Netačno',
    stealBy: (name) => `Krađa: ${name}`,
    teamCount: 'Koliko timova igra?',
    teamNames: 'Imena timova',
    teamName: (n) => `Ime ${n}. tima`,
    start: 'Započni igru',
    onTurn: 'Na potezu',
    upNext: 'Sljedeći',
    giveTurn: (name) => `Daj potez: ${name}`,
    addPoints: 'Dodaj 100 bodova',
    removePoints: 'Oduzmi 100 bodova',
    fullscreen: 'Preko cijelog ekrana',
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
