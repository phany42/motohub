const routePhotos = {
  ghats: "https://images.unsplash.com/photo-1558981420-87aa9dad1c89?auto=format&fit=crop&w=1200&q=80",
  konkan: "https://images.unsplash.com/photo-1515777315835-281b94c9589f?auto=format&fit=crop&w=1200&q=80",
  desert: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1200&q=80",
  ladakh: "https://images.unsplash.com/photo-1547549082-6bc09f2049ae?auto=format&fit=crop&w=1200&q=80",
  rainline: "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1200&q=80",
  plateau: "https://images.unsplash.com/photo-1558981285-6f0c94958bb6?auto=format&fit=crop&w=1200&q=80",
  forest: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&q=80",
  river: "https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=1200&q=80",
};

const routeImage = (seed) =>
  routePhotos[seed] ||
  "https://images.unsplash.com/photo-1515777315835-281b94c9589f?auto=format&fit=crop&w=1200&q=80";

export const routes = [
  {
    id: "route-western-ghats-loop",
    slug: "western-ghats-loop",
    name: "Western Ghats Cloud Loop",
    region: "Maharashtra",
    distanceKm: 428,
    bestSeason: "June to September",
    difficulty: "Intermediate",
    elevationGainM: 2450,
    roadMix: "65% tarmac, 35% broken hill roads",
    summary:
      "Hairpin-rich mountain route with fog corridors, dense forest bends, and waterfall valley sections.",
    checkpoints: ["Pune", "Tamhini", "Mahabaleshwar", "Satara"],
    fuelStops: 9,
    heroImage: routeImage("ghats"),
  },
  {
    id: "route-konkan-coastline",
    slug: "konkan-coastline",
    name: "Konkan Coastline Sprint",
    region: "Goa and Karnataka",
    distanceKm: 510,
    bestSeason: "October to February",
    difficulty: "Beginner",
    elevationGainM: 620,
    roadMix: "80% highway, 20% town roads",
    summary:
      "Sea-facing straights with gentle curves and frequent fishing-town food breaks.",
    checkpoints: ["Panaji", "Karwar", "Gokarna", "Udupi"],
    fuelStops: 12,
    heroImage: routeImage("konkan"),
  },
  {
    id: "route-desert-circuit",
    slug: "desert-circuit",
    name: "Rajasthan Desert Circuit",
    region: "Rajasthan",
    distanceKm: 690,
    bestSeason: "November to February",
    difficulty: "Intermediate",
    elevationGainM: 480,
    roadMix: "75% open highway, 25% desert connectors",
    summary:
      "Long horizon riding through fort towns, dunes, and warm crosswind corridors.",
    checkpoints: ["Jaipur", "Ajmer", "Jodhpur", "Jaisalmer"],
    fuelStops: 15,
    heroImage: routeImage("desert"),
  },
  {
    id: "route-ladakh-axis",
    slug: "ladakh-axis",
    name: "Ladakh High-Altitude Axis",
    region: "Ladakh",
    distanceKm: 892,
    bestSeason: "June to September",
    difficulty: "Advanced",
    elevationGainM: 5510,
    roadMix: "50% tarmac, 50% rough mountain sections",
    summary:
      "Iconic high-altitude ride featuring rough surfaces, low-oxygen conditions, and dramatic passes.",
    checkpoints: ["Leh", "Khardung La", "Nubra", "Pangong"],
    fuelStops: 6,
    heroImage: routeImage("ladakh"),
  },
  {
    id: "route-eastern-rainline",
    slug: "eastern-rainline",
    name: "Eastern Rainline Traverse",
    region: "Sikkim and North Bengal",
    distanceKm: 360,
    bestSeason: "March to May",
    difficulty: "Intermediate",
    elevationGainM: 3160,
    roadMix: "55% mountain blacktop, 45% patchy hill roads",
    summary:
      "Fast weather shifts, tea estate views, and sharp elevation transitions.",
    checkpoints: ["Siliguri", "Gangtok", "Lachung", "Pelling"],
    fuelStops: 8,
    heroImage: routeImage("rainline"),
  },
  {
    id: "route-central-plateau",
    slug: "central-plateau",
    name: "Central Plateau Chronicle",
    region: "Madhya Pradesh",
    distanceKm: 542,
    bestSeason: "October to January",
    difficulty: "Beginner",
    elevationGainM: 980,
    roadMix: "70% highways, 30% heritage city connectors",
    summary:
      "Smooth long-form route with historical city halts and broad cruising sections.",
    checkpoints: ["Bhopal", "Sanchi", "Ujjain", "Indore"],
    fuelStops: 13,
    heroImage: routeImage("plateau"),
  },
  {
    id: "route-forest-arc",
    slug: "forest-arc",
    name: "Southern Forest Arc",
    region: "Tamil Nadu and Kerala",
    distanceKm: 404,
    bestSeason: "August to January",
    difficulty: "Intermediate",
    elevationGainM: 2050,
    roadMix: "60% winding forest roads, 40% highways",
    summary:
      "Dense green corridors with elephant-crossing zones and cool mountain sections.",
    checkpoints: ["Coimbatore", "Valparai", "Munnar", "Thekkady"],
    fuelStops: 10,
    heroImage: routeImage("forest"),
  },
  {
    id: "route-riverfront-run",
    slug: "riverfront-run",
    name: "North Riverfront Run",
    region: "Uttarakhand",
    distanceKm: 310,
    bestSeason: "September to November",
    difficulty: "Beginner",
    elevationGainM: 1540,
    roadMix: "68% valley roads, 32% hill connectors",
    summary:
      "Early morning river valley ride with temple towns, cliffs, and cool weather windows.",
    checkpoints: ["Haridwar", "Rishikesh", "Devprayag", "Srinagar"],
    fuelStops: 7,
    heroImage: routeImage("river"),
  },
];

export const difficultyBands = ["Beginner", "Intermediate", "Advanced"];

export const longRideRoutes = routes.filter((route) => route.distanceKm >= 500);
