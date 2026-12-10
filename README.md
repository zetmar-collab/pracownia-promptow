# Pracownia promptów

PWA na telefon i komputer: 993 prompty, 69 kategorii, wyszukiwanie, style, ulubione, własne prompty oraz mikser z edytorem wspólnego tekstu. Bez zewnętrznych bibliotek, konta i kluczy API.

Aplikacja: https://zetmar-collab.github.io/pracownia-promptow/

Kod: https://github.com/zetmar-collab/pracownia-promptow

## Uruchomienie na komputerze

Uruchom `Uruchom.cmd` lub wykonaj `npm start` w tym katalogu i otwórz http://localhost:4173. Wymagany Node.js. Nie otwieraj `index.html` bezpośrednio przez `file://`, ponieważ PWA potrzebuje serwera.

W Chrome lub Edge wybierz „Zainstaluj aplikację” z menu przeglądarki albo użyj przycisku w aplikacji. Pierwsze otwarcie musi wczytać komplet plików. Potem biblioteka i edytory działają offline. Zewnętrzne czaty wymagają internetu.

## Telefon i publikacja

Aby korzystać na telefonie, umieść poniższe pliki na hostingu statycznym z HTTPS (np. własny hosting, GitHub Pages lub Cloudflare Pages):

- `index.html`, `styles.css`, `app.js`, `prompts.json`
- `manifest.webmanifest`, `sw.js`, katalog `icons`

Nie jest potrzebny build. Można publikować również w podkatalogu. Na Androidzie otwórz adres w Chrome → Zainstaluj aplikację. Na iOS: Safari → Udostępnij → Dodaj do ekranu głównego. Adres localhost z komputera nie jest adresem do telefonu. Workflow `.github/workflows/pages.yml` publikuje stronę automatycznie po zmianach w `main`.

## Mikser

Dodaj kilka promptów przyciskiem „＋ Do miksera”, otwórz mikser, ustaw kolejność i dopisz wskazówki. Dostępne są dwa tryby:

- Połączenie treści: zestawia materiały w jednym edytowalnym tekście. Przy samych kodach `/…` używa ich opisów, jeśli są dostępne.
- Polecenie scalenia dla AI: przygotowuje ogólne polecenie z materiałami i wskazówkami, które prosi wybrany czat o spójny prompt. Samo scalenie znaczeniowe wykonuje model w czacie.

Wynik można modyfikować, kopiować i zapisywać jako własny prompt. Skróty otwierają ChatGPT, Gemini, Midjourney, Adobe Firefly oraz Ideogram w nowych kartach. Skopiowany tekst należy wkleić samodzielnie. Kody `/…` pochodzą z biblioteki i nie są gwarantowanymi poleceniami tych serwisów.

## Dane i kopie zapasowe

Własne prompty, ulubione, lista miksera, wskazówki, tekst roboczy i motyw zapisują się w localStorage przeglądarki. Dane są przypisane do urządzenia, profilu przeglądarki i adresu aplikacji. Nie synchronizują się automatycznie między telefonem i komputerem. Czyszczenie danych przeglądarki usuwa zapis.

„Eksportuj moje dane” zapisuje kopię JSON. „Importuj kopię danych” łączy własne prompty i ulubione, a mikser i tekst roboczy zastępuje wartościami z kopii po potwierdzeniu. Własne prompty o takim samym identyfikatorze są aktualizowane.

## Materiały źródłowe

Oryginalne `Pracownia_promptow.html`, `Kody_ChatGPT_Biblioteka_Promptow.xlsx` i `Pracownia_promptow_ikona.ico` zachowano. Baza HTML miała 993 wpisy w 69 kategoriach. Wszystkie 225 promptów z arkusza były już obecne w HTML; do odpowiadających rekordów dopisano pochodzenie z Excela i uzupełniono brakujące opisy. Ikony PNG pochodzą z dostarczonego ICO.

Przy aktualizacji plików aplikacji zmień nazwę pamięci podręcznej `CACHE` w `sw.js`, aby nowa wersja zastąpiła poprzedni komplet plików. Aktualizacja nie usuwa danych użytkownika.

Sprawdzenie składni: `npm run check`.
