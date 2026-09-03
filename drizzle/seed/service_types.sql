INSERT INTO service_types (slug, name, category, description, price_cents, default_mode) VALUES
  ('vstupni-konzultace', 'Vstupní konzultace', 'vyziva', 'Anamnéza + InBody + 45 min online analýza', 80000, 'reactive'),
  ('kontrolni-konzultace', 'Kontrolní konzultace', 'vyziva', '30 min online + InBody měření', 50000, 'reactive'),
  ('nutricni-plan-na-miru', 'Nutriční plán na míru', 'vyziva', 'Individuální výživový plán šitý na míru', 265000, 'cyclic'),
  ('nutricni-plan-s-omezenim', 'Nutriční plán s omezením', 'vyziva', 'Výživový plán pro specifické dietní požadavky', 320000, 'cyclic'),
  ('analyza-doplnku-stravy', 'Analýza doplňků stravy', 'vyziva', 'Analýza toho, co dává a nedává smysl v tvém případě suplementovat', 50000, 'reactive'),
  ('treninkovy-plan', 'Tréninkový plán', 'trenink', 'Individuální tréninkový plán šitý na míru', 195000, 'cyclic'),
  ('osobni-trenink', 'Osobní trénink', 'trenink', '60 minut společně v gymu', 60000, 'reactive'),
  ('inbody-mereni', 'InBody měření', 'regenerace', 'Přesná analýza tělesného složení', 30000, 'reactive'),
  ('masaz-30', 'Masáž 30 minut', 'regenerace', 'Sportovní nebo relaxační masáž', 65000, 'reactive'),
  ('masaz-60', 'Masáž 60 minut', 'regenerace', 'Sportovní nebo relaxační masáž', 100000, 'reactive');
