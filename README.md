# Ewidencja godzin (PWA)

Aplikacja na telefon dla fizjoterapeutów: wpisujesz terapie dzień po dniu, a na koniec miesiąca dostajesz wypełniony plik Excela do wysłania mailem.

Dane są zapisywane tylko w przeglądarce użytkownika. Nie ma serwera ani kont, a w repozytorium nie ma nazwisk, stawek ani wpisów.

React, TypeScript, Vite, vite-plugin-pwa.

## Praca lokalna
Wymagany Node 22.12 lub nowszy.

    npm install
    npm run dev       # tryb deweloperski
    npm test          # testy obliczeń, pliku Excela i kopii zapasowej
    npm run build     # wersja produkcyjna w dist/

## Publikacja
Każdy push na `main` uruchamia testy i publikuje aplikację (`.github/workflows/deploy.yml`).
Jednorazowo: Settings → Pages → Source: **GitHub Actions**.
Po zmianie nazwy repozytorium popraw `base` w `vite.config.ts`.

## Szablon Excela
`src/template.json` to szablon bez danych osobowych. Nowy tworzy `python tools/make_template.py plik.xlsx`; skrypt usuwa wpisy, nazwisko, stawki i metadane.
