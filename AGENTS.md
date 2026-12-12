# AI škola 360 – projektový přehled

Statický čtecí dashboard pro GitHub Pages. Bez sestavení a bez externích knihoven. `index.html`, `styles.css`, `app.js`, `data.json` a `favicon.svg` tvoří web. Relativní odkazy musí fungovat i v podadresáři repozitáře.

Publikovat jen kurátorovaný projektový přehled. Nikdy sem nekopírovat soukromé přílohy, osobní kontakty, podpisy, údaje nezletilých, přístupové údaje ani interní odkazy a cesty. Zdrojové dokumenty zůstávají v soukromém znalostním systému. Tento web se týká pouze dotačního projektu 02_26_048.

`data.json` je veřejný snímek doloženého stavu, ne živé napojení na školní systémy. Změny stavu pouze podle nových podkladů. Datování důkazů a publikace držet odděleně. 58/100 je manažerský odhad připravenosti podle zprávy V026, nikoli oficiální hodnocení nebo pravděpodobnost podpory. Sčítání bodů a vazby úkolů ověřuje `node scripts/validate.mjs`.

Návrhy termínů odlišovat od oficiálních lhůt. Minulý termín bez nového důkazu znamená stav nepotvrzený, ne automaticky nesplněný. Přepnutí časové osy nesmí měnit skutečný stav ani přepočítávat pokrok podle času. Školám bez metodiky nevymýšlet procenta.

Před publikací: validace dat, `node --check app.js`, funkční a vizuální ověření desktopu i mobilu. Publikovat pouze výslovně určené soubory. Nepoužívat `git add .`.
