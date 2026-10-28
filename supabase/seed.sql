-- QuizzCo — Seed data (run AFTER supabase-setup.sql)
-- Sets are inserted as 'approved' so they appear immediately in the demo quiz.

-- ── Sets ─────────────────────────────────────────────────────

INSERT INTO sets (name, status) VALUES
  ('Pokémon',     'approved'),
  ('Flags',       'approved'),
  ('Famous Art',  'approved'),
  ('Brand Logos', 'approved'),
  ('Planets',     'approved');

-- ── Questions — Pokémon ───────────────────────────────────────
INSERT INTO questions (set_id, position, question, answer, image) VALUES
  ((SELECT id FROM sets WHERE name='Pokémon'), 1, 'Who is this Pokémon?', 'Pikachu',   'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png'),
  ((SELECT id FROM sets WHERE name='Pokémon'), 2, 'Who is this Pokémon?', 'Charizard', 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/6.png'),
  ((SELECT id FROM sets WHERE name='Pokémon'), 3, 'Who is this Pokémon?', 'Mewtwo',    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/150.png'),
  ((SELECT id FROM sets WHERE name='Pokémon'), 4, 'Who is this Pokémon?', 'Gengar',    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/94.png'),
  ((SELECT id FROM sets WHERE name='Pokémon'), 5, 'Who is this Pokémon?', 'Eevee',     'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/133.png');

-- ── Questions — Flags ─────────────────────────────────────────
INSERT INTO questions (set_id, position, question, answer, image) VALUES
  ((SELECT id FROM sets WHERE name='Flags'), 1, 'Which country is this?', 'Japan',       'https://flagcdn.com/w640/jp.png'),
  ((SELECT id FROM sets WHERE name='Flags'), 2, 'Which country is this?', 'Brazil',      'https://flagcdn.com/w640/br.png'),
  ((SELECT id FROM sets WHERE name='Flags'), 3, 'Which country is this?', 'Switzerland', 'https://flagcdn.com/w640/ch.png'),
  ((SELECT id FROM sets WHERE name='Flags'), 4, 'Which country is this?', 'Nepal',       'https://flagcdn.com/w640/np.png'),
  ((SELECT id FROM sets WHERE name='Flags'), 5, 'Which country is this?', 'Bhutan',      'https://flagcdn.com/w640/bt.png');

-- ── Questions — Famous Art ────────────────────────────────────
INSERT INTO questions (set_id, position, question, answer, image) VALUES
  ((SELECT id FROM sets WHERE name='Famous Art'), 1, 'Name this painting', 'Nighthawks — Edward Hopper (1942)',           'https://www.artic.edu/iiif/2/831a05de-d3f6-f4fa-a460-23008dd58dda/full/843,/0/default.jpg'),
  ((SELECT id FROM sets WHERE name='Famous Art'), 2, 'Name this painting', 'American Gothic — Grant Wood (1930)',         'https://www.artic.edu/iiif/2/399658c9-de48-b24b-7680-6e79d3e9c1d7/full/843,/0/default.jpg'),
  ((SELECT id FROM sets WHERE name='Famous Art'), 3, 'Name this painting', 'A Sunday on La Grande Jatte — Seurat (1886)', 'https://www.artic.edu/iiif/2/1adf2696-8489-499b-cad2-821d7fde4b33/full/843,/0/default.jpg'),
  ((SELECT id FROM sets WHERE name='Famous Art'), 4, 'Name this painting', 'Paris Street; Rainy Day — Caillebotte (1877)','https://www.artic.edu/iiif/2/a081de5a-c170-9e3f-4e46-a9a5ca660389/full/843,/0/default.jpg'),
  ((SELECT id FROM sets WHERE name='Famous Art'), 5, 'Name this painting', 'The Old Guitarist — Picasso (1903)',          'https://www.artic.edu/iiif/2/a6b1cdb3-accf-e288-4f82-a9c1cd5fa2bd/full/843,/0/default.jpg');

-- ── Questions — Brand Logos ───────────────────────────────────
INSERT INTO questions (set_id, position, question, answer, image) VALUES
  ((SELECT id FROM sets WHERE name='Brand Logos'), 1, 'Which brand is this?', 'Apple',   'https://logo.clearbit.com/apple.com'),
  ((SELECT id FROM sets WHERE name='Brand Logos'), 2, 'Which brand is this?', 'Nike',    'https://logo.clearbit.com/nike.com'),
  ((SELECT id FROM sets WHERE name='Brand Logos'), 3, 'Which brand is this?', 'Google',  'https://logo.clearbit.com/google.com'),
  ((SELECT id FROM sets WHERE name='Brand Logos'), 4, 'Which brand is this?', 'Netflix', 'https://logo.clearbit.com/netflix.com'),
  ((SELECT id FROM sets WHERE name='Brand Logos'), 5, 'Which brand is this?', 'Spotify', 'https://logo.clearbit.com/spotify.com');

-- ── Questions — Planets ───────────────────────────────────────
INSERT INTO questions (set_id, position, question, answer, image) VALUES
  ((SELECT id FROM sets WHERE name='Planets'), 1, 'Name this planet', 'Mercury', 'https://photojournal.jpl.nasa.gov/jpegMod/PIA15162_modest.jpg'),
  ((SELECT id FROM sets WHERE name='Planets'), 2, 'Name this planet', 'Mars',    'https://photojournal.jpl.nasa.gov/jpegMod/PIA00567_modest.jpg'),
  ((SELECT id FROM sets WHERE name='Planets'), 3, 'Name this planet', 'Jupiter', 'https://photojournal.jpl.nasa.gov/jpegMod/PIA21775_modest.jpg'),
  ((SELECT id FROM sets WHERE name='Planets'), 4, 'Name this planet', 'Saturn',  'https://photojournal.jpl.nasa.gov/jpegMod/PIA17143_modest.jpg'),
  ((SELECT id FROM sets WHERE name='Planets'), 5, 'Name this planet', 'Neptune', 'https://photojournal.jpl.nasa.gov/jpegMod/PIA01492_modest.jpg');

-- ── Demo Quiz ─────────────────────────────────────────────────
INSERT INTO quizzes (name) VALUES ('Demo Quiz — Picture Round');

INSERT INTO quiz_sets (quiz_id, set_id)
SELECT q.id, s.id
FROM quizzes q CROSS JOIN sets s
WHERE q.name = 'Demo Quiz — Picture Round';
