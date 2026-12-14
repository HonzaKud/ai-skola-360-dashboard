# AI škola 360 – projektový přehled

Statický čtecí dashboard pro GitHub Pages. Bez sestavení; běžný dashboard bez externích knihoven. Prostorová pracovna používá lokálně uloženou Three.js v vendor/ (MIT), bez CDN. `index.html`, `styles.css`, `app.js`, `data.json` a `favicon.svg` tvoří web. Relativní odkazy musí fungovat i v podadresáři repozitáře.

Publikovat jen kurátorovaný projektový přehled. Nikdy sem nekopírovat soukromé přílohy, osobní kontakty, podpisy, údaje nezletilých, přístupové údaje ani interní odkazy a cesty. Zdrojové dokumenty zůstávají v soukromém znalostním systému. Tento web se týká pouze dotačního projektu 02_26_048.

`data.json` je veřejný snímek doloženého stavu, ne živé napojení na školní systémy. Změny stavu pouze podle nových podkladů. Datování důkazů a publikace držet odděleně. 58/100 je manažerský odhad připravenosti podle zprávy V026, nikoli oficiální hodnocení nebo pravděpodobnost podpory. Sčítání bodů a vazby úkolů ověřuje `node scripts/validate.mjs`.

Návrhy termínů odlišovat od oficiálních lhůt. Minulý termín bez nového důkazu znamená stav nepotvrzený, ne automaticky nesplněný. Přepnutí časové osy nesmí měnit skutečný stav ani přepočítávat pokrok podle času. Školám bez metodiky nevymýšlet procenta.

Před publikací: validace dat, `node --check app.js`, funkční a vizuální ověření desktopu i mobilu. Publikovat pouze výslovně určené soubory. Nepoužívat `git add .`.


## Prostorová pracovna
Uživatel výslovně zadal implementaci a zveřejnění prostorové pracovny pro celý hlavní projekt se všemi šesti školami. Boční projekty neimportovat. VR a 2D pohled čtou stejný data.json; žádné druhé projektové procento. Dokumentové kontroly nejsou originály ani ověření podpisů. Před publikací spustit také scripts/validate-vr.mjs; fyzické headsetové ověření uvádět zvlášť. Nezveřejňovat místní rozložení uživatele ani localStorage. Neměnit historický věcný stav pouhým vytvořením VR rozhraní.
