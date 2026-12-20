# Volejbal Scout

Jednoduchá česká aplikace pro trenéra volejbalu. Je připravená jako **PWA** (instalovatelná webová aplikace) a pro publikování přes **GitHub Pages**.

## Co aplikace umí

- přehled zápasu a ruční vedení skóre po setech,
- soupisku až 20 hráčů (jméno, číslo, post),
- schematické hřiště se šesti prostorově stylizovanými postavami,
- zápis podání, příjmu, útoku, bloku a obrany s hodnocením 0–3,
- přehled statistik hráčů a herních činností,
- automatické ukládání dat v prohlížeči,
- export a import zálohy ve formátu JSON,
- offline režim po prvním načtení.

## Jak aplikaci dostat na GitHub

1. Na GitHubu vytvoř nový veřejný repozitář, například `volejbal-scout`.
2. Nahraj **obsah této složky** do kořenové složky repozitáře (soubor `index.html` musí být přímo v kořeni).
3. V repozitáři otevři **Settings → Pages**.
4. V části **Build and deployment** vyber **Deploy from a branch**.
5. Jako branch vyber `main` a složku `/ (root)`, pak ulož.
6. Po zveřejnění otevři adresu ve tvaru `https://TVUJ-UCET.github.io/volejbal-scout/`.

## Přidání na plochu

- **Android:** otevři zveřejněnou adresu v Chrome, otevři nabídku ⋮ a zvol „Instalovat aplikaci“ nebo „Přidat na plochu“.
- **iPhone/iPad:** otevři adresu v Safari, klepni na Sdílet a vyber „Přidat na plochu“.
- **Počítač:** v podporovaném prohlížeči použij ikonu instalace v adresním řádku nebo nabídku pro instalaci aplikace.

Pro instalaci a offline režim je potřeba aplikaci poprvé otevřít přes HTTPS (GitHub Pages to zajišťuje). Samotné soubory otevřené přímo z disku nemají plné PWA funkce.

## Důležité k datům

Toto je první lokální verze bez uživatelských účtů a synchronizace. Statistiky jsou uložené jen v konkrétním prohlížeči/zařízení. Před vymazáním dat prohlížeče nebo změnou telefonu použij **Exportovat data** a zálohu si uschovej. Importem lze data obnovit.

## Technické poznámky

- Bez frameworku a bez externích JavaScriptových knihoven.
- Vzhled používá CSS ilustrace hráčů; nejde zatím o skutečné 3D modely ani animované postavy.
- Fonty se načítají z Google Fonts, ale základní funkce jsou dostupné i bez nich.
