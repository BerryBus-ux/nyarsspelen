// Kortleken. Lägg alltid nya kort SIST i en nivå – lagens uppdelning bygger på kortens ordning.

export type Level = 'latt' | 'mellan' | 'svar' | 'extra';

export type DatingCard = { role: string; tip: string; forbidden: string[] };

export type MoordCard = { vem: string; var: string; medVad: string };

export const LEVELS: { key: Level; name: string; points: number }[] = [{"key": "latt", "name": "Lätt", "points": 1}, {"key": "mellan", "name": "Mellansvår", "points": 2}, {"key": "svar", "name": "Svår", "points": 3}, {"key": "extra", "name": "Extra svår", "points": 4}];

export const DATING: Record<Level, DatingCard[]> = {
 "latt": [
  {
   "role": "Polisen",
   "tip": "Håll ordning på alla, peka bestämt och fråga vad som pågår här.",
   "forbidden": [
    "polis",
    "tjuv"
   ]
  },
  {
   "role": "Doktorn",
   "tip": "Fråga hur dejten mår och vill gärna lyssna på hjärtat.",
   "forbidden": [
    "doktor",
    "sjuk"
   ]
  },
  {
   "role": "Läraren",
   "tip": "Rätta de andra, be dem räcka upp handen och dela ut läxa.",
   "forbidden": [
    "lärare",
    "skola"
   ]
  },
  {
   "role": "Bonden",
   "tip": "Du går upp tidigt, pratar om vädret och saknar dina djur.",
   "forbidden": [
    "bonde",
    "ko"
   ]
  },
  {
   "role": "Bagaren",
   "tip": "Allt du pratar om är nybakat, varmt och luktar ljuvligt.",
   "forbidden": [
    "bagare",
    "bröd"
   ]
  },
  {
   "role": "Frisören",
   "tip": "Titta på allas hår och föreslå en ny frisyr till dejten.",
   "forbidden": [
    "frisör",
    "klippa"
   ]
  },
  {
   "role": "Piloten",
   "tip": "Hälsa alla välkomna ombord och berätta om utsikten där uppifrån.",
   "forbidden": [
    "pilot",
    "flyga"
   ]
  },
  {
   "role": "Astronauten",
   "tip": "Rör dig långsamt som om du svävar, och längta hem till jorden.",
   "forbidden": [
    "astronaut",
    "rymden"
   ]
  },
  {
   "role": "Detektiven",
   "tip": "Var misstänksam mot alla och leta ledtrådar i varje svar.",
   "forbidden": [
    "detektiv",
    "ledtråd"
   ]
  },
  {
   "role": "Trollkarlen",
   "tip": "Vifta med händerna och lova att få saker att försvinna.",
   "forbidden": [
    "trolla",
    "magi"
   ]
  },
  {
   "role": "Häxan",
   "tip": "Skratta kraxigt och bjud dejten på en mycket konstig soppa.",
   "forbidden": [
    "häxa",
    "kvast"
   ]
  },
  {
   "role": "Riddaren",
   "tip": "Du är modig och artig och vill rädda dejten från allt.",
   "forbidden": [
    "riddare",
    "svärd"
   ]
  },
  {
   "role": "Cowboyen",
   "tip": "Gå bredbent, dra på orden och sakna din trogna springare.",
   "forbidden": [
    "cowboy",
    "häst"
   ]
  },
  {
   "role": "Ninjan",
   "tip": "Smyg, viska och gör blixtsnabba rörelser utan förvarning.",
   "forbidden": [
    "ninja",
    "smyga"
   ]
  },
  {
   "role": "Popstjärnan",
   "tip": "Du är van vid fans, vinkar åt publiken och älskar strålkastare.",
   "forbidden": [
    "stjärna",
    "sjunga"
   ]
  },
  {
   "role": "Sjöjungfrun",
   "tip": "Du trivs bäst där det är blött och tycker att ben verkar opraktiska.",
   "forbidden": [
    "sjöjungfru",
    "fisk"
   ]
  },
  {
   "role": "Draken",
   "tip": "Du är stor och varm i halsen och vaktar gärna en skatt.",
   "forbidden": [
    "drake",
    "eld"
   ]
  },
  {
   "role": "Jätten",
   "tip": "Allt är pyttelitet för dig. Prata långsamt och mörkt.",
   "forbidden": [
    "jätte",
    "stor"
   ]
  },
  {
   "role": "Apan",
   "tip": "Klia dig, hoppa runt på stolen och bli glad av frukt.",
   "forbidden": [
    "apa",
    "banan"
   ]
  },
  {
   "role": "Lejonet",
   "tip": "Du bestämmer över alla, sträcker på dig och ryter till ibland.",
   "forbidden": [
    "lejon",
    "kung"
   ]
  },
  {
   "role": "Pingvinen",
   "tip": "Vagga när du rör dig och älska kyla och fisk till middag.",
   "forbidden": [
    "pingvin",
    "is"
   ]
  },
  {
   "role": "Grodan",
   "tip": "Hoppa till då och då och håll utkik efter flugor.",
   "forbidden": [
    "groda",
    "kvack"
   ]
  },
  {
   "role": "Hästen",
   "tip": "Frusta, skaka på håret och bli glad av morötter.",
   "forbidden": [
    "häst",
    "gnägga"
   ]
  },
  {
   "role": "Elefanten",
   "tip": "Du är tung, glömmer aldrig något och har en väldigt lång näsa.",
   "forbidden": [
    "elefant",
    "snabel"
   ]
  },
  {
   "role": "Fiskaren",
   "tip": "Du har tålamod, luktar lite hav och berättar om den som kom undan.",
   "forbidden": [
    "fiskare",
    "fisk"
   ]
  },
  {
   "role": "Snickaren",
   "tip": "Knacka på bordet, mät allt med ögat och vill gärna laga dejtens stol.",
   "forbidden": [
    "snickare",
    "hammare"
   ]
  },
  {
   "role": "Busschauffören",
   "tip": "Håll i en låtsasratt, ropa ut hållplatser och be alla gå bakåt.",
   "forbidden": [
    "buss",
    "köra"
   ]
  },
  {
   "role": "Tandfen",
   "tip": "Du kommer på natten, är pytteliten och lämnar gärna en slant.",
   "forbidden": [
    "tand",
    "fe"
   ]
  },
  {
   "role": "Kungen",
   "tip": "Du bestämmer allt, vinkar fint och vill att någon annan gör jobbet.",
   "forbidden": [
    "kung",
    "krona"
   ]
  },
  {
   "role": "Dykaren",
   "tip": "Prata som genom ett rör, rör dig långsamt och peka på låtsasfiskar.",
   "forbidden": [
    "dyka",
    "vatten"
   ]
  },
  {
   "role": "Konstnären",
   "tip": "Kisa mot dejten, håll upp tummen och vill måla ett porträtt.",
   "forbidden": [
    "måla",
    "tavla"
   ]
  },
  {
   "role": "Björnen",
   "tip": "Du är stor, brummar, älskar sött och blir sömnig på vintern.",
   "forbidden": [
    "björn",
    "honung"
   ]
  },
  {
   "role": "Kaninen",
   "tip": "Rynka på näsan, hoppa lite och bli glad av grönsaker.",
   "forbidden": [
    "kanin",
    "morot"
   ]
  },
  {
   "role": "Ugglan",
   "tip": "Du är klokast av alla, vaken på natten och vrider långsamt på huvudet.",
   "forbidden": [
    "uggla",
    "natt"
   ]
  },
  {
   "role": "Ormen",
   "tip": "Dra ut på alla s-ljud och vagga sakta fram och tillbaka.",
   "forbidden": [
    "orm",
    "väsa"
   ]
  },
  {
   "role": "Tuppen",
   "tip": "Du vaknar först av alla, sträcker på halsen och är väldigt stolt.",
   "forbidden": [
    "tupp",
    "höna"
   ]
  }
 ],
 "mellan": [
  {
   "role": "Piraten som blir sjösjuk",
   "tip": "Skryt om dina äventyr – men håll dig för magen så fort någon nämner vågor.",
   "forbidden": [
    "pirat",
    "båt",
    "skepp"
   ]
  },
  {
   "role": "Tomten på solsemester",
   "tip": "Du är trött på kyla och paket. Nu vill du bara ligga i en solstol.",
   "forbidden": [
    "tomte",
    "jul",
    "klappar"
   ]
  },
  {
   "role": "Superhjälten som är rädd för allt",
   "tip": "Du räddar gärna världen – bara det inte är mörkt, högt eller finns spindlar.",
   "forbidden": [
    "hjälte",
    "rädd",
    "mantel"
   ]
  },
  {
   "role": "Tandläkaren som älskar godis",
   "tip": "Titta noga på allas leenden, och smyg in sötsaker i varje svar.",
   "forbidden": [
    "tandläkare",
    "tänder",
    "godis"
   ]
  },
  {
   "role": "Fotbollsproffset som filmar",
   "tip": "Ramla dramatiskt och kräv frispark så fort någon tittar på dig.",
   "forbidden": [
    "fotboll",
    "mål",
    "domare"
   ]
  },
  {
   "role": "Brandmannen som bara vill sova",
   "tip": "Gäspa, nicka till mitt i svaren och vakna med ett ryck: ”Var är det?!”",
   "forbidden": [
    "brand",
    "eld",
    "sova"
   ]
  },
  {
   "role": "Kocken som bara kan en enda rätt",
   "tip": "Vad dejten än önskar sig blir det samma platta, runda sak i stekpannan.",
   "forbidden": [
    "kock",
    "pannkaka",
    "laga"
   ]
  },
  {
   "role": "Bebisen i en vuxen kropp",
   "tip": "Du har jobb och bil, men blir ledsen om du inte får din vilja igenom direkt.",
   "forbidden": [
    "bebis",
    "napp",
    "blöja"
   ]
  },
  {
   "role": "Hunden som har blivit människa",
   "tip": "Bli överlycklig av ordet ”promenad” och lukta nyfiket på grannen.",
   "forbidden": [
    "hund",
    "voff",
    "svans"
   ]
  },
  {
   "role": "Roboten med dåligt batteri",
   "tip": "Börja snabbt och hackigt … och … bli … lång…sam…ma…re.",
   "forbidden": [
    "robot",
    "batteri",
    "ladda"
   ]
  },
  {
   "role": "Operastjärnan",
   "tip": "Alla svar levereras med stora gester och darr på rösten – helst på en lång ton.",
   "forbidden": [
    "opera",
    "sjunga",
    "sång"
   ]
  },
  {
   "role": "Kungabarnet som aldrig gjort något själv",
   "tip": "Du blir förvånad över att folk knyter sina egna skor. Vem bär din väska?",
   "forbidden": [
    "prins",
    "prinsessa",
    "slott"
   ]
  },
  {
   "role": "Polisen som är jättekittlig",
   "tip": "Du försöker vara sträng, men börjar fnissa så fort någon kommer nära.",
   "forbidden": [
    "polis",
    "kittla"
   ]
  },
  {
   "role": "Läraren som har glömt allt",
   "tip": "Du ska förklara saker men minns inte hur det var. Vad är två plus två, nu igen?",
   "forbidden": [
    "lärare",
    "glömma"
   ]
  },
  {
   "role": "Dansaren som inte kan sitta still",
   "tip": "Minsta ljud får fötterna att röra sig. Svara med hela kroppen.",
   "forbidden": [
    "dansa",
    "musik"
   ]
  },
  {
   "role": "Cowboyen som har tappat bort sin häst",
   "tip": "Fråga alla om de har sett henne. Du går ändå som om du red.",
   "forbidden": [
    "cowboy",
    "häst"
   ]
  },
  {
   "role": "Trollkarlen vars trick alltid misslyckas",
   "tip": "Lova något fantastiskt – och bli lika förvånad varje gång det inte händer.",
   "forbidden": [
    "trolla",
    "magi"
   ]
  },
  {
   "role": "Den blyga jätten",
   "tip": "Du är störst i rummet men viskar, gömmer ansiktet och rodnar.",
   "forbidden": [
    "jätte",
    "blyg"
   ]
  },
  {
   "role": "Musen som är modigast i världen",
   "tip": "Du är pytteliten med pipig röst – och utmanar alla på armbrytning.",
   "forbidden": [
    "mus",
    "modig"
   ]
  },
  {
   "role": "Doktorn som är rädd för sprutor",
   "tip": "Du hjälper gärna till, bara du slipper se något vasst.",
   "forbidden": [
    "doktor",
    "spruta"
   ]
  },
  {
   "role": "Bagaren som äter upp allt själv",
   "tip": "Du har alltid smulor i mungipan och inget kvar att sälja.",
   "forbidden": [
    "bagare",
    "bulle"
   ]
  },
  {
   "role": "Popstjärnan med scenskräck",
   "tip": "Du älskar att vara känd, men vågar inte titta på publiken.",
   "forbidden": [
    "stjärna",
    "scen"
   ]
  },
  {
   "role": "Den klumpiga ninjan",
   "tip": "Du ska vara tyst och smidig, men välter något varje gång du rör dig.",
   "forbidden": [
    "ninja",
    "smyga"
   ]
  },
  {
   "role": "Björnen som bara vill gå i ide",
   "tip": "Gäspa stort, leta efter en mjuk plats och be alla väcka dig i april.",
   "forbidden": [
    "björn",
    "sova"
   ]
  }
 ],
 "svar": [
  {
   "role": "Vampyren som har blivit vegetarian",
   "tip": "Du sover på dagen och är blek – men nu är det bara rödbetor som gäller.",
   "forbidden": [
    "vampyr",
    "blod",
    "bita"
   ]
  },
  {
   "role": "Mormor som är hemlig agent",
   "tip": "Bjud på karameller och sticka lite – medan du spanar efter skurkar.",
   "forbidden": [
    "mormor",
    "agent",
    "spion"
   ]
  },
  {
   "role": "Besökaren från en annan planet",
   "tip": "Allt på jorden är nytt. Vad är en ”stol”? Varför läcker människor ur ögonen?",
   "forbidden": [
    "rymden",
    "planet",
    "utomjording"
   ]
  },
  {
   "role": "Vikingen som är rädd för vatten",
   "tip": "Du är stor, stark och skäggig – men badar helst inte. Aldrig. Någonsin.",
   "forbidden": [
    "viking",
    "hjälm",
    "vatten"
   ]
  },
  {
   "role": "Säljaren som aldrig slutar sälja",
   "tip": "Varje svar blir ett erbjudande: ”Bara i dag! Två för en!”",
   "forbidden": [
    "sälja",
    "köpa",
    "pris"
   ]
  },
  {
   "role": "Katten som äger huset",
   "tip": "Du är uttråkad av alla, putta ner något från bordet och kräv mat nu.",
   "forbidden": [
    "katt",
    "mjau",
    "spinna"
   ]
  },
  {
   "role": "Spöket som är rädd för mörkret",
   "tip": "Du försöker skrämmas, men blir mest skraj själv när lampan släcks.",
   "forbidden": [
    "spöke",
    "mörker",
    "bu"
   ]
  },
  {
   "role": "Programledaren som tror att allt direktsänds",
   "tip": "Hälsa på tittarna, tacka publiken och bryt för reklam mitt i ett svar.",
   "forbidden": [
    "tv",
    "kamera",
    "program"
   ]
  },
  {
   "role": "Clownen som har tappat humorn",
   "tip": "Du ser rolig ut men tycker att ingenting är kul. Suck. En ballong, då?",
   "forbidden": [
    "clown",
    "cirkus",
    "skratta"
   ]
  },
  {
   "role": "Yogaläraren som druckit tio koppar kaffe",
   "tip": "”Andas luuugnt” – säger du, alldeles för fort, medan benet studsar.",
   "forbidden": [
    "yoga",
    "kaffe",
    "lugn"
   ]
  },
  {
   "role": "Bibliotekarien som hyssjar åt allt",
   "tip": "Viska alla svar och titta strängt på den som pratar för högt.",
   "forbidden": [
    "bibliotek",
    "bok",
    "tyst"
   ]
  },
  {
   "role": "Stenåldersmänniskan på besök i nutiden",
   "tip": "Lampor är magi och gafflar är vapen. Var är elden? Var är mammuten?",
   "forbidden": [
    "sten",
    "grotta",
    "förr"
   ]
  }
 ],
 "extra": [
  {
   "role": "Nyårsraketen som är höjdrädd",
   "tip": "Alla väntar på din stora stund i kväll – men du vill helst stanna på marken.",
   "forbidden": [
    "raket",
    "smälla",
    "nyår"
   ]
  },
  {
   "role": "Snögubben som längtar efter sommaren",
   "tip": "Du drömmer om strand och sol, och förstår inte varför alla ser oroliga ut.",
   "forbidden": [
    "snö",
    "smälta",
    "morot"
   ]
  },
  {
   "role": "Wifi-routern med dålig uppkoppling",
   "tip": "Frys mitt i en mening. Vänta. Fortsätt som om inget hänt. Blinka gärna.",
   "forbidden": [
    "wifi",
    "internet",
    "uppkoppling"
   ]
  },
  {
   "role": "Oliebollen som inte vill bli uppäten",
   "tip": "Du är rund, varm och pudrad – och väldigt misstänksam mot hungriga gäster.",
   "forbidden": [
    "oliebol",
    "äta",
    "deg"
   ]
  },
  {
   "role": "Måndag morgon",
   "tip": "Ingen är glad att se dig, och det tycker du är väldigt orättvist.",
   "forbidden": [
    "måndag",
    "morgon",
    "vecka"
   ]
  },
  {
   "role": "GPS:en som alltid visar fel",
   "tip": "Ge säkra, självsäkra besked – som alltid slutar i en sjö. ”Gör en U-sväng.”",
   "forbidden": [
    "GPS",
    "karta",
    "väg"
   ]
  },
  {
   "role": "Sjoelpucken som aldrig hamnar rätt",
   "tip": "Du glider genom livet med full fart – och studsar alltid tillbaka.",
   "forbidden": [
    "sjoelen",
    "puck",
    "fack"
   ]
  },
  {
   "role": "Mobilen med 1 % kvar",
   "tip": "Du har panik, allt måste gå fort och du letar hela tiden efter en sladd.",
   "forbidden": [
    "mobil",
    "batteri",
    "ladda"
   ]
  },
  {
   "role": "Strumpan som tappat bort sin tvilling",
   "tip": "Du är halv utan din andra hälft. Ni försvann från varandra i en snurrig trumma.",
   "forbidden": [
    "strumpa",
    "tvätt",
    "fot"
   ]
  },
  {
   "role": "Väckarklockan som älskar sitt jobb",
   "tip": "Du är piggast av alla klockan sex och förstår inte varför folk slår dig.",
   "forbidden": [
    "klocka",
    "väcka",
    "ringa"
   ]
  },
  {
   "role": "Fjolårets julgran som vägrar flytta ut",
   "tip": "Du tappar lite här och där, men tycker att du passar fint i hörnet året om.",
   "forbidden": [
    "gran",
    "jul",
    "barr"
   ]
  },
  {
   "role": "Korken som väntar på tolvslaget",
   "tip": "Du sitter hårt fast, trycket ökar och du längtar efter att få flyga iväg.",
   "forbidden": [
    "kork",
    "flaska",
    "bubbel"
   ]
  }
 ]
};

export const MOORD: Partial<Record<Level, MoordCard[]>> = {
 "latt": [
  {
   "vem": "Doktorn",
   "var": "I köket",
   "medVad": "En sked"
  },
  {
   "vem": "Polisen",
   "var": "I badkaret",
   "medVad": "En tvål"
  },
  {
   "vem": "Läraren",
   "var": "I bilen",
   "medVad": "En bok"
  },
  {
   "vem": "Bonden",
   "var": "I sängen",
   "medVad": "En väckarklocka"
  },
  {
   "vem": "Simmaren",
   "var": "I duschen",
   "medVad": "En handduk"
  },
  {
   "vem": "Fiskaren",
   "var": "I båten",
   "medVad": "En fisk"
  },
  {
   "vem": "Målaren",
   "var": "På stegen",
   "medVad": "En pensel"
  },
  {
   "vem": "Frisören",
   "var": "På stranden",
   "medVad": "En hink"
  },
  {
   "vem": "Kungen",
   "var": "I trädgården",
   "medVad": "En vattenslang"
  },
  {
   "vem": "Cowboyen",
   "var": "På toaletten",
   "medVad": "En toaborste"
  },
  {
   "vem": "Ballerinan",
   "var": "I snön",
   "medVad": "En pulka"
  },
  {
   "vem": "Bagaren",
   "var": "På bussen",
   "medVad": "En kavel"
  },
  {
   "vem": "Piloten",
   "var": "I affären",
   "medVad": "En kundvagn"
  },
  {
   "vem": "Trollkarlen",
   "var": "I trappan",
   "medVad": "En hatt"
  },
  {
   "vem": "Boxaren",
   "var": "I soffan",
   "medVad": "En fjärrkontroll"
  },
  {
   "vem": "Bergsklättraren",
   "var": "På taket",
   "medVad": "Ett rep"
  },
  {
   "vem": "Gitarristen",
   "var": "På bion",
   "medVad": "Popcorn"
  },
  {
   "vem": "Snickaren",
   "var": "I parken",
   "medVad": "En hammare"
  },
  {
   "vem": "Bebisen",
   "var": "I sandlådan",
   "medVad": "En spade"
  },
  {
   "vem": "Häxan",
   "var": "I källaren",
   "medVad": "En kvast"
  },
  {
   "vem": "Fotografen",
   "var": "På festen",
   "medVad": "En kamera"
  },
  {
   "vem": "Skidåkaren",
   "var": "I tältet",
   "medVad": "En ficklampa"
  },
  {
   "vem": "Dansaren",
   "var": "På restaurangen",
   "medVad": "En gaffel"
  },
  {
   "vem": "Tennisspelaren",
   "var": "På tåget",
   "medVad": "En resväska"
  },
  {
   "vem": "Clownen",
   "var": "I garaget",
   "medVad": "En cykelpump"
  },
  {
   "vem": "Tandläkaren",
   "var": "I hallen",
   "medVad": "En sko"
  },
  {
   "vem": "Brandmannen",
   "var": "På balkongen",
   "medVad": "En blomkruka"
  },
  {
   "vem": "Kocken",
   "var": "I tvättstugan",
   "medVad": "Ett strykjärn"
  },
  {
   "vem": "Prinsessan",
   "var": "I stallet",
   "medVad": "En hårborste"
  },
  {
   "vem": "Piraten",
   "var": "I badhuset",
   "medVad": "En badring"
  },
  {
   "vem": "Brevbäraren",
   "var": "I rulltrappan",
   "medVad": "Ett paket"
  },
  {
   "vem": "Sångaren",
   "var": "På scenen",
   "medVad": "En mikrofon"
  },
  {
   "vem": "Golfaren",
   "var": "På ängen",
   "medVad": "En golfklubba"
  },
  {
   "vem": "Städaren",
   "var": "I klassrummet",
   "medVad": "En mopp"
  },
  {
   "vem": "Busschauffören",
   "var": "På bron",
   "medVad": "En ratt"
  },
  {
   "vem": "Dykaren",
   "var": "I poolen",
   "medVad": "En simfena"
  }
 ],
 "mellan": [
  {
   "vem": "Kocken",
   "var": "I simhallen",
   "medVad": "En banan"
  },
  {
   "vem": "Tandläkaren",
   "var": "På cirkusen",
   "medVad": "En kudde"
  },
  {
   "vem": "Polisen",
   "var": "På stranden",
   "medVad": "En vattenpistol"
  },
  {
   "vem": "Fotbollsspelaren",
   "var": "I hissen",
   "medVad": "Ett paraply"
  },
  {
   "vem": "Clownen",
   "var": "I skolan",
   "medVad": "En gräddtårta"
  },
  {
   "vem": "Frisören",
   "var": "På bondgården",
   "medVad": "En sopkvast"
  },
  {
   "vem": "Brandmannen",
   "var": "I sängen",
   "medVad": "En tandborste"
  },
  {
   "vem": "Piraten",
   "var": "I mataffären",
   "medVad": "En stekpanna"
  },
  {
   "vem": "Ballerinan",
   "var": "I skogen",
   "medVad": "En snöboll"
  },
  {
   "vem": "Doktorn",
   "var": "På djurparken",
   "medVad": "Ett hopprep"
  },
  {
   "vem": "Läraren",
   "var": "På tåget",
   "medVad": "En gitarr"
  },
  {
   "vem": "Bagaren",
   "var": "På gymmet",
   "medVad": "En ballong"
  },
  {
   "vem": "Riddaren",
   "var": "I lekparken",
   "medVad": "Ett träsvärd"
  },
  {
   "vem": "Bonden",
   "var": "På flygplatsen",
   "medVad": "En höna"
  },
  {
   "vem": "Tomten",
   "var": "I öknen",
   "medVad": "En solstol"
  },
  {
   "vem": "Häxan",
   "var": "I godisaffären",
   "medVad": "En klubba"
  },
  {
   "vem": "Astronauten",
   "var": "I ladugården",
   "medVad": "En mjölkhink"
  },
  {
   "vem": "Ninjan",
   "var": "På museet",
   "medVad": "En ätpinne"
  },
  {
   "vem": "Kungen",
   "var": "I tunnelbanan",
   "medVad": "En krona"
  },
  {
   "vem": "Sjörövaren",
   "var": "I trädkojan",
   "medVad": "En kikare"
  },
  {
   "vem": "Detektiven",
   "var": "På tivolit",
   "medVad": "En sockervadd"
  },
  {
   "vem": "Boxaren",
   "var": "I blomsteraffären",
   "medVad": "En blombukett"
  },
  {
   "vem": "Surfaren",
   "var": "På isen",
   "medVad": "En surfbräda"
  },
  {
   "vem": "Jonglören",
   "var": "På torget",
   "medVad": "Tre apelsiner"
  }
 ],
 "svar": [
  {
   "vem": "Astronauten",
   "var": "I bastun",
   "medVad": "En dammsugare"
  },
  {
   "vem": "Tomten",
   "var": "I berg-och-dalbanan",
   "medVad": "En julgran"
  },
  {
   "vem": "Trollkarlen",
   "var": "I tvättstugan",
   "medVad": "En strumpa"
  },
  {
   "vem": "Dykaren",
   "var": "På biblioteket",
   "medVad": "En tjock bok"
  },
  {
   "vem": "Operasångaren",
   "var": "I garaget",
   "medVad": "En korv"
  },
  {
   "vem": "Cowboyen",
   "var": "På skridskobanan",
   "medVad": "En hockeyklubba"
  },
  {
   "vem": "Brevbäraren",
   "var": "I pariserhjulet",
   "medVad": "En toarulle"
  },
  {
   "vem": "Kungen",
   "var": "På campingen",
   "medVad": "En luftmadrass"
  },
  {
   "vem": "Sumobrottaren",
   "var": "I flygplanet",
   "medVad": "En fjäder"
  },
  {
   "vem": "Bonden",
   "var": "På discot",
   "medVad": "En mikrofon"
  },
  {
   "vem": "Konstnären",
   "var": "I igloon",
   "medVad": "En glasstrut"
  },
  {
   "vem": "Bilmekanikern",
   "var": "I simbassängen",
   "medVad": "Ett tennisracket"
  }
 ]
};

export const QUESTIONS: { title: string; items: string[] }[] = [
 {
  "title": "Mjukstart",
  "items": [
   "Hur ser din perfekta första dejt ut?",
   "Vad är det första du gör när du vaknar?",
   "Vad gör du en helt ledig lördag?",
   "Vad jobbar du med – och vad är roligast med det?",
   "Vad har du alltid med dig i fickan eller väskan?",
   "Vad skulle dina grannar säga om dig?"
  ]
 },
 {
  "title": "Lite närmare",
  "items": [
   "Vad är du allra mest rädd för?",
   "Vad gör dig riktigt, riktigt arg?",
   "Vad är du sämst på i hela världen?",
   "Vilken mat älskar du – och hur äter du den?",
   "Vad är det konstigaste du har hemma?",
   "Vad drömmer du om på nätterna?"
  ]
 },
 {
  "title": "Visa, berätta inte!",
  "items": [
   "Hur dansar du när ingen ser på? Visa!",
   "Vad är din hemliga talang? Visa den!",
   "Hur låter det när du skrattar på riktigt?",
   "Hur ser du ut när du är kär?",
   "Hur skulle du hälsa på min mamma första gången?",
   "Nynna på låten som beskriver dig bäst!"
  ]
 },
 {
  "title": "Tänk om …",
  "items": [
   "Jag sitter fast i ett träd. Hur räddar du mig?",
   "Vi vinner en resa – vart åker vi, och hur tar vi oss dit?",
   "Du ska laga middag åt mig. Vad blir det?",
   "Det åskar och strömmen går. Vad gör du?",
   "Vi går vilse i skogen. Vad är din plan?",
   "Om du fick bestämma allt i en dag – vad händer då?"
  ]
 },
 {
  "title": "Nyårsspecial",
  "items": [
   "Vad är ditt nyårslöfte inför 2027?",
   "Var befinner du dig exakt när klockan slår tolv?",
   "Vad var det bästa som hände dig under 2026?",
   "Vad önskar du dig allra mest av det nya året?",
   "Vad tycker du om fyrverkerier?",
   "Vem vill du krama först vid tolvslaget?"
  ]
 }
];
