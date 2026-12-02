// Lilla akademin: innehållet som är lika för alla. Lärstigen följer grunderna i
// trädgårdsmästarutbildningarna (växtbiologi, marklära, odling och skötsel) i en
// hemmaodlares takt; växtkännedomen (namn och familjer) byggs från användarens
// egna fröer i lib/academy.js.
//
// Texterna är skrivna av AI (Claude) i egna ord och ska granskas av Linnéa innan
// lansering. Ändra status till 'reviewed' per kapitel när det är granskat, så
// försvinner utkastmärkningen i appen.

export const CHAPTERS = [
  {
    id: 1,
    title: 'Fröets hemligheter',
    sub: 'Fröets delar, livskraft och frövila',
    status: 'ai_draft',
    sections: [
      {
        heading: 'Ett helt växtliv i en påse',
        text: 'Ett frö är en liten planta som väntar. Innerst ligger embryot, med anlag till rot, stam och de första bladen. Runt det finns en näringsreserv som räcker tills plantan kan ta energi från ljuset själv, och ytterst ett fröskal som skyddar mot uttorkning och skador.',
      },
      {
        heading: 'Hjärtbladen kommer först',
        text: 'När fröet gror kommer först roten och sedan hjärtbladen. De ser ofta helt annorlunda ut än växtens riktiga blad och lever på fröets egen näring. Först därefter kommer de riktiga bladen, som visar vilken växt det är.',
      },
      {
        heading: 'Livskraft och lagring',
        text: 'Frön åldras, och andelen som gror sjunker med åren. Hur fort beror på arten: lök och palsternacka tappar snabbt, medan tomat och många kålväxter håller i flera år. Svalt, mörkt och torrt är det som håller fröna vid liv längst.',
      },
      {
        heading: 'Frövila: när fröet väntar med flit',
        text: 'Vissa frön gror inte fast allt verkar rätt. Det kallas frövila och skyddar fröet från att gro vid fel tid på året. Ett hårt skal kan behöva blötläggas eller naggas, som hos luktärt. Andra frön behöver en period av kyla först, som om de har gått igenom en vinter.',
      },
    ],
    tryIt: { text: 'Titta på årgången på dina fröpåsar i Mina frön. De äldsta kan vara värda ett groningstest innan du sår.', action: 'seeds', label: 'Till Mina frön' },
    quiz: [
      { q: 'Vad är hjärtbladen?', options: ['Plantans första blad, som ofta ser annorlunda ut än de riktiga', 'Blad som växer ut från roten', 'Fröskalet när det har spruckit'], answer: 0 },
      { q: 'Hur håller sig frön bäst?', options: ['Varmt och ljust', 'Svalt, mörkt och torrt', 'Fuktigt i kylskåpet'], answer: 1 },
      { q: 'Varför blötlägger man ofta luktärter före sådd?', options: ['För att mjuka upp det hårda fröskalet', 'För att tvätta bort svamp', 'För att de ska gro långsammare'], answer: 0 },
    ],
  },
  {
    id: 2,
    title: 'Jord som ger liv',
    sub: 'Jordarter, näring och pH',
    status: 'ai_draft',
    sections: [
      {
        heading: 'Sand, mo och lera',
        text: 'Jordens mineraldel skiljs åt efter kornens storlek. Sand har stora korn, släpper igenom vatten snabbt och blir varm tidigt på våren. Lera har mycket små korn, håller kvar både vatten och näring men kan bli tät och kall. Mo och mjäla ligger däremellan.',
      },
      {
        heading: 'Mullen gör skillnaden',
        text: 'Mull är nedbrutet organiskt material, som kompost och gamla växtdelar. Den luckrar upp en lerjord, hjälper en sandjord att hålla vatten och ger mat åt allt liv i jorden. Att tillföra kompost är det enklaste sättet att förbättra nästan vilken jord som helst.',
      },
      {
        heading: 'Näring: kväve, fosfor och kalium',
        text: 'Kväve ger blad och tillväxt, fosfor hjälper rötter och unga plantor, och kalium behövs för blomning, frukt och motståndskraft. Grönsaker som växer snabbt och stort, som kål och squash, vill ha mycket näring. Rotfrukter och örter klarar sig ofta med mindre.',
      },
      {
        heading: 'pH och såjord',
        text: 'De flesta odlade växter trivs i svagt sur till neutral jord, ungefär pH 6–7. Blåbär och rhododendron vill ha surare jord. Till sådd används en fin, luftig och näringsfattig såjord, eftersom groddplantor inte tål starka näringar.',
      },
    ],
    tryIt: { text: 'Skriv i snabbloggen vilken jord du sådde i nästa gång. Då kan du jämföra vad som grodde bäst nästa år.', action: 'plan', label: 'Till Årets sådd' },
    quiz: [
      { q: 'Vilken jord håller bäst kvar vatten?', options: ['Sand', 'Lera', 'Grus'], answer: 1 },
      { q: 'Varför är såjord näringsfattig?', options: ['Den är billigare', 'Groddplantor tål inte starka näringar', 'Frön behöver ingen jord alls'], answer: 1 },
      { q: 'Vilket pH trivs de flesta odlade växter i?', options: ['Ungefär 4', 'Ungefär 6–7', 'Ungefär 9'], answer: 1 },
    ],
  },
  {
    id: 3,
    title: 'Sådd och groning',
    sub: 'Sådjup, temperatur och fukt',
    status: 'ai_draft',
    sections: [
      {
        heading: 'Hur djupt?',
        text: 'En tumregel är att så fröet två till tre gånger så djupt som det är stort. Stora frön som bönor och pumpor hamnar några centimeter ner, medan pyttesmå frön bara strös på ytan.',
      },
      {
        heading: 'Frön som vill ha ljus',
        text: 'Vissa frön behöver ljus för att gro och ska inte täckas med jord. De trycks lätt mot ytan och hålls fuktiga, till exempel med ett lock eller plast över. Står det ljusgroende på påsen gäller det fröet.',
      },
      {
        heading: 'Värme',
        text: 'Groningen styrs mycket av temperaturen. Värmeälskande växter som chili, tomat och aubergine gror bäst i 20–25 grader, medan sallat, spenat och många sommarblommor gror bra svalare. För varmt kan också stoppa groningen hos de svala sorterna.',
      },
      {
        heading: 'Jämn fukt',
        text: 'Jorden ska vara fuktig men inte blöt. Ett lock eller en plastpåse håller fukten tills fröna har grott, sedan tas det bort så att luften kan cirkulera. Torkar jorden ut mitt i groningen kan fröet dö.',
      },
    ],
    tryIt: { text: 'Planera en sådag och skriv ner sådatum, kärl och plats. Groningstiden räknas ut åt dig.', action: 'plan', label: 'Till Årets sådd' },
    quiz: [
      { q: 'Ungefär hur djupt sår man ett frö?', options: ['Två till tre gånger fröets storlek', 'Alltid en centimeter', 'Så djupt det går'], answer: 0 },
      { q: 'Hur sår man ett ljusgroende frö?', options: ['Täcker med ett tjockt lager jord', 'Trycker det lätt mot ytan utan att täcka', 'Lägger det i mörker'], answer: 1 },
      { q: 'Vid vilken temperatur gror chili bäst?', options: ['10–12 grader', '20–25 grader', '35–40 grader'], answer: 1 },
    ],
  },
  {
    id: 4,
    title: 'Plantans första tid',
    sub: 'Ljus, vattning och omskolning',
    status: 'ai_draft',
    sections: [
      {
        heading: 'Ljuset avgör',
        text: 'Får plantorna för lite ljus sträcker de sig mot det och blir långa, bleka och rangliga. Under vårvintern räcker ofta inte ett fönster, och då hjälper en växtlampa nära plantorna. Svalare temperatur gör också att de växer kompaktare.',
      },
      {
        heading: 'Vattna lagom',
        text: 'Det vanligaste felet är för mycket vatten. Låt ytan torka lite mellan vattningarna och vattna gärna underifrån. Ständigt blöt jord kan ge svampangrepp som får små plantor att vissna vid jordytan.',
      },
      {
        heading: 'Omskolning',
        text: 'När de första riktiga bladen har kommit är det dags att flytta plantan till en egen kruka med mer näring. Håll i ett blad, inte i stammen, eftersom ett blad kan ersättas men en skadad stam inte. Tomater kan sättas djupare än de stod, de bildar nya rötter längs stammen.',
      },
    ],
    tryIt: { text: 'Bocka av grott och omskolat på fröets gro-resa, så ser du nästa år hur lång tid det tog.', action: 'plan', label: 'Till Årets sådd' },
    quiz: [
      { q: 'Varför blir plantor långa och rangliga?', options: ['För mycket näring', 'För lite ljus', 'För kall jord'], answer: 1 },
      { q: 'När är det dags att skola om?', options: ['När hjärtbladen syns', 'När de första riktiga bladen har kommit', 'När plantan blommar'], answer: 1 },
      { q: 'Var håller man plantan när man skolar om?', options: ['I stammen', 'I ett blad', 'I roten'], answer: 1 },
    ],
  },
  {
    id: 5,
    title: 'Livet utomhus',
    sub: 'Avhärdning, växtplats och utplantering',
    status: 'ai_draft',
    sections: [
      {
        heading: 'Avhärdning',
        text: 'Plantor som vuxit inomhus är ovana vid sol, vind och kalla nätter. Under en eller två veckor får de vänja sig: först en stund i skugga och lä, sedan längre tid och mer sol, tills de kan stå ute dygnet runt.',
      },
      {
        heading: 'Sista frosten',
        text: 'Frostkänsliga växter som tomat, gurka, squash och dahlia ska ut först när risken för frost är över. När den är över beror på var du bor. Odlingszonen ger ett ungefärligt datum, men en sen frostnatt kan komma ändå, så håll koll på prognosen.',
      },
      {
        heading: 'Rätt växt på rätt plats',
        text: 'Varje växt har sina krav på läge: sol eller skugga, lä eller vind, torrt eller fuktigt. Härdigheten avgör om en flerårig växt klarar vintern i din zon. Planterar du efter växtens behov slipper du mycket arbete senare.',
      },
      {
        heading: 'Själva utplanteringen',
        text: 'Plantera helst en mulen dag eller på kvällen, så att plantorna slipper stark sol första dygnet. Vattna ordentligt både före och efter.',
      },
    ],
    tryIt: { text: 'Kolla att frostdatumet stämmer för dig. Det styr när tidslinjen föreslår utplantering.', action: 'profile', label: 'Till Profil' },
    quiz: [
      { q: 'Vad är avhärdning?', options: ['Att gradvis vänja plantan vid utomhusklimatet', 'Att låta jorden torka ut', 'Att klippa ner plantan'], answer: 0 },
      { q: 'När planteras frostkänsliga växter ut?', options: ['Så fort snön har smält', 'Efter sista frosten', 'I augusti'], answer: 1 },
      { q: 'Vilket väder är bäst för utplantering?', options: ['Stark sol mitt på dagen', 'Mulet, eller på kvällen', 'Hård vind'], answer: 1 },
    ],
  },
  {
    id: 6,
    title: 'Blomma, skörda, samla',
    sub: 'Pollinering, fröskörd och nästa säsong',
    status: 'ai_draft',
    sections: [
      {
        heading: 'Pollinering',
        text: 'För att bilda frukt och frö måste pollen flyttas till pistillen. Många växter pollineras av insekter, andra av vinden. Tomat, böna och ärt pollinerar oftast sig själva inom samma blomma, medan pumpor och squash korsar sig lätt med andra sorter i närheten.',
      },
      {
        heading: 'Spara egna frön',
        text: 'Låt några av de finaste plantorna gå i frö. Fröna ska mogna och torka på plantan så länge det går, sedan torkar du dem färdigt inomhus, rensar bort skräp och lägger dem i en påse märkt med namn, sort och år.',
      },
      {
        heading: 'Alla frön blir inte likadana',
        text: 'Frön från en F1-hybrid ger sällan plantor som liknar föräldern. Fröer från fröfasta sorter av självpollinerande växter blir däremot oftast som året innan. Det är därför fröbyten och gamla lokala sorter är så värdefulla.',
      },
      {
        heading: 'Avsluta säsongen',
        text: 'Skriv ner vad som gick bra och vad som inte gjorde det medan du minns. Det är där den egna kunskapen växer, år för år.',
      },
    ],
    tryIt: { text: 'Gör höstbokslutet för årets sådder. Det som blev inget hamnar i Komposten, och resten finns kvar till nästa år.', action: 'review', label: 'Till höstbokslutet' },
    quiz: [
      { q: 'Vad händer ofta med frön från en F1-hybrid?', options: ['De blir exakt som föräldern', 'Plantorna blir ofta inte som föräldern', 'De gror aldrig'], answer: 1 },
      { q: 'Vilka växter pollinerar oftast sig själva?', options: ['Tomat, böna och ärt', 'Pumpa och squash', 'Majs'], answer: 0 },
      { q: 'Vad skriver du på en påse med egna frön?', options: ['Bara datumet', 'Namn, sort och år', 'Ingenting, man minns ändå'], answer: 1 },
    ],
  },
]

// Vilket kapitel passar årstiden (månad 1–12)? Visas som "Passar nu".
const CHAPTER_BY_MONTH = { 1: 2, 2: 3, 3: 3, 4: 4, 5: 5, 6: 5, 7: 6, 8: 6, 9: 6, 10: 6, 11: 1, 12: 1 }
export function chapterForMonth(month) { return CHAPTER_BY_MONTH[month] || 1 }

// Fördjupningar för egna fröer, valda efter vad arten behöver.
export const TOPICS = {
  pretreatment: {
    title: 'Väck ett vilande frö',
    sub: 'Förbehandling och sådd',
    text: 'Det här fröet behöver hjälp att komma igång. Ofta handlar det om ett hårt skal som behöver blötläggas eller naggas, eller om ett frö som vill ha en period av kyla innan det gror. Läs mer om frövila i kapitel 1.',
    chapter: 1,
  },
  frost: {
    title: 'Vänta in värmen',
    sub: 'Frost och utplantering',
    text: 'Den här växten tål inte frost. Den förodlas gärna inomhus och planteras ut först när frosten är över i din zon. Läs om avhärdning och utplantering i kapitel 5.',
    chapter: 5,
  },
  know: {
    title: 'Lär känna fröet',
    sub: 'Ursprung, släkt och jord',
    text: null,
    chapter: null,
  },
}

// Övningar: från teori till praktik.
export const EXERCISES = [
  {
    id: 'germination-test',
    title: 'Starta ett groningstest',
    sub: 'Undersök hur många av dina frön som gror. Anteckna vad du ser och följ utvecklingen.',
    status: 'ai_draft',
    steps: [
      'Ta tio frön från en påse du är osäker på, gärna den äldsta.',
      'Lägg dem på ett fuktigt hushållspapper och vik ihop det.',
      'Lägg papperet i en plastpåse eller burk och ställ den varmt, för de flesta frön runt 20 grader.',
      'Titta efter några dagar och håll papperet fuktigt. Räkna hur många som har grott när groningstiden på påsen har gått.',
      'Åtta grodda av tio betyder 80 % grobarhet. Under hälften: så tätare eller köp nya frön.',
    ],
    tryIt: { text: 'Skriv resultatet i fröets anteckningar, så finns det kvar till nästa vår.', action: 'seeds', label: 'Till Mina frön' },
  },
]

// Vanliga familjer i köksträdgården, som svarsalternativ när användarens egna
// fröer inte räcker till tre olika familjer.
export const COMMON_FAMILIES = [
  { latin: 'Solanaceae', name: 'Potatisväxter' },
  { latin: 'Brassicaceae', name: 'Korsblommiga växter' },
  { latin: 'Fabaceae', name: 'Ärtväxter' },
  { latin: 'Asteraceae', name: 'Korgblommiga växter' },
  { latin: 'Cucurbitaceae', name: 'Gurkväxter' },
  { latin: 'Apiaceae', name: 'Flockblommiga växter' },
  { latin: 'Lamiaceae', name: 'Kransblommiga växter' },
  { latin: 'Amaranthaceae', name: 'Amarantväxter' },
]
