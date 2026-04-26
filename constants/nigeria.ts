export type LocationData = {
  state: string;
  cities: {
    name: string;
    areas: string[];
  }[];
};

export const NIGERIA_LOCATIONS: LocationData[] = [
  {
    state: "Lagos",
    cities: [
      { name: "Ikeja", areas: ["Allen Avenue", "Alausa", "Ogba", "Maryland", "Computer Village", "Toyin Street"] },
      { name: "Lagos Island", areas: ["Broad Street", "Marina", "Idumota", "Balogun", "Lagos Island Market"] },
      { name: "Surulere", areas: ["Ojuelegba", "Adeniran Ogunsanya", "Shitta", "Stadium"] },
      { name: "Lekki", areas: ["Lekki Phase 1", "Lekki Phase 2", "VGC", "Chevron", "Ajah"] },
      { name: "Yaba", areas: ["Herbert Macaulay", "Abule Ijesha", "Sabo", "Jibowu"] },
      { name: "Alimosho", areas: ["Egbeda", "Ikotun", "Idimu", "Iyana-Ipaja", "Dopemu"] },
      { name: "Badagry", areas: ["Badagry Town", "Ajara", "Gbaji"] },
      { name: "Mushin", areas: ["Mushin Market", "Ladipo", "Idi-Oro"] },
      { name: "Oshodi", areas: ["Oshodi Market", "Isale-Oshodi", "Mafoluku"] },
    ],
  },
  {
    state: "Abuja (FCT)",
    cities: [
      { name: "Central Area", areas: ["Area 1", "Area 2", "Area 3", "Garki", "Wuse"] },
      { name: "Wuse", areas: ["Wuse 1", "Wuse 2", "Zone 4", "Zone 5", "Zone 6"] },
      { name: "Garki", areas: ["Garki 1", "Garki 2", "Garki Village"] },
      { name: "Maitama", areas: ["Maitama District", "Asokoro"] },
      { name: "Gwarinpa", areas: ["Gwarinpa Estate", "Kado", "Dawaki"] },
      { name: "Gwagwalada", areas: ["Gwagwalada Area Council", "Dobi", "Sheda"] },
    ],
  },
  {
    state: "Rivers",
    cities: [
      { name: "Port Harcourt", areas: ["GRA Phase 1", "GRA Phase 2", "Diobu", "Rumuola", "Rumuche", "Ikwerre Road", "Eleme"] },
      { name: "Obio-Akpor", areas: ["Rumuola", "Rumueme", "Rumuigbo", "Obia"] },
    ],
  },
  {
    state: "Kano",
    cities: [
      { name: "Kano Metropolitan", areas: ["Sabon Gari", "Fagge", "Dala", "Gwale", "Kofar Mata"] },
      { name: "Nassarawa", areas: ["Nassarawa GRA", "Zoo Road", "Rurum"] },
    ],
  },
  {
    state: "Oyo",
    cities: [
      { name: "Ibadan", areas: ["Ring Road", "Bodija", "Secretariat", "Challenge", "Dugbe", "Ojoo", "Mokola"] },
      { name: "Ogbomosho", areas: ["Ogbomosho North", "Ogbomosho South"] },
    ],
  },
  {
    state: "Anambra",
    cities: [
      { name: "Onitsha", areas: ["Upper Iweka", "Bridge Head", "Owerri Road", "New Market Road", "Fegge"] },
      { name: "Awka", areas: ["Awka South", "Unizik Junction", "Aroma"] },
    ],
  },
  {
    state: "Delta",
    cities: [
      { name: "Warri", areas: ["Effurun", "Ekpan", "Ugborikoko", "Warri Main"] },
      { name: "Asaba", areas: ["Okpanam Road", "DBS Road", "Summit Road"] },
    ],
  },
  {
    state: "Enugu",
    cities: [
      { name: "Enugu", areas: ["GRA", "Independence Layout", "Achara Layout", "New Haven", "Ogui Road"] },
    ],
  },
  {
    state: "Imo",
    cities: [
      { name: "Owerri", areas: ["Ikenegbu", "Aladinma", "Orlu Road", "Wetheral Road", "Hospital Road"] },
    ],
  },
  {
    state: "Kaduna",
    cities: [
      { name: "Kaduna", areas: ["Sabon Tasha", "Kakuri", "Barnawa", "Kabala", "City Centre"] },
    ],
  },
];
