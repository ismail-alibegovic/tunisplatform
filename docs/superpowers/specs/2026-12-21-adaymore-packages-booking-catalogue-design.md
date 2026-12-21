# Adaymore: paketi, rezervacija i katalog — dizajn

Datum: 21. 12. 2026. Status: čeka odobrenje Ismaila.

Oznake: **[Ismail]** = zadano; **[prijedlog]** = izbor izvođača koji Ismail može promijeniti;
**[čeka]** = poslovni podatak bez kojeg se radi dalje, uz oznaku da nije potvrđen.

## 1. Namjera

Gost koji ljetuje u Tunisu na telefonu odmah vidi paket, razumije da jedna cijena pokriva sve
navedene izlete i pošalje zahtjev bez traženja gdje se rezerviše. Zatim svaka zadržana ponuda
iz kataloga dobija stranicu koja stvarno opisuje izlet.

**Zašto sada.** Na živom sajtu (`6d119e0`, iPhone 13) paketi počinju tek poslije 9,7 ekrana.
Paket oglašen za 202 € nakon klika postaje 225 € i „Request a quote“, jer planer kreće s 2
odrasla, a popust traži 4.

**Gotovo je kad**
- paketi na telefonu počinju najkasnije na 1,5 ekrana;
- ista cijena stoji na kartici, stranici paketa, u zahtjevu i potvrdi za isti grad i sastav;
- od kartice paketa do poslanog zahtjeva gost ne prolazi kroz planer;
- nijedna aktivna stranica nema samo generičan opis bez oznake šta nedostaje;
- preview je provjeren na telefonu i poznat je commit koji služi.

**Van obima:** produkcija, domena, indeksiranje, stvarno plaćanje, stvarno slanje zahtjeva i
e-mailova, novi vizuelni identitet, konačno ime, pozivanje poljskog saradnika.

**Ne smije se desiti:** izmišljen podatak prikazan kao potvrđen; tekst ili fotografija preuzeti s
GetYourGuidea; povučena ponuda koja se vrati kroz paket, pretragu ili stari link; nestala ranija
rezervacija.

## 2. Polazna osnova

| Izvor | Šta se uzima | Šta se ne uzima |
|---|---|---|
| PR #7 `feature/tours-sans-soucis-catalogue` @ `0f3802e` | cijela grana, kao osnova | — |
| PR #6 `claude/ecstatic-cannon-t2hcsh` | `5987798` (kraći checkout i zahtjev za Circuit), `5ac3b03` (traka za pretragu na početnoj, isticanje paketa) | `181fa67`: briše 6 Djerba izleta koji odgovaraju zasebnim oglasima `t1135393`, `t804674`, `t1514241`, `t871495`, `t1134738`, `t869586` |
| PR #5 `feature/supplier-catalogue-complete` @ `a5a1af8` | evidencija po ID-ju (`data/supplier-inventory.json`) i 8 razrađenih stranica na šest jezika | ostale izmjene kataloga i cijena |

Rad ide na `claude/quirky-archimedes-jqhupy`. PR #5, #6 i #7 ostaju netaknuti. Preuzeti se testovi
usklađuju s katalogom iz PR #7, ne obrnuto.

## 3. Pristupi za rezervaciju paketa

1. **Na stranici paketa — izabrano [Ismail].** Najkraći put; traži novi obrazac.
2. Skraćeni planer: manje posla, ali gost ostaje na dugoj stranici s više od 50 izleta.
3. Obični checkout: isti koraci kao za izlet, ali je građen za jedan datum pa traži najveću preradu.

## 4. Pravilo o minimumu [Ismail]

Minimum je ukupan broj putnika koji treba da **polazak ide**. Nije uslov za cijenu i ne mora ga
ispuniti jedna rezervacija.

- Cijena paketa ista je za 1, 2 ili 4 osobe. Uslov `minimum` više ne ukida popust ni u planeru
  (`src/lib/packages.ts`, `pricePlan`). Ostali uslovi ostaju: svi izleti, isti grad, bez sudara
  datuma, cijena poznata.
- Paket bez zadanog minimuma zadržava cijenu, uz „minimum potvrđuje tim“.
- Tekst: „Polazak od ukupno 4 osobe. Možete se prijaviti i sami ili u paru.“
- Ispod minimuma u zahtjevu i potvrdi: „Ako se ne skupi dovoljno putnika, tim vam nudi drugi
  termin, VIP ili otkazivanje bez troška.“
- Dugme „Plan for 4 adults“ se uklanja. Preporučeni boravak ostaje odvojen podatak.
- Broj 4 i postoci popusta nose oznaku prijedloga dok ih operator ne potvrdi.

## 5. Stranica paketa i zahtjev

```
Osnove Tunisa
3 izleta u jednoj cijeni
202 € po osobi · iz Monastira      odvojeno 225 €, ušteda 23 €
Polazak od ukupno 4 osobe. Možete se prijaviti i sami ili u paru.

Polazak      [ Monastir v ]        <- mijenja cijenu odmah
Boravak      [ dolazak ] [ odlazak ]
Putnici      odrasli 2 · djeca 3–12: 0 · do 3: 0
Predloženi raspored
  uto 29. 12.  El Jem i Kairouan
  čet 31. 12.  Tunis, Kartaga i Sidi Bou Saïd
  sub  2. 1.   Dvodnevna Sahara
  [ Promijeni raspored u planeru ]
Ukupno       404 € za 2 odrasla
[ Nastavi na podatke ]
```

- Drugi korak je jedan ekran: ime, prezime, e-mail, telefon; opcionalno WhatsApp, hotel i napomena.
  „Hotel još ne znam“ je dovoljan izbor. Pregled s iznosom i dugmetom „Izmijeni“ ostaje vidljiv.
- Izmjena odabira i povratak unazad čuvaju unesene podatke, uključujući dugme preglednika.
- Raspored pravi postojeća logika planera. Ako izleti ne staju u boravak ili ne voze tih dana,
  stranica to kaže, predloži duži boravak i dopusti slanje: „raspored potvrđuje tim“.
- Prvo se nudi grad gosta. Ako paket iz njega ne ide, piše odakle ide.
- Dvodnevna Sahara nudi izbor hotel ili kamp samo gdje obje opcije postoje. Doplata se vidi odmah i
  ne ulazi u popust.
- Standard je zadan. VIP za paket ide kao upit iz istog obrasca, bez obećane cijene paketa.
- Djeca: 50% cijene svakog izleta iz kataloga, prikazano zasebno. Popust paketa na djecu se ne
  računa dok ga operator ne potvrdi. Uzrast do 3 godine ostaje „uz ponudu“.
- Na telefonu je dugme s iznosom u donjoj traci dok gost ne dođe do obrasca.
- Zahtjev koristi postojeći servis i `packageOffer` zapis. Potvrda kaže da je ovo demo, da ništa
  nije poslano operateru i šta bi tim potvrdio. Stari zapisi ostaju čitljivi.
- Kartica paketa ima **jedno** dugme koje vodi na stranicu paketa. „Rezerviši“ na stranici vodi na
  obrazac. Stari linkovi `/build-your-trip?package=…` nastavljaju raditi.

## 6. Početna

Redoslijed: hero, paketi, izbor po gradu/trajanju/sezoni, zatim postojeće sekcije.

- Hero zadržava fotografiju i stil. Naslov govori o koristi: više Tunisa, a i dalje vrijeme za hotel.
  Kratko ispod: jedna cijena za više izleta, vodiči s preko 20 godina iskustva. Glavna akcija je
  **Pogledaj pakete**, a pretraga izleta je druga.
- Tri kartice **[prijedlog]**: Osnove Tunisa (prvi put), Rimski Tunis (historija) i Kratki bijegovi
  od aprila do oktobra, odnosno Sahara i dalje od novembra do marta. Ako je izabrana Djerba, idu
  Djerba paketi.
- Kartica: naziv, broj i nazivi izleta, cijena po osobi za cijeli paket, grad te cijene, odvojena
  cijena i ušteda, minimum, dugme. Ušteda se računa iz stvarnih cijena i postotka paketa.
- Family Getaway i Family Days on Land ostaju povučeni.

## 7. Ostali tokovi rezervacije

- **Izlet:** checkout iz `5987798`. Kontakt, saputnici i pickup na jednom ekranu; hotel se može
  potvrditi kasnije.
- **Circuit:** zahtjev iz `5987798`, kalendar na svakom. Zadnji dan najkasnije 30. aprila. Pickup,
  satnicu i ručak dogovara vodič.
- **Plan your own:** dugme uz izračun i donja traka na telefonu ostaju; provjerava se da je jedno od
  njih uvijek dostupno kad plan ima izlet. „Book my plan“ već otvara zahtjev kad plan postoji.
  Kad nema plana, dugme „Book“ i dalje vodi na izlete.
- Optional extras se ne pojavljuju ni kroz ranije spremljene podatke.
- Gost iza svake cijene vidi osnovu (po osobi ili po grupi), a kod upita šta šalje i šta tim potvrđuje.

## 8. Katalog

Stanje na `0f3802e`: 60 ID-jeva; 18 postojećih stranica, 33 nove, 9 isključenih. Nove stranice imaju
opis od 112 do 213 znakova i jednu generičku uključenu stavku.

- Za **26 od 33** evidencija iz PR #5 sadrži stanice, uključeno i isključeno po ID-ju. Iz toga se
  pišu vlastiti opisi, program, mapa i lista uključenog. Osam razrađenih stranica se spaja u
  postojeće slugove iz PR #7, bez duplih URL-ova.
- Za **7** se zna samo kartica: `t1353618`, `t876561`, `t875987`, `t1054655`, `t1365297`, `t1150159`,
  `t1054623`. Ostaju na upit, s jasnim „program potvrđuje tim“, dok ne stignu sačuvane stranice u
  `getyourguide-source/`. Taj folder se ne objavljuje i ne commituje. GetYourGuide vraća 403
  automatskim zahtjevima i to se ne zaobilazi.
- Podatak iz oglasa je referenca, ne obećanje Adaymorea: uključeno nosi oznaku da ga tim potvrđuje.
- Circuits imaju program po danima. Nepoznat dan ostaje „dan po dogovoru s vodičem“.
- Galerija prikazuje samo stvarne lokacije. Kraća je ako nema dovoljno slika. Guellala, Krokodilski
  park i Lac Salé se provjeravaju zasebno. Izvor i licenca idu u `docs/ASSET-SOURCES.md`.
- `docs/DJERBA-SUPPLIER-INVENTORY.md` za svaki ID navodi URL, stanje opisa, mape, galerije i cijene i
  šta čeka potvrdu. Uskladi se i razlika: 64 jedinstvena ID-ja na karticama (PR #5) prema 60 (PR #7).
- Novi tekstovi postoje na EN, PL, BS, FR, DE i IT. Naziv varijante je svuda VIP.

**Povlačenje.** Popis iz zahtjeva ostaje. Povlače se i **[prijedlog]**
`three-day-sahara-camel-bivouac-trek` (cijeli program je hod i jahanje s karavanom) i `t1048528`
(ronjenje je jedina aktivnost). Provjera obuhvata katalog, kolekcije, početnu, cjenovnik, pretragu,
mapu, planer, spremljeno, poređenje i pakete. Direktan URL daje 404.

## 9. Cijene i pickup

- Cijene iz tabele u zahtjevu već stoje u podacima na `0f3802e` za navedeni grad i varijantu. Dobijaju
  test koji ih čuva i provjeru prikaza na kartici, detalju, cjenovniku i u checkoutu.
- Kamp ostaje 140 €, hotel 120 €. Zaseban šator za 120 € ne postoji u katalogu i ne dodaje se.
- Bez promjene, u popisu za potvrdu: 55 € za Tunis, 39 € Sousse–Kantaoui–Hergla, 80 € Sousse–Monastir,
  49 € Monastir pola dana, 3-Day Tozeur, `t1135058`, `t873790`.
- Tačan sat se prikazuje samo za potvrđenu kombinaciju. Djerba tabela za 2025. ostaje izvor, a gostu
  se piše da vodič potvrđuje pickup. Time se uklanja sadašnji prikaz sati na pet Djerba proizvoda.

## 10. Provjera

- Testovi prije koda za: cijenu paketa za 1, 2 i 4 osobe, raspored, djecu, zahtjev, povučene ponude,
  tabelu cijena i zadnji datum za Circuits.
- Typecheck, lint, i18n provjera, unit i relevantni E2E. 24 ranija pada se razvrstaju: stvarna greška,
  zastarjela pretpostavka ili nestabilan test. Test se mijenja samo uz zapisan razlog.
- Telefon, lokalno i na previewu: početna → paket → izbor → zahtjev, izlet, Circuit, Plan your own,
  povučena ponuda, promjena grada, hotel, korak unazad.
- Vercel za `0f3802e` nije napravio nijedan deployment (provjereno 21. 12. u 23:07 UTC), a GitHub je
  tada držao provjeru u redu čekanja. Prvi novi push pokazuje da li je zastoj trajan; ako jeste, uzrok
  se traži u integraciji prije novih pokušaja.

## 11. Redoslijed

1. **Preview 1:** osnova i preuzeti commitovi, pravilo o minimumu, stranica paketa, početna, tokovi
   rezervacije.
2. **Preview 2:** 26 stranica s podacima, 7 označenih, povlačenja, pickup, prijevodi, evidencija.
3. Završni izvještaj: commit, URL, šta je preuzeto, šta je provjereno na previewu a šta samo lokalno.

## 12. Čeka Ismaila ili Zohajra

Ništa od ovoga ne zaustavlja rad.

1. Minimum 4 i popusti 5–10% po paketu; računaju li se djeca; do kada tim javlja da polazak ne ide.
2. Smije li se gostu obećati drugi termin, VIP ili otkazivanje bez troška.
3. Otvorene cijene iz dijela 9.
4. Djerba pickup tabela za novu sezonu; dva naziva Meliá u Mahdiji.
5. Ostaju li na upit novogodišnji izleti `t1599784` i `t1608999`, katamaran `t869617` i brodske ture, s
   obzirom na to da su slične Adaymore ponude povučene.
6. Pravna provjera pravila za otkazivanje aranžmana prema gostima iz EU.
7. GitHub ime poljskog saradnika (`docs/POLISH-TRANSLATION-WORKFLOW.md` je spreman, nije aktiviran).
