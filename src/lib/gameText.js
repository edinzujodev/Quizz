// Every piece of text on the game screen, in both languages.
export const LANGUAGES = [
  { code: 'bs', name: 'Bosanski' },
  { code: 'en', name: 'English' },
]

// Blue, red, green and purple, in team order.
export const TEAM_COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#a855f7']

export const GAME_TEXT = {
  en: {
    teams: { t1: 'Blue Team', t2: 'Red Team', t3: 'Green Team', t4: 'Purple Team' },
    powerups: {
      x2: {
        label: '2× pts',
        hint: 'Turn on before you open a question. It is worth double, but this is used up even if you are wrong.',
      },
      letter: { label: 'First letter', hint: 'Shows the first letter of each word in the answer.' },
      swap: {
        label: 'Swap',
        hint: 'Puts this question back for the other teams, and you pick a different one.',
      },
      chance: {
        label: 'Second chance',
        hint: 'After a wrong guess, your team may guess once more. The timer starts again.',
      },
      together: {
        label: 'Together',
        hint: 'Pick a team to help you. If you are right, both teams get all the points.',
      },
      pass: {
        label: 'Pass it on',
        hint: 'Another team must answer. If they are wrong, you get the points. If they are right, they do.',
      },
      steal: {
        label: 'Steal',
        hint: 'Answer instead of the team that is playing, before the answer is shown. If you are right, the points are yours.',
      },
    },
    powerupNotes: {
      x2: (name) => `${name} is playing for double points!`,
      letter: (name) => `${name} gets the first letter!`,
      swap: (name) => `${name} is swapping the question!`,
      steal: (name) => `${name} is stealing the question!`,
      chance: (name) => `${name} gets a second chance!`,
      together: (name, other) => `${name} and ${other} play together!`,
      pass: (name, other) => `${name} passes the question to ${other}!`,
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
    pickTeam: {
      steal: 'Who is stealing?',
      together: 'Who do you want to play with?',
      pass: 'Who has to answer?',
    },
    cancel: 'Cancel',
    surprises: {
      gold: 'Golden question: triple points!',
      bomb: 'Bomb: a wrong answer costs you the points!',
      blur: 'Blurry picture: it slowly gets clearer',
    },
    hidden: ({ gold, bomb, blur }) =>
      `Hidden on the board: ${gold} golden questions, ${bomb} bombs and ${blur} blurry pictures`,
    teamCount: 'How many teams?',
    teamNames: 'Team names',
    teamName: (n) => `Name of team ${n}`,
    start: 'Start game',
    onTurn: 'Now playing',
    upNext: 'Up next',
    giveTurn: (name) => `Give the turn to ${name}`,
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
      x2: {
        label: '2× bodovi',
        hint: 'Uključite prije otvaranja pitanja. Pitanje vrijedi duplo, ali pomoć se troši i ako pogriješite.',
      },
      letter: { label: 'Prvo slovo', hint: 'Prikazuje prvo slovo svake riječi u odgovoru.' },
      swap: {
        label: 'Zamjena',
        hint: 'Vraća ovo pitanje na tablu za druge timove, a vi birate drugo.',
      },
      chance: {
        label: 'Dupla šansa',
        hint: 'Nakon pogrešnog odgovora vaš tim može pogađati još jednom. Tajmer kreće ispočetka.',
      },
      together: {
        label: 'Zajedno',
        hint: 'Odaberite tim koji će vam pomoći. Ako pogodite, oba tima dobijaju sve bodove.',
      },
      pass: {
        label: 'Prebaci',
        hint: 'Drugi tim mora odgovoriti. Ako pogriješi, bodovi su vaši. Ako pogodi, bodovi su njegovi.',
      },
      steal: {
        label: 'Krađa',
        hint: 'Odgovorite umjesto tima na potezu, prije nego što se prikaže odgovor. Ako pogodite, bodovi su vaši.',
      },
    },
    powerupNotes: {
      x2: (name) => `${name} igra za duple bodove!`,
      letter: (name) => `${name} dobija prvo slovo!`,
      swap: (name) => `${name} mijenja pitanje!`,
      steal: (name) => `${name} krade pitanje!`,
      chance: (name) => `${name} ima još jednu šansu!`,
      together: (name, other) => `${name} i ${other} igraju zajedno!`,
      pass: (name, other) => `${name} prebacuje pitanje: ${other}!`,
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
    pickTeam: {
      steal: 'Ko krade pitanje?',
      together: 'S kim želite igrati?',
      pass: 'Ko mora odgovoriti?',
    },
    cancel: 'Odustani',
    surprises: {
      gold: 'Zlatno pitanje: trostruki bodovi!',
      bomb: 'Bomba: za netačan odgovor gubite bodove!',
      blur: 'Mutna slika: polako se izoštrava',
    },
    hidden: ({ gold, bomb, blur }) =>
      `Skriveno na tabli: zlatna pitanja (${gold}), bombe (${bomb}) i mutne slike (${blur})`,
    teamCount: 'Koliko timova igra?',
    teamNames: 'Imena timova',
    teamName: (n) => `Ime ${n}. tima`,
    start: 'Započni igru',
    onTurn: 'Na potezu',
    upNext: 'Sljedeći',
    giveTurn: (name) => `Daj potez: ${name}`,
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
