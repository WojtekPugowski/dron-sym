// Teksty strony „Sprawdź stanowisko” – robocze, docs/wiedza/komunikaty.md, „Sprawdź stanowisko”. Teksty stałe są w
// stanowisko.html. Nazwa programu producenta – dozwolony wyjątek tylko na tej stronie (decyzja z 02.01.2027).
export const STANY = Object.freeze({
  gotowe: 'gotowe',
  'do-poprawy': 'do poprawy',
  'nie-sprawdzono': 'nie sprawdzono',
  dobrze: 'dobrze',
  wystarczajaco: 'wystarczająco',
  niesprawdzona: 'niesprawdzona',
  'nie-dziala': 'nie działa',
});

export const POZYCJE = Object.freeze({
  przegladarka: 'przeglądarka',
  okno: 'szerokość okna',
  dzwiek: 'dźwięk',
  plynnosc: 'płynność obrazu',
  sterownik: 'sterownik',
});

export const SYSTEMY = Object.freeze({
  windows: 'Windows', macos: 'macOS', linux: 'Linux', chromeos: 'ChromeOS', android: 'Android', ios: 'iPhone albo iPad', inny: 'inny system',
});

/** Przyczyny „do poprawy” – co zrobić. */
export const PRZYCZYNY = Object.freeze({
  'telefon-tablet': 'Symulator nie działa na telefonie ani tablecie. Otwórz tę stronę na komputerze.',
  'brak-https': 'Połączenie ze stroną nie jest bezpieczne. Otwórz adres zaczynający się od https://.',
  'brak-web-serial': 'Ta przeglądarka nie połączy się z kontrolerem. Użyj aktualnej wersji Chrome albo Edge.',
  'przegladarka-niesprawdzona': 'Ta przeglądarka jest niesprawdzona. Użyj Chrome albo Edge.',
  'waskie-okno': 'Okno jest za wąskie. Powiększ okno przeglądarki.',
  'brak-dzwieku': 'Nie słychać dźwięku. Sprawdź głośność komputera, głośniki albo słuchawki i czy karta nie jest wyciszona.',
  'dzwiek-niedostepny': 'Przeglądarka nie uruchomiła dźwięku. Odśwież stronę i spróbuj ponownie.',
  'malo-klatek': 'Obraz nie jest płynny. Podłącz zasilacz, zamknij inne programy i powtórz pomiar.',
  'brak-webgl': 'Przeglądarka nie uruchomiła grafiki 3D. Zaktualizuj przeglądarkę, uruchom ponownie komputer i powtórz pomiar.',
  'brak-sterownika': 'Zainstaluj sterownik kontrolera według instrukcji.',
  'polaczenie-zajety': 'Nie udało się otworzyć portu kontrolera.',
  'polaczenie-brak-danych': 'Kontroler nie wysyła danych z drążków.',
  'polaczenie-odlaczony': 'Kontroler jest odłączony, a test nie jest skończony.',
  'krok-srodek': 'Puszczone drążki albo kółko nie wracają do środka.',
  'krok-lewy-gora': 'Lewy drążek nie działa w górę.',
  'krok-lewy-dol': 'Lewy drążek nie działa w dół.',
  'krok-lewy-lewo': 'Lewy drążek nie działa w lewo.',
  'krok-lewy-prawo': 'Lewy drążek nie działa w prawo.',
  'krok-prawy-gora': 'Prawy drążek nie działa w górę.',
  'krok-prawy-dol': 'Prawy drążek nie działa w dół.',
  'krok-prawy-lewo': 'Prawy drążek nie działa w lewo.',
  'krok-prawy-prawo': 'Prawy drążek nie działa w prawo.',
  'krok-kolko': 'Kółko kamery nie dochodzi do obu końców.',
});

/** Nazwy kroków na liście i w zdaniu „Wykryto: …”. */
export const NAZWY_KROKOW = Object.freeze({
  srodek: 'środek',
  'lewy-gora': 'lewy drążek w górę',
  'lewy-dol': 'lewy drążek w dół',
  'lewy-lewo': 'lewy drążek w lewo',
  'lewy-prawo': 'lewy drążek w prawo',
  'prawy-gora': 'prawy drążek w górę',
  'prawy-dol': 'prawy drążek w dół',
  'prawy-lewo': 'prawy drążek w lewo',
  'prawy-prawo': 'prawy drążek w prawo',
  kolko: 'kółko kamery',
});

export const NAZWY_OSI = Object.freeze({
  LY: 'lewy drążek góra–dół', LX: 'lewy drążek lewo–prawo', RY: 'prawy drążek góra–dół', RX: 'prawy drążek lewo–prawo', CAM: 'kółko kamery',
});

export const TEKSTY = Object.freeze({
  przegladarka: '{SYSTEM}, {PRZEGLADARKA}',
  przegladarkaInna: 'inna przeglądarka',
  okno: 'Szerokość okna: {N} px. Potrzeba co najmniej {MIN} px.',
  doSprawdzenia: 'Zostało do sprawdzenia: {LISTA}.',
  doZrobieniaB: 'Zostało: dokończ test drążków i kółka.',
  doOdpowiedzi: 'Zostało: odpowiedz na pytanie o ruch punktu.',

  dzwiekGra: 'Odtwarzam dźwięk drona…',
  dzwiekPytanie: 'Czy było słychać dźwięk?',
  dzwiekSlychac: 'Dźwięk słychać.',

  pomiarLadowanie: 'Wczytuję scenę…',
  pomiarTrwa: 'Pomiar trwa 10 sekund. Nie zmieniaj karty ani okna.',
  pomiarWynik: 'Średnio {KLS} kl./s. 95% klatek trwa najwyżej {MS} ms.',
  pomiarTlo: 'Pomiar nieważny – karta była w tle. Powtórz pomiar i nie zmieniaj karty.',
  pomiarPrzerwany: 'Pomiar przerwany.',
  pomiarBlad: 'Nie udało się wczytać sceny. Odśwież stronę i spróbuj ponownie.',

  sterownikPotwierdzony: 'Sterownik działa – test kontrolera jest zaliczony.',

  brak: 'Kontroler niepołączony.',
  laczenie: 'Łączę…',
  ok: 'Kontroler połączony.',
  zajety: 'Nie udało się otworzyć portu. Zwykle używa go inny program: zamknij DJI Assistant 2 i inne karty z symulatorem, potem kliknij „Połącz”.',
  'brak-danych': 'Brak danych z drążków. Sprawdź, czy kontroler jest włączony. Jeśli jest, to zły port: kliknij „Połącz” i wybierz drugi port.',
  odlaczony: 'Kontroler odłączony. Podłącz kabel, a potem wyłącz i włącz kontroler. Jeśli strona nie połączy się sama, kliknij „Połącz”.',
  anulowany: 'Nie wybrano portu. Kliknij „Połącz” i wybierz port z listy.',
  blad: 'Nie udało się połączyć. Odłącz i podłącz kabel, wyłącz i włącz kontroler, potem kliknij „Połącz”.',
  innyKontroler: 'Wynik części B wyczyszczony. Podłącz drugi kontroler, włącz go i kliknij „Połącz”.',

  krokSrodek: 'Puść oba drążki i kółko kamery. Poczekaj chwilę.',
  krokKierunek: 'Wychyl do końca: {KROK}.',
  krokKolko: 'Obróć kółko kamery do końca w jedną stronę, potem w drugą.',
  krokKolkoPol: 'Jeden koniec zaliczony. Teraz obróć kółko do końca w drugą stronę.',
  krokPowrot: 'Puść drążki i kółko – mają wrócić do środka.',
  krokKoniec: 'Test drążków i kółka skończony.',
  krokWstrzymany: 'Test wstrzymany. Możesz go dokończyć albo zacząć od nowa.',
  krokCzeka: 'Test ruszy po połączeniu kontrolera.',
  krokTeraz: 'teraz',
  pozaSrodkiem: 'Poza środkiem: {LISTA}. Puść drążki i kółko. Jeśli to nie pomaga, kliknij „Nie działa”.',
  wykryto: 'Wykryto: {WYKRYTO}. Jeśli ruszasz właściwym drążkiem albo kółkiem, kliknij „Nie działa”.',
});

/** „{NAZWA}” → wartość. */
export const wstaw = (tekst, dane) => tekst.replace(/\{([A-Z]+)\}/g, (_, k) => String(dane[k]));
