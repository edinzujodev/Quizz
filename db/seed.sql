-- QuizzCo — Seed data (run AFTER the files in db/migrations)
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
  ((SELECT id FROM sets WHERE name='Famous Art'), 1, 'Name this painting', 'Nighthawks — Edward Hopper (1942)',           'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/Nighthawks_by_Edward_Hopper_1942.jpg/960px-Nighthawks_by_Edward_Hopper_1942.jpg'),
  ((SELECT id FROM sets WHERE name='Famous Art'), 2, 'Name this painting', 'American Gothic — Grant Wood (1930)',         'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/Grant_Wood_-_American_Gothic_%281930%29.jpg/960px-Grant_Wood_-_American_Gothic_%281930%29.jpg'),
  ((SELECT id FROM sets WHERE name='Famous Art'), 3, 'Name this painting', 'A Sunday on La Grande Jatte — Seurat (1886)', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/A_Sunday_on_La_Grande_Jatte%2C_Georges_Seurat%2C_1884.jpg/960px-A_Sunday_on_La_Grande_Jatte%2C_Georges_Seurat%2C_1884.jpg'),
  ((SELECT id FROM sets WHERE name='Famous Art'), 4, 'Name this painting', 'Paris Street; Rainy Day — Caillebotte (1877)','https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Gustave_Caillebotte_-_Paris_Street%3B_Rainy_Day_-_Google_Art_Project.jpg/960px-Gustave_Caillebotte_-_Paris_Street%3B_Rainy_Day_-_Google_Art_Project.jpg'),
  ((SELECT id FROM sets WHERE name='Famous Art'), 5, 'Name this painting', 'The Old Guitarist — Picasso (1903)',          'https://thumb.wikimedia.org/wikipedia/en/thumb/b/bc/Old_guitarist_chicago.jpg/960px-Old_guitarist_chicago.jpg');

-- ── Questions — Brand Logos ───────────────────────────────────
INSERT INTO questions (set_id, position, question, answer, image) VALUES
  ((SELECT id FROM sets WHERE name='Brand Logos'), 1, 'Which brand is this?', 'Apple',   '/seed/logos/apple.svg'),
  ((SELECT id FROM sets WHERE name='Brand Logos'), 2, 'Which brand is this?', 'Nike',    '/seed/logos/nike.svg'),
  ((SELECT id FROM sets WHERE name='Brand Logos'), 3, 'Which brand is this?', 'Google',  '/seed/logos/google.svg'),
  ((SELECT id FROM sets WHERE name='Brand Logos'), 4, 'Which brand is this?', 'Netflix', '/seed/logos/netflix.svg'),
  ((SELECT id FROM sets WHERE name='Brand Logos'), 5, 'Which brand is this?', 'Spotify', '/seed/logos/spotify.svg');

-- ── Questions — Planets ───────────────────────────────────────
INSERT INTO questions (set_id, position, question, answer, image) VALUES
  ((SELECT id FROM sets WHERE name='Planets'), 1, 'Name this planet', 'Mercury', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Mercury_in_true_color.jpg/960px-Mercury_in_true_color.jpg'),
  ((SELECT id FROM sets WHERE name='Planets'), 2, 'Name this planet', 'Mars',    'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Mars_-_August_30_2021_-_Flickr_-_Kevin_M._Gill.png/960px-Mars_-_August_30_2021_-_Flickr_-_Kevin_M._Gill.png'),
  ((SELECT id FROM sets WHERE name='Planets'), 3, 'Name this planet', 'Jupiter', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Jupiter_OPAL_2024.png/960px-Jupiter_OPAL_2024.png'),
  ((SELECT id FROM sets WHERE name='Planets'), 4, 'Name this planet', 'Saturn',  'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Saturn_global_view_from_Cassini%2C_rings_open_Better_Colour.png/960px-Saturn_global_view_from_Cassini%2C_rings_open_Better_Colour.png'),
  ((SELECT id FROM sets WHERE name='Planets'), 5, 'Name this planet', 'Neptune', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Neptune_Voyager2_color_calibrated.png/960px-Neptune_Voyager2_color_calibrated.png');

-- ── Demo Quiz ─────────────────────────────────────────────────
INSERT INTO quizzes (name) VALUES ('Demo Quiz — Picture Round');

INSERT INTO quiz_sets (quiz_id, set_id)
SELECT q.id, s.id
FROM quizzes q CROSS JOIN sets s
WHERE q.name = 'Demo Quiz — Picture Round';
