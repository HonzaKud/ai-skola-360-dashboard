# AI škola 360

Responzivní projektový přehled přípravy žádosti do výzvy OP JAK **02_26_048 Poradím se s AI**. Ukazuje doložený stav, klikací časovou osu, úkoly, jednotlivé školy a rizika.

Hlavním prvkem úvodní stránky je horizontální Ganttův přehled: řádky fází, kalendářní dny a týdny, pracovní okna, datum doloženého stavu a aktuální den. Přepnutí měřítka nebo vybraného intervalu slouží k prohlížení harmonogramu, nikoli k potvrzování pokroku. Na mobilu se posouvá pouze samotný graf do stran. Barevné řádky označují doložený stav jednotlivých oblastí; délka pruhu není počet odpracovaných dnů ani procento dokončení.

`gantt.rows` rozlišuje historický souhrn a **navržená pracovní okna**. U odborného týmu je vyznačené kontrolní okno, nikoli potvrzený termín dodání. Období po interním cíli je rezerva do oficiální uzávěrky, nikoli schválený plán práce o svátcích. Datum dneška se pohybuje s časem; doložené stavy a skóre se tím nemění.

## Co znamenají údaje

Výchozí věcný stav pochází z reportu V020 z 8. prosince 2026: **49/100 bodů manažerského odhadu připravenosti**. Nejde o hodnoticí skóre poskytovatele ani pravděpodobnost získání dotace. Pozdější výroba formulářů či tohoto webu sama nezvyšuje připravenost žádosti.

Časová osa rozlišuje doloženou historii a navržené budoucí kroky. Uplynutí termínu bez nových důkazů nepotvrzuje splnění ani nesplnění úkolu. Číslo dokončených úkolů není vážené procento celkové připravenosti. U škol se ukazují konkrétní kontrolní body, nikoli vymyšlené procento jejich práce.

Jde o **čtecí snímek**. Web se automaticky nepřipojuje k e-mailům, Disku ani Second Brainu. Všichni návštěvníci vidí poslední publikovanou verzi. V prohlížeči se nemění společné úkoly ani neukládají soukromé poznámky.

## Aktualizace

1. Získat nové podklady a aktualizovat hlavní projektové poznámky.
2. Do `data.json` přenést jen údaje určené pro publikovaný přehled. Aktualizovat `evidenceAsOf` podle věcných důkazů a `asOf` podle poslední publikované aktualizace dat.
3. Zkontrolovat změny skóre podle stejné metodiky; pouhá existence šablony neznamená podepsanou přílohu.
4. Spustit `node scripts/validate.mjs` a `node --check app.js` a ověřit web v mobilním a běžném rozlišení.
5. Commit a push na `main` spustí nové sestavení GitHub Pages. Ověřit publikovanou verzi.

## Místní spuštění

Web nevyžaduje instalaci balíčků. Spusť libovolný statický HTTP server v tomto adresáři, například:

```powershell
py -m http.server 8765 --bind 127.0.0.1
```

Potom otevři `http://127.0.0.1:8765/`. Přímé otevření HTML jako souboru nepodporuje načítání JSON ve všech prohlížečích.

## Nasazení a soukromí

GitHub Pages, větev `main`, kořen repozitáře. Všechny prostředky jsou místní, bez analytiky a bez externích knihoven či fontů. Repozitář obsahuje pouze kurátorovaný projektový přehled; původní dokumenty, osobní údaje, kontakty a podpisy sem nepatří. `robots.txt` omezuje indexování, ale nepředstavuje přístupové zabezpečení.

Veřejný zdroj pravidel: [oficiální výzva OP JAK](https://opjak.cz/vyzvy/vyzva-c-02_26_048-poradim-se-s-ai/).


## Aktualizace V024
Nové audity a podpisové podklady: 55/100. HASH 176JF5 je sdělený identifikátor žádosti, nikoli důkaz podání. Veřejný přehled uvádí konkrétní školní mezery bez kontaktů, podpisů a soukromých příloh. Školní koordinace nepřebírá personální balík odborného týmu.


## Aktualizace V025 – aktuální stav
57/100. Karlov D056 v2 je úplný, podepsaný a s HASHem; audit školy potvrzen. D047 žadatele obsahuje jen první stranu bez podpisu, není hotovou přílohou. Žádné nové finance ani doklad podání. Starší procenta výše jsou historie.


## Prostorová pracovna / VR

Otevři `vr.html`, také přes tlačítko v hlavním dashboardu. Obsahuje celý hlavní projekt: všech šest škol, 18 aktuálně evidovaných úkolů, 24 dokumentových kontrolních bodů, rizika, milníky a Gantt. Data zůstávají v jediném `data.json`; `schools[].documentChecks` zpřesňují stav konkrétních příloh. Žádné boční projekty ani původní dokumenty se neimportují.

Na počítači funguje úplný klávesnicově dostupný seznam a volitelný 3D náhled (tažení myší otáčí pohled, klik vybírá). V podporovaném headsetovém prohlížeči přes HTTPS zvol Vstoupit do VR. Ovladačem namiř a stiskni spoušť; panely mají vlastní Domů, Zpět, Připnout, stránkování a Vycentrovat. Položka bez odkazu otevírá úplnou čtečku. Časová osa má klikací fáze. Dva připnuté detaily lze porovnat vedle aktuálního panelu. Centrovaní se přizpůsobí výšce hlavy. Ukončení VR přes systémové ovládání headsetu.

Připnuté stránky a poslední otevřený detail jsou uloženy jen v místním localStorage. Žádné změny společných úkolů, nahrávání hlasu, analytika ani placená služba. Three.js 0.187.0 (MIT) je uložen v `vendor/`, aby web nevyžadoval CDN. `vr-model.js` vytváří čtecí model, `vr.js` řídí navigaci a 2D pohled, `vr-scene.js` prostor a WebXR. Pro nové projekty není připraven import ani přepínač; tato verze je pouze celý hlavní projekt.

Kontroly: `node scripts/validate.mjs`, `node scripts/validate-vr.mjs`, `node --check vr.js`, `node --check vr-scene.js`. Browserové ověření nenahrazuje fyzický test brýlí a jejich ovladačů.
