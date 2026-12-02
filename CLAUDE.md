# Groh! – instruktioner för Claude

Groh! är en svensk app för att hålla koll på fröer och odling: fröinventering, såkalender och (från 2027) Lilla akademin för växtkännedom. Produktägare och designer är Linnéa. Planen för 2027 finns i dokumentet "Groh! – backlog 2027" och uppgifterna på tavlan "Groh! uppgifter 2027".

Skriv till Linnéa på svenska. Kod, variabelnamn och commit-meddelanden får vara på engelska, men allt användaren ser är på svenska.

## Stack och struktur

- React 19 + Vite, PWA. All appkod ligger i `app/`.
- Supabase för databas och inloggning (`app/src/lib/supabase.js`).
- Netlify för hosting och serverfunktioner (`app/netlify/functions/`), live på grooh.netlify.app.
- AI-anrop går via Netlify-funktionerna mot Anthropics API, aldrig direkt från klienten. Nyckeln ligger i Netlifys miljövariabler (`ANTHROPIC_API_KEY`). Modellerna ställs in i `app/netlify/lib/models.js`.
- Frö-uppslag sparas per art i de delade tabellerna `plant_facts` och `plant_names`. Bara serverfunktionerna skriver dit, med `SUPABASE_SERVICE_ROLE_KEY` (hemlig, finns bara i Netlify). Fakta har status `ai_draft` eller `reviewed` och rättas i Table Editor.
- Odlingszonen (1–8, visas som I–VIII) sparas i användarens `user_metadata.zone` via `app/src/lib/zone.js`. Zon II antas tills användaren valt. Serverfunktionerna läser zonen från den verifierade användaren.
- Växtkategorier (åtta stycken, se `app/netlify/lib/categories.js`) sparas per art i `species_categories` och hämtas via `/api/categorize`. Ikonerna ligger som SVG-filer i `app/src/assets/icons/categories/` (tillfälligt Phosphor) och visas med `CategoryIcon`.
- Höstbokslut (`app/src/pages/Review.jsx`, `app/src/lib/review.js`): sparar hur årets sådder gick i `season_reviews` (egna rader per användare), nollställer sådden på fröet och flyttar det som blev inget till Komposten (arkiverade fröer, fliken i Fröarkivet). September–december gäller det årets säsong (`reviewSeason`). Glömde man det visar startsidan från januari till augusti "Förra året är inte avslutat", och bokslutssidan har då **Börja om utan bokslut** (`resetPending`: nollställer bara fröer sådda den säsongen, sparar inget i `season_reviews`). Årets sådd byter till nästa säsong redan 1 september (höstsådd hamnar rätt); det är medvetet, och vi tar det reaktivt om odlarna saknar årets översikt under skörden.
- Tak för AI-anrop: `useAiQuota` i `app/netlify/lib/db.js` räknar varje riktigt AI-anrop per användare och dag i `ai_usage` (standard 100, ändras med `AI_DAILY_LIMIT` i Netlify). Sparade svar räknas inte. Nya AI-funktioner ska anropa `useAiQuota` före anropet till Anthropic.
- Skanning av fröpåsar: `app/netlify/functions/scan-packet.js` läser fram- och baksidesfoto med `SCAN_MODEL` (räknas mot AI-taket) och sparar ingenting själv. Appen komprimerar fotot (`lib/photo.js`), laddar upp till `seed-packets`, sparar AI:ns läsning orörd och användarens rättningar (`lib/scan.js`) och skapar fröet först när användaren bekräftat. Det finns en enda ingång, **Fotografera fröpåsar** på Lägg till frö, som går till `pages/BatchScan.jsx` för en påse eller flera.
- Skanningsflödet (`pages/BatchScan.jsx`): en eller upp till 12 påsar. Hittas bara en påse går appen direkt till granskningen och sparar därifrån, utan listan. Standard är **gruppfoto**: alla framsidor på ett foto, sedan vänds påsarna på plats och alla baksidor fotas. `netlify/functions/detect-packets.js` hittar påsarna i en nedskalad kopia (AI:n skalar ändå ner till ~1568 px) och svarar med rutor (0–1). Appen klipper ut varje påse ur originalfotot i full upplösning (`lib/photo.js`: `loadSource`, `forDetection`, `cropPhoto`), ordnar dem i läsordning och parar ihop baksidor efter läge relativt alla påsars område (`lib/pairing.js`). Användaren ser numrerade rutor och kan ta om fotot. Alternativet **påse för påse**: framsidorna först, sedan baksidan per påse (appen visar vilken påse). Varje påse läses för sig med `scan-packet` (tre parallellt) och AI:n svarar `back_matches` om baksidan verkar höra till en annan påse; användaren kan byta baksida mellan två påsar. Fotona laddas upp före läsningen och påsen sparas även om läsningen misslyckas. Efter läsningen har skanningen status `reviewing` och kan fortsättas senare från Lägg till frö (`findOpenScan`, `loadScanItems`, `downloadPhoto`). Granskningsformuläret är gemensamt: `components/PacketForm.jsx` och `lib/scanForm.js`. Skanningssidorna laddas lat (`lazy`) så att startsidan förblir lätt.
- Dubbletter vid skanning (`lib/duplicates.js`, `components/DuplicateChoice.jsx`): en läst påse jämförs med användarens fröer (latinskt namn eller svenskt namn + sort, utan hänsyn till skiftläge och citattecken; saknar ett frö sort räknas det som samma) och med tidigare påsar i samma batch. Appen slår aldrig ihop själv. Användaren väljer **Komplettera det du har** (förval när det befintliga fröet saknar påsfoto) eller **Spara som ny påse** (förval annars). Komplettering fyller bara tomma fält (`mergePatch`): namn, anteckningar, betyg, sådatum och fas ändras aldrig, och ja/nej-fält sätts bara till ja.
- Fröets sida (`pages/SeedDetail.jsx`, korten i `components/SeedFacts.jsx`): visar påsfotona (tillfälliga länkar ur `seed-packets`), sådata enligt `sowingFor` (påsen först, sortens värden AI-märkta) och artens råd ur `plant_facts`. `lib/plantData.js` läser det som finns; saknas arten, eller har påsen en sort utan koppling, anropas `/api/link-variety` en gång. Den slår upp arten (samma uppslag som `/api/ai-lookup`, i `netlify/lib/lookup.js`), skapar sorten i `plant_varieties` utan sådata (fylls i fas 2) och appen sparar `variety_key` på fröet.
- AI i Groh! (`pages/AiInfo.jsx`, Profil → AI i Groh!): var AI används, vad som skickas vart, och samtycket. Samtycke krävs innan fröpåsarnas foton skickas till AI: `lib/aiConsent.js` sparar datumet i `user_metadata.ai_photo_consent`, `ensurePhotoConsent()` visar frågan (`components/AiConsentDialog.jsx`, monterad i App) och `lib/scan.js` skickar inga foton utan ja. Ändras något i hur AI används ska AI-sidan uppdateras samtidigt.
- Radera konto (`components/DeleteAccount.jsx` i Profil, `netlify/functions/delete-account.js`): kräver `{ confirm: 'RADERA' }`. Servern tar bort påsfotona i `seed-packets/<user_id>/`, odlingsloggar, skördar, plantor, fröer och platser (tabellerna utan cascade mot användaren) och sist användaren via Auth admin, så att skanningar, höstbokslut och AI-räknaren följer med. Delad växtdata ligger kvar. Nya tabeller med användardata ska ha `on delete cascade` mot `auth.users`, annars måste de läggas till här.
- Publika sidor utan inloggning: `app/public/integritet/index.html` (integritetspolicy) och `app/public/support/index.html`, med `app/public/sidor.css`. Länkas från inloggningen och Profil, och är länkarna som App Store och Google Play behöver. Ändras vilka uppgifter som sparas eller vilka tjänster som används ska policyn uppdateras samtidigt.
- Årets sådd (fas 2, migrering `20261127090000_sowing_plan.sql`): en rad i `plants` per frö och säsong (`season`, `template`: `indoor`, `direct` eller `bulb`), det som hänt i `plant_steps` (`done_date`, `planned_date` när användaren flyttat ett datum, anteckning). Planerade datum räknas ut i `lib/timeline.js` från mallen, sådata (`sowingFor`) och sista frostdatum (zonens ungefärliga i `LAST_FROST_BY_ZONE`, 50 % sannolikhet, avstämt mot hortuli.com för fyra orter, eller användarens eget i `user_metadata.last_frost`, 'MM-DD'); gjorda och flyttade steg styr stegen efter, och frostkänsliga planteras aldrig ut före frost. `lib/sowing.js` läser och sparar, och uppdaterar fröets `sown_date` och `current_phase` så att startsidan och kalendern stämmer. Visas i `components/SeasonCard.jsx` på fröets sida och på sidan `pages/SowingPlan.jsx` (Planera på startsidan). Frostdatum ändras i Profil (`components/FrostSetting.jsx`).
- Odlingskärl och sådagar (fas 2, migrering `20261128090000_containers_and_sowings.sql`, `lib/containers.js`): `containers` är användarens kärl (`kind`: `pot`, `tray` med `slots` platser, eller `bed` för friland/pallkrage), med färgdutt (`color`, visas med `--mark-*`-tokens via `components/MarkDot.jsx`) och valfritt namn, annars t.ex. "Gula brättet". Kärlen finns kvar mellan åren; `archived_at` lägger undan. `sowings` är en sådag i ett kärl (`sown_date`). Plantan (`plants`) får `sowing_id` och `slots` (platsnummer, layouten bestämmer odlaren). Sidan `pages/SowingDay.jsx` (Sådag på Årets sådd): välj eller skapa kärl, fyll platserna med fröer i såordning, spara (markerar sådd gjord). Kärl är inte obligatoriska: **Utan kärl** (`sowWithoutContainer` i `lib/sowing.js`) markerar bara sådden på årets planta, utan rad i `sowings`; groningskollen visas då i I dag i stället för under I kärlen. Årets sådd visar "I kärlen" per sådd med dag N och en regelbaserad väntetext (`waitingText`, från groningstiden, ingen AI). En planta räknas som kvar i kärlet tills den skolats om, planterats ut eller gallrats, eller tills fröet fått sitt höstbokslut för plantans säsong (`season_reviews`), eller senast från januari året efter, så att gamla plantor inte tar platser nästa vår.
- Gro-resor (`lib/journeys.js`, migrering `20261129090000_journeys_and_log.sql`): en resa är samma frö sått samma dag, också i olika kärl (nyckel `seed_id|sådatum`). Resan räknas fram ur `plants` och `plant_steps` och sparas inte för sig; ett steg på resan sparas på alla dess plantor (`setJourneyStep`, `setJourneyPhase`). OG-faserna (Frö → Grodd → Växer → Mogen) räknas fram ur stegen (`PHASE_OF_STEP`), med steget `mature` (blommar eller skördas, inget planerat datum) för Mogen. Trycker man på en fas sparas fasens steg och senare steg ångras om man går bakåt. Fröets sida visar en `JourneyCard` per resa; fröer utan resor visar de gamla faserna på `seeds.current_phase`. Kärlrutorna (`ContainerCards`) markerar grott för hela resan med ett tryck på fröet, och rutan under länkar till fröets sida på rätt resa (`seed._journey`), där man ändrar eller ångrar.
- Snabbloggen (`lib/growthLog.js`, `components/JourneyLog.jsx`): anteckning, förhållanden (`conditions`: cold, warm, dry, wet, low_light, poor_germination, pests) och foto per resa, i `growth_logs` på resans första planta. Fotona komprimeras som påsfotona och ligger i `seed-packets/<user_id>/logs/<plant_id>/`, så de raderas med kontot. Inget i loggen skickas till AI.
- Påminnelser (fas 2, migrering `20261201090000_push_subscriptions.sql`): samlade pushnotiser via web push, aldrig en per frö. Appen är installerbar (`public/manifest.webmanifest`, ikoner i `public/icons/`, tillfälliga) och `public/sw.js` visar notiserna och cachar ingenting. `lib/push.js` prenumererar och sparar enheten i `push_subscriptions` (endpoint och nycklar, cascade mot användaren); valet `weekly`/`daily` ligger i `user_metadata.reminders`. Profil → Påminnelser (`components/ReminderSetting.jsx`) slår på/av och skickar en test (`/api/push-test`). Utloggning tar bort enheten. Innehållet räknas i `lib/reminderDigest.js` (ren, delas med servern via `lib/plantTimeline.js`): nästa steg per plantering som är dags eller försenat högst 14 dagar (groningskollen är steget `germinate`, så den finns bara när något väntar på att gro), och månadens säsongstips ur `season_tips` i månadens första påminnelse, AI-märkt. Inget aktuellt = ingen notis. `netlify/functions/send-reminders.js` körs kl. 06 UTC varje dag: veckovis går ut på måndagar, daglig bara när något är dags i dag. Ingen AI. På iPhone krävs att appen ligger på hemskärmen (iOS 16.4+). Nycklar i Netlify: `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. När appen byggs med Capacitor byts leveransen till APNs/FCM, men innehållet och inställningarna är desamma.
- Första start (`components/WelcomeCard.jsx` på startsidan): tre steg, ett i taget: bara det första som inte är gjort visar text och en primärknapp (välj odlingszon med ZonePicker direkt i kortet, startsidans tips laddas om; lägg in fröer, som går att hoppa över med `user_metadata.welcome_skip_seeds`; planera årets sådd). Försvinner när allt är gjort eller med "Dölj välkomstkortet" (`user_metadata.welcome_done`). Startsidan har ingen rad om antal fröer under loggan. Inloggningen (`pages/Login.jsx`) är ett formulär med riktiga etiketter, tillgängliga flikar och begripliga fel; utan e-postbekräftelse (dev) loggas man in direkt efter Skapa konto.
- Synpunkter (migrering `20261202090000_feedback.sql`, `lib/feedback.js`, `components/FeedbackForm.jsx` i Profil): tabellen `feedback` (meddelande, sida, användare, cascade). Användare kan bara skicka, inte läsa; Linnéa läser i Table Editor.
- Lilla akademin (fas 3, migrering `20261202150000_lilla_akademin.sql`, fliken Akademin, `pages/Academy.jsx`, delarna i `components/academy/`, logiken i `lib/academy.js`, stilar i `styles/academy.css`). Byggd efter grunderna i trädgårdsmästarutbildningarna (Enköping, Campus Nynäshamn, Gunnebo, Trädgårdsakademin), i en hemmaodlares takt. Fyra delar: **Lärstigen**, sex kapitel (fröet, jorden, sådden, plantans första tid, livet ute, fröskörden) med Läs, Prova i din odling (länk in i appen) och Testa dig (tre frågor). Innehållet ligger i `lib/academyContent.js`, är skrivet av AI och märkt tills Linnéa satt `status: 'reviewed'` per kapitel. Kapitlet som passar årstiden märks "Passar nu" (`chapterForMonth`). **Namn och familjer** (växtkännedomen, största blocket i utbildningarna): användarens egna fröer (utom komposten) grupperade efter familj, och Öva familjerna med upprepning i Leitnerlådor. Familjen hämtas ur Wikidata (CC0) utan AI av `/api/lesson` med `action: 'families'` (`netlify/lib/wikidata.js`, högst 12 arter per anrop) och sparas på `plant_facts` (`family`, `family_sv`, `wikidata_id`, `family_source`, `family_checked_at`). **Lär känna dina fröer**: fördjupningar valda efter artens behov (förbehandling, frostkänslig, annars ursprung och släkt), som öppnar artens lektion. Lektionstexten (ursprung, historia, jord och läge) skrivs av AI i egna ord först när någon öppnar den (`action: 'lesson'`, räknas mot AI-taket), sparas per art i `species_lessons` med status `ai_draft`/`reviewed` och delas. **Lär med händerna**: övningar (`EXERCISES`), först groningstestet. Framstegen (lästa kapitel, lådorna) ligger i `user_metadata.academy`. Inga texter kopieras från Artfakta, kursplaner eller andra källor (inga avtal eller abonnemang i utvecklingsfasen, se dokumentet "Lilla akademin – källor och villkor"). Växtbingon kommer senare.
- Kalendertips sparas på samma sätt: `season_tips` (säsongstext och allmänna tips per zon och månad) och `species_tips` (ett tips per art, zon, månad och fas).

Lokalt behövs `app/.env` med Supabase-adress och nyckel. Kopiera `app/.env.example` och fyll i värdena. I produktion ligger samma variabler i Netlify.

Kommandon (kör i `app/`):

```
npm install
npm run dev     # localhost:5173
npm run build
npm run lint
```

## Principer som gäller allt

1. **Öppenhet med AI.** Allt AI-genererat (uppslag, tips, faktakort, illustrationer) märks synligt i gränssnittet. Det AI:n har läst eller föreslagit ska användaren kunna granska och rätta innan det sparas.
2. **Räkna ut en gång och dela.** Uppslag och illustrationer sparas per sort och delas mellan användare. Säsongstips genereras per odlingszon och vecka, inte per användare. Gör inget AI-anrop om svaret redan finns sparat.
3. **Minsta modell som räcker** för uppgiften. Begränsa `max_tokens`.
4. **Lätt app.** Bilder i WebP och rätt storlek, komprimera foton vid uppladdning, fungera på äldre telefoner.
5. **Lugnt tempo.** Inga notiser per frö, utan samlade påminnelser. Ingen oändlig scroll.
6. **Så lite data som möjligt.** Spara bara det appen behöver. Hellre odlingszon än plats: zonen ger rimliga datum utan att vara en personuppgift. Gäller tills användarna efterfrågar något annat; ändras det ska integritetspolicyn uppdateras samtidigt.

## Databas

Projektet ligger i Supabase-regionen Stockholm (eu-north-1). Grundschemat finns i `supabase/migrations/20261028000000_initial_schema.sql`. Nya ändringar görs som migreringsfiler i `supabase/migrations/` med Supabase CLI, så att schemat finns i repot. Varje ny tabell ska ha Row Level Security påslaget och policyer som begränsar läsning och skrivning till rätt användare.

Två Supabase-projekt i organisationen `groh` (gratisplanen):

- **`groh`** (`jmpjiyriitkiuvltzvcn`): produktion, grooh.netlify.app. Saknar migreringshistorik (migreringarna kördes för hand före december 2026), men schemat är jämfört och identiskt med dev per 1 december 2026.
- **`groh-dev`** (`tyssbgleooqsaeddghsx`): utveckling, alla migreringar körda i ordning. Netlify ger deploy previews och branch deploys dev-databasens värden för `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` och `SUPABASE_SERVICE_ROLE_KEY`; produktionen har sina egna. Pausas efter en vecka utan aktivitet (väcks i Supabase). När appen går mot groh-dev visar `components/TestBanner.jsx` ett band överst, "Testmiljö, inte dina riktiga fröer" (känns igen på projektets adress, ingen extra variabel). E-postbekräftelse är avstängd så att testkonton fungerar direkt.

Arbetsgång för schemaändringar: migreringsfilen körs först i `groh-dev`, testas i previewn, och körs i `groh` först när Linnéa slår ihop PR:en. Ändra aldrig produktionen direkt.

### Växtdatamodellen (fas 1)

Se `supabase/migrations/20261030120000_plant_data_model.sql`.

- **Delat, per art:** `plant_facts` (latinskt namn, svenskt namn, familj) med kategorin i `species_categories`.
- **Delat, per sort:** `plant_varieties`, nyckel `'<artnyckel>|<sortnamn normaliserat>'`. Sådata (såmånader inne/ute, groningstid, sådjup, ljusgroning) och utseende (höjd, bredd, blomfärg, blomningsmånader). Nyckeln är också bildnyckel för illustrationen, med artens bild som reserv. Bara serverfunktionerna skriver.
- **Användarens fröpåse:** `seeds` med `variety_key`, `cultivar`, `supplier`, `packed_for_season` (årgång), `best_before`, `amount` (`full`, `half`, `little`, `empty`, ungefärligt med flit), påsens egna sådata i samma kolumnnamn som sorten, `front_photo_path`, `back_photo_path` och `source` (`manual`/`scan`).
- **Påsen gäller:** det som står på påsen går före sortens delade data, som bara fyller i det som saknas. Använd `sowingFor(seed, variety)` i `app/src/lib/packet.js`, som också säger var varje uppgift kommer ifrån (för AI-märkningen).
- **Skanning:** `seed_scans` (ett batchläge, status `capturing` → `reviewing` → `done`) och `seed_scan_items` (en påse: fram- och baksidesfoto, `ai_reading` orörd, användarens `corrections` ovanpå, `status` och `seed_id` när påsen bekräftats). Går att pausa och fortsätta.
- **Påsfoton:** privat bucket `seed-packets`, en mapp per användare (`<user_id>/<scan_id>/<position>-front.webp`). Båda sidorna sparas. Komprimera till WebP före uppladdning, högst 2 MB.

## Bilder

Fröillustrationerna är i Haeckels manér och genereras för hand av Linnéa i ett ChatGPT-projekt. Generera aldrig nya illustrationer själv.

- Visning (`lib/seedImages.js`, `components/SeedImage.jsx`): listan över bilder hämtas en gång per besök. Ett frö får sortens bild (`variety_key`), annars artens (artnyckeln, latinskt namn eller svenskt namn via `plant_names`), annars en platshållare. En bild per sort, ingen bild per fas. AI-märkt på fröets sida och under fröarkivet. De gamla PNG-bilderna i `app/src/assets/` är borttagna (finns i git-historiken och som original i Supabase); startsidan och inloggningen har var sin WebP.
- Ny modell (migrering `20261126150000_seed_images.sql`): tabellen `seed_images` (bildnyckel = sortens nyckel, eller artens nyckel som reserv) och den publika bucketen `seed-images` med WebP i två storlekar och svårgissade filnamn. Originalen ligger i den privata bucketen `seed-image-originals`. Bara serverfunktionerna skriver; uppladdning kräver `app_metadata.role = 'admin'` och räknas som godkännande. Bilderna är AI-genererade och märks i appen (`made_with`).
- Uppladdning (`app/netlify/functions/seed-image.js`, sidan `pages/SeedImages.jsx` under Profil för admin): appen får en engångslänk och laddar upp originalet direkt till `seed-image-originals`, sedan gör `/api/seed-image` om det med sharp (`netlify/lib/normalize.js`: gör bakgrunden genomskinlig (behåller en genomskinlig, tar bort en enfärgad som hänger ihop med kanten, t.ex. svart från ChatGPT), beskär tom kant, centrerar i 3:4 med 8 % luft, WebP 480 och 1200 px men aldrig större än originalet). `action: 'reprocess'` gör om en bild från sitt sparade original (knappen "Gör om alla från originalen") och sparar raden. Admin sätts i Supabase: `raw_app_meta_data` med `{"role":"admin"}` på användaren.
- Kön och flera bilder på en gång (`pages/SeedImages.jsx`): `/api/seed-image` med `action: 'queue'` räknar alla användares fröer (utom komposten) med service role och svarar med sorter och arter utan egen bild, flest användare först (`netlify/lib/imageQueue.js`). Appen gissar sort från filnamnet (`potatis-cheri.png`) och laddar upp en bild i taget.
- Framåt: en enda planschbild per sort (frö, planta och blomma i samma bild), lagrad i Supabase Storage och kopplad via en bildnyckel (latinskt namn + sort, artens bild som reserv). Se avsnittet om fröbilder i backloggen.

## Design

Färger, typsnitt och radier finns som CSS-variabler i `app/src/styles/tokens.css`. Skriv aldrig hexkoder i komponenterna.

### Färger

- Färgskalan (december 2026): havre och terrakotta i ljust läge, mossa och jord i mörkt. Arbetsfördelningen gäller i båda lägena: **terrakotta (`--action`/`--on-action`) är det man gör** (primärknappar, `feature`-knappen), **mossa (`--accent`, `--accent-selected`, `--accent-soft`) är det man valt eller det som är gjort** (valda platser, chips, aktiv fas, gjorda steg), och **kärlets färg (`--mark-*`) är bara kärlets identitet** (dutten och platsrutorna, aldrig hela kortet). Ett valt tillstånd bärs aldrig bara av färg: vald plats har kontur och bock. `--text-accent` (terrakotta) är länkar, aktivt menyval och fokusmarkering. `--danger` är rödare än terrakottan så att Ta bort inte förväxlas med en primärknapp.
- Använd **rolltokens** (`--bg`, `--surface`, `--surface-muted`, `--surface-raised`, `--border`/`--border-color`, `--text`, `--text-muted`, `--text-subtle`, `--text-accent`, `--action`/`--on-action`, `--accent`/`--on-accent`, `--accent-soft`, `--accent-selected`, `--accent-border`, `--accent-icon-bg`, `--danger`, `--danger-text`, `--warn-*`, `--info-*`, `--feature-*`). Råpaletten (`--havre*`, `--terrakotta`, `--mossa*`, och de äldre `--salvia-*`, `--warm-*`) är bara byggstenar för rolltokens. De publika sidorna (`public/sidor.css`), `index.html` och manifestet har samma bakgrundsfärger som egna värden.
- Ljust/mörkt läge styrs av `data-theme` på `<html>` (sätts i App.jsx). Rolltokens byter värde själva, så sidor ska inte ta emot `dark` som prop eller ha egna `dark ? … : …`-färger.
- Kalendern sätter `data-season` och får `--season-accent` och `--season-secondary` plus egna ytor per årstid.
- Tillgänglighet styr: text ska klara WCAG AA (4,5:1, stor text 3:1) mot sin bakgrund i båda lägena. Sänk aldrig kontrasten med `opacity` på text. Nya färger kontrastkollas innan de läggs in.
- Ikoner (`Icon`, `CategoryIcon`) är SVG med `fill="currentColor"` och tar färg via `color`, gärna en token.

### Komponenter

Delade byggstenar i `app/src/components/ui.jsx` med stilar i `app/src/styles/components.css`. Använd dem i stället för egna inline-stilar.

- **Kort** är klasser: `card`, plus `card--compact`, `card--roomy`, `card--soft` (salvia), `card--muted` (utan kant) eller `card--feature` (salviakortet på startsidan). Ett klickbart kort är en `<button className="card">`, inte en `div` med `onClick`.
- **`Button`** med `variant`: `primary` (högst en per vy), `secondary` (standard), `ghost`, `danger`, `danger-ghost`, `link`, `feature`, `on-image`. `full` fyller bredden, `large` för huvudknappen. Minst 44px hög och med synlig fokusmarkering.
- **`SectionLabel`** för små versalrubriker ("Tillväxtfas"). Skriv texten med vanlig versal/gemen, CSS gör versalerna. Den är en `h2` (eller `as="h3"` inuti en sektion som redan har en rubrik).
- **Åtgärdsplattor** (`action-tile`, med `action-tile__icon`) är de salviagröna snabbknapparna på startsidan. `action-tile--wide` med `action-tile__text` och `action-tile__sub` ger en bred variant med ikonen till vänster, som "Fotografera fröpåsen".
- **Formulärfält** är klasser: `field` (omslag), `field-label`, `field-input`, `field-hint`, och `field-check` + `field-input--check` för "Kontrollera" när AI:n var osäker.
- **Valbara chips** är `<button className="chip">` i en `chips`-behållare, med `aria-pressed` (flerval) eller `role="radio"` + `aria-checked` (ett val).
- **Bilden är knappen** (riktning A, december 2026): i sådd- och kärlvyerna är fröets bild det man trycker på, inte en knapp bredvid. Ett väntande frö i kärlet markeras som grott med ett tryck; rutan under kärlet uppmanar "Tryck på en bild för att markera att fröet har grott" och leder efter ett tryck till fröets sida, där man ändrar (inga Ångra-knappar i det lilla kortet, det blir för pilligt). I I dag är bilden bocken (med en ring som visar det), och på tidslinjen är punkten vid nästa steg bocken medan steget självt öppnar datumen. I I dag och på tidslinjen visas `components/UndoRow.jsx` med Ångra efter ett tryck. Inga primärknappar för Gjort/Grott. Reservriktningar om användarna vill annat: B, en morgonrunda där vyerna bara visar och all avbockning sker i en egen checklista, och C, inget att trycka på förrän det är dags och då en enda fråga ("Syns chilin? Ja / Inte än").
- **`AiNote`** för all AI-märkning, med `status` `ai_draft` eller `reviewed` (se `lib/aiStatus.js` när flera texter visas samtidigt). `box` ger en salviaruta, `children` ersätter standardtexten.

### Typografi

Allt finns i `app/src/styles/typography.css`. Tre fria typsnitt (OFL), inbyggda i appen:

- **Reclame** (`--font-display`, klasser `t-display-s/m/l/xl`): sidrubriker, fröns namn och månaden. Aldrig under 22px.
- **Fraunces**, mjuk (`--font-heading`, `t-heading-s/heading/heading-l`, `t-prose`, `t-latin`): underrubriker (vikt 500), stämningstext (400) och latinska namn i kursiv.
- **Atkinson Hyperlegible Next** (`--font-body`, `t-body`, `t-small`, `t-caption`, `t-label`): all övrig text, knappar och fält.

Skriv aldrig typsnittsnamn eller egna storlekar direkt i koden, använd tokens eller klasserna. Lägg inte till typsnitt utan att kolla licensen: de ska vara fria för kommersiellt bruk och för inbäddning i webb och app.

## Mobil

- Sidans bakgrund (`--bg` på `<html>`) och `theme-color` följer ljust/mörkt läge via `data-theme` från App.jsx, så att ytan runt appen har samma färg.
- Fält har minst 16px text på pekskärmar, annars zoomar iPhone in och fastnar.
- Fasta element (menyn, knappar i botten) använder `env(safe-area-inset-*)` och får inte ha fast bredd större än skärmen.

## Arbetssätt

- En uppgift per gren. Små steg som går att testa i en deploy preview på telefonen.
- Fråga innan du ändrar databasschemat, tar bort data eller byter AI-modell.
- Berätta kort vad du ändrat och hur Linnéa testar det.

## Kända brister

- `npm run lint` har gamla fel i `pages/AddSeed.jsx` (`ToggleRow` skapas i render) och `netlify/lib/lookup.js` (`useAiQuota` tolkas som en React-hook). Påverkar inte bygget.
