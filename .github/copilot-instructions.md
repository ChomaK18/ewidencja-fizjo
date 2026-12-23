# Ewidencja godzin: instrukcja dla Copilota

PWA na telefon (głównie Android, Chrome) dla fizjoterapeutów. Użytkownik wpisuje terapie dzień po dniu, a na koniec miesiąca aplikacja wypełnia szablon Excela, który wysyła się mailem. Wszyscy użytkownicy mają ten sam wzór Excela, różnią się tylko stawkami.

Odpowiadaj po polsku. Teksty w interfejsie i komentarze w kodzie też są po polsku, proste i krótkie.

## Zasady, których nie łamiemy
- Bez serwera, kont, analityki i zapytań do obcych adresów. Dane zostają w `localStorage` telefonu. Pilnuje tego CSP w `vite.config.ts`.
- W repozytorium nie może być nazwisk, adresów e-mail, prawdziwych stawek ani wpisów. W testach używamy zmyślonych danych. Pliki `.xlsx` i kopie zapasowe są w `.gitignore`.
- Aplikacja nie zbiera danych pacjentów.
- Nowa biblioteka tylko wtedy, gdy naprawdę jest potrzebna. Nie dodawaj biblioteki do Excela ani do stanu aplikacji.

## Technologia
React 19, TypeScript (strict), Vite, vite-plugin-pwa, Vitest. Zwykły CSS w `src/style.css` (zmienne kolorów, tryb jasny i ciemny). CSP blokuje style w HTML, więc nie używaj atrybutu `style`.

## Gdzie co jest
- `src/logic.ts`: typy, daty, święta, sumy, teksty uwag. Czyste funkcje bez Reacta.
- `src/xlsx.ts`: wypełnianie szablonu i pakowanie do ZIP.
- `src/template.json`: szablon Excela bez danych. Nie edytuj ręcznie; tworzy go `python tools/make_template.py plik.xlsx`.
- `src/store.ts`: zapis danych, stawki od miesiąca, sprawdzanie kopii zapasowej.
- `src/files.ts`: pobieranie plików i kopia zapasowa.
- `src/nav.ts`: ekrany w historii przeglądarki, dzięki czemu działa przycisk Wstecz w telefonie.
- `src/ui.tsx`: wspólne kontrolki. `src/screens/`: ekrany.

## Szablon Excela
- Dzień miesiąca `d` to wiersz `4 + d`. Wiersz 36: liczby, 37: stawki, 38: kwoty, `J39`: suma ogółem.
- Kolumny B, C, D, E, F, H to liczba terapii mnożona przez stawkę. G (zajęcia grupowe) to od razu kwota w złotych. I to uwagi.
- Podmieniamy same wartości komórek. Formuły i formatowanie zostają. Wyniki formuł też wpisujemy do pliku, żeby podgląd w poczcie pokazywał kwoty, więc sumy w `totals()` muszą zgadzać się z formułami.
- `G38` sumuje `G5:G35`. W oryginale było `G5:G34`, co pomijało 31. dzień.

## Zapis danych
- Klucz `ewidencja-fizjo`, kształt opisuje typ `DB` w `src/store.ts`.
- `parseDb()` przepuszcza tylko znane pola. Nowe pole trzeba dodać do `DB`, `emptyDb()`, `parseDb()` i testu, inaczej zniknie po ponownym otwarciu aplikacji.
- Użytkownicy mają już zapisane dane, więc starszy zapis musi się nadal wczytywać.
- Zmiana stawek działa od wybranego miesiąca. Wcześniejsze miesiące zachowują stare stawki.

## Znane ograniczenie
Chrome nie pozwala udostępnić pliku `.xlsx` przez `navigator.share`. Dlatego plik jest pobierany, a użytkownik dołącza go w poczcie. Kopia zapasowa ma rozszerzenie `.txt`, bo taki plik da się udostępnić.

## Przed każdym commitem
1. `npm test` i `npm run build` muszą przejść.
2. Zmiana w `logic.ts`, `xlsx.ts` lub `store.ts` wymaga testu.
3. Zmiana w `xlsx.ts`: wygeneruj plik, otwórz go w Excelu i porównaj sumę z aplikacją.
4. Sprawdź ekran w szerokości 375 px. Przyciski mają co najmniej 48 px wysokości.

Push na `main` publikuje aplikację na GitHub Pages, jeśli w Settings → Pages wybrano GitHub Actions.

## Pomysły na później (po jednym naraz)
- Test na prawdziwym telefonie: instalacja, pobranie Excela, dołączenie w poczcie, kopia zapasowa.
- Przypomnienie w aplikacji pod koniec miesiąca, że ewidencja nie została wygenerowana.
- Kopiowanie wpisu z poprzedniego dnia lub tygodnia.
- Zestawienie zarobków z kolejnych miesięcy.
- Własna treść maila w ustawieniach.
- Jeśli dołączanie pliku będzie uciążliwe: mała aplikacja na Androida z tym samym interfejsem.
