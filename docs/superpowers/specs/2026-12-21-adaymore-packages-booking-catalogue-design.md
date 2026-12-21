# Adaymore: paketi, rezervacija i katalog — dizajn

Datum: 21. 12. 2026. Status: dopunjen poslije Ismailovih primjedbi, čeka odobrenje.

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
e-mailova, izmjena pravila o otkazivanju, novi vizuelni identitet, konačno ime, pozivanje poljskog saradnika.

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

## 4. Pravilo o 4 osobe [Ismail]

Uzor su javni uslovi konkurenta Depart Travel Services
(<https://depart-travel-services.com/en/terms-and-conditions/>, tačka 3.1, pročitano 21. 12. 2026):
izlet ide s najmanje 4 učesnika, u vozilu mogu biti i drugi putnici, a ako ih nije 4 i gost ne
prihvati doplatu, agencija može otkazati. Njihove cijene za pakete i Circuits su „za bazu od 4 osobe“.
Preuzima se pravilo, ne tekst.

- Važi za Standard izlete i pakete. VIP je zasebna vožnja, pa se na njega ne odnosi **[prijedlog]**.
- 4 je ukupan broj putnika na polasku, uključujući djecu **[prijedlog]**. Gost može poslati zahtjev
  za jednu ili dvije osobe.
- Cijena paketa ista je za svaki broj putnika. Uslov `minimum` više ne ukida popust.
- Tekst na izletu, paketu i u zahtjevu: „Polazak od najmanje 4 osobe. U vozilu vam se mogu pridružiti
  drugi putnici.“
- U zahtjevu ispod 4 osobe još i: „Ako se ne skupe 4 osobe, polazak je moguć uz doplatu ili se
  otkazuje.“ Iznos doplate se ne izmišlja, javlja ga tim.
- Sajt ne obećava drugi termin ni otkazivanje bez troška. Postojeći tekst o otkazivanju se ne mijenja.
- Dugme „Plan for 4 adults“ se uklanja. Preporučeni boravak ostaje odvojen podatak.

## 5. Stranica paketa i zahtjev

Paket je gotova ponuda sa sniženjem. **Gost ga ne može mijenjati [Ismail].** Bira samo grad polaska,
datume boravka i broj putnika.

```
Osnove Tunisa                                   -10%
3 izleta u jednoj cijeni
202 € po osobi    ~~225 €~~   · iz Monastira
Polazak od najmanje 4 osobe. U vozilu vam se mogu pridružiti drugi putnici.

U cijenu ulazi
  1  El Jem i Kairouan
  2  Tunis, Kartaga i Sidi Bou Saïd
  3  Dvodnevna Sahara

Polazak      [ Monastir v ]        <- mijenja cijenu odmah
Boravak      [ dolazak ] [ odlazak ]
Putnici      odrasli 2 · djeca do 12: 1
Ukupno       505 €   (2 x 202 € + 1 x 101 €)
[ Rezerviši paket ]
```

- Drugi korak je jedan ekran: ime, prezime, e-mail, telefon; opcionalno WhatsApp, hotel i napomena.
  „Hotel još ne znam“ je dovoljan izbor. Pregled s iznosom ostaje vidljiv.
- Promjena grada, datuma ili putnika i povratak unazad čuvaju unesene podatke.
- Dane izleta unutar boravka određuje tim. Stranica provjerava da paket staje u boravak i da izleti
  voze u tom periodu. Ako ne staju, to kaže i predloži duži boravak ili period u kojem paket ide.
- Nema izmjene izleta, prelaska na VIP ni izbora noćenja unutar paketa. Noćenje na kojem se zasniva
  cijena paketa piše u sadržaju.
- **Djeca do 12 godina, uključujući i 12, plaćaju 50% [Ismail]**, bez izuzetaka po uzrastu i bez
  oznake „čeka potvrdu“. U paketu je to 50% snižene cijene paketa. Isto pravilo važi za sve izlete i
  Circuits koji imaju cijenu. Tri VIP cijene koje odstupaju i prazna dječija polja se usklađuju.
- Na telefonu je dugme s iznosom u donjoj traci dok gost ne dođe do obrasca.
- Zahtjev koristi postojeći servis i `packageOffer` zapis. Potvrda kaže da je ovo demo i da ništa nije
  poslano operateru. Stari zapisi ostaju čitljivi.
- Kartica paketa ima **jedno** dugme koje vodi na stranicu paketa.

**Plan your own ostaje zaseban [Ismail].** U njemu gost slaže šta hoće po redovnim cijenama, bez popusta
paketa. Ako složi iste izlete kao gotov paket, planer pokaže link: „Ovo postoji kao paket za 202 €“
**[prijedlog]**. Stari linkovi `/build-your-trip?package=…` vode na stranicu paketa.

## 6. Početna: paketi su glavna reklama [Ismail]

Redoslijed: hero, paketi, izbor po gradu/trajanju/sezoni, zatim postojeće sekcije.

- **Hero** zadržava fotografiju i stil, ali reklamira pakete: više izleta u jednoj cijeni, najveće
  stvarno sniženje i najniža cijena paketa. Glavna akcija je **Pogledaj pakete**, pretraga izleta je
  druga. Kratko ispod: kraći izleti ostavljaju vrijeme za hotel, vodiči imaju preko 20 godina iskustva.
- **Paketi odmah ispod:** tri velike kartice, pa red sa svim ostalim aktivnim paketima i prekidač
  Obala / Djerba. Prve tri **[prijedlog]**: Osnove Tunisa, Rimski Tunis i sezonski paket (Kratki
  bijegovi od aprila do oktobra, Sahara i dalje od novembra do marta).
- Kartica: postotak sniženja, naziv, broj i nazivi izleta, precrtana odvojena cijena, cijena po osobi,
  grad te cijene, dugme. Sniženje se računa iz stvarnih cijena, pa se ne može razići sa stranicom paketa.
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

**Povlačenje.** Popis iz zahtjeva ostaje. `three-day-sahara-camel-bivouac-trek` i ronjenje `t1048528`
bili su samo kandidati. Ostaju, jer ih nudi i Depart. Provjera obuhvata katalog, kolekcije, početnu, cjenovnik, pretragu,
mapu, planer, spremljeno, poređenje i pakete. Direktan URL daje 404.

### Sve što nudi Depart [Ismail]

Uporedno je pregledano svih 90 zapisa njihove ponude i engleski dio sajta (21. 12. 2026). Isti izlet se
kod njih ponavlja po gradu i tipu. Adaymore pokriva većinu; nedostaje šest programa:

| Depart | Njihova cijena | Adaymore |
|---|---|---|
| Pijaca u Houmt Souku i riba s roštilja | 29 € | novi izlet, Djerba |
| Pijaca u Midounu fijakerom | 25 € | novi izlet, Djerba |
| Noć u Ksar Jouamaa | 150 € | novi dvodnevni izlet |
| Noć u beduinskim šatorima u Sabriji s Djerbe | 160 € | novi dvodnevni izlet |
| Pješačenje po jugu, 7 dana | 750–1150 €, po broju osoba i sezoni | novi Circuit |
| Cijeli Tunis, 13 dana | nije objavljena | novi Circuit |

- Novi programi imaju vlastiti tekst i licencirane slike. Konkurentski tekst, fotografije i brend se ne
  preuzimaju. Do cijene i potvrde operatera idu „na upit“.
- **Ne vraćaju se** quad, buggy, jahanje kamile i konja, jet ski i parasailing, uključujući sedmodnevni
  put s kamilama. Depart ih ima, ali ih je operator izričito tražio da se uklone.
- Hoteli, najam smještaja i organizacija događaja su zasebne usluge i ne ulaze u ovaj posao. Transfer i
  grupni upit već postoje.

## 9. Cijene i pickup

- Cijene iz tabele u zahtjevu već stoje u podacima na `0f3802e` za navedeni grad i varijantu. Dobijaju
  test koji ih čuva i provjeru prikaza na kartici, detalju, cjenovniku i u checkoutu.
- Kamp ostaje 140 €, hotel 120 €. Zaseban šator za 120 € ne postoji u katalogu i ne dodaje se.
- Bez promjene, u popisu za potvrdu: 55 € za Tunis, 39 € Sousse–Kantaoui–Hergla, 80 € Sousse–Monastir,
  49 € Monastir pola dana, 3-Day Tozeur, `t1135058`, `t873790`.
- Tačan sat se prikazuje samo za potvrđenu kombinaciju. Djerba tabela za 2025. ostaje izvor, a gostu
  se piše da vodič potvrđuje pickup. Time se uklanja sadašnji prikaz sati na pet Djerba proizvoda.

## 10. Provjera

- Testovi prije koda za: cijenu paketa za 1, 2 i 4 osobe, djecu do 12, zahtjev, stare linkove paketa, povučene ponude,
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
2. **Preview 2:** 26 stranica s podacima, 7 označenih, 6 programa po uzoru na Depart, povlačenja, pickup, prijevodi, evidencija.
3. Završni izvještaj: commit, URL, šta je preuzeto, šta je provjereno na previewu a šta samo lokalno.

## 12. Čeka Ismaila ili Zohajra

Ništa od ovoga ne zaustavlja rad.

1. Iznos doplate kad nema 4 osobe.
2. Cijene za šest novih programa i otvorene cijene iz dijela 9.
3. Popusti 5–10% po paketu su u podacima još označeni kao prijedlog.
4. Djerba pickup tabela za novu sezonu; dva naziva Meliá u Mahdiji.
5. Sedam GetYourGuide stranica iz dijela 8.
6. GitHub ime poljskog saradnika (`docs/POLISH-TRANSLATION-WORKFLOW.md` je spreman, nije aktiviran).
