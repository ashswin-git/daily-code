// MoodReel curated catalogue. Bundled data, no API key needed.
// Fields: t title, k movie|series, y year, r rating, l length, g genres, o origin, m moods, d description
const MOODS = [
  { id: "happy",      emoji: "😄", label: "Happy",        line: "Feel-good picks to keep you smiling" },
  { id: "sad",        emoji: "🥺", label: "Need a hug",   line: "Comforting stories for low days" },
  { id: "excited",    emoji: "🤩", label: "Pumped",       line: "Chases and big-screen thrills" },
  { id: "bored",      emoji: "🥱", label: "Bored",        line: "Binge-worthy picks that hook you fast" },
  { id: "romantic",   emoji: "🥰", label: "Romantic",     line: "Love stories for a cosy night" },
  { id: "scared",     emoji: "😱", label: "Spooky",       line: "Horror to watch with the lights off" },
  { id: "mindblown",  emoji: "🤯", label: "Mind-blown",   line: "Twists and sci-fi that bend your brain" },
  { id: "motivated",  emoji: "💪", label: "Motivated",    line: "Underdog stories to push you on" },
  { id: "chill",      emoji: "😌", label: "Chill",        line: "Easy, relaxing, zero-stress watches" },
  { id: "nostalgic",  emoji: "🥹", label: "Nostalgic",    line: "Old favourites that take you back" },
];

const TITLES = [
  // Happy
  { t: "3 Idiots", k: "movie", y: 2009, r: 8.4, l: "2h 50m", g: ["Comedy", "Drama"], o: "Hindi", m: ["happy", "motivated", "nostalgic"], d: "Three engineering students question a system built on marks, and learn that chasing excellence beats chasing success." },
  { t: "Zindagi Na Milegi Dobara", k: "movie", y: 2011, r: 8.2, l: "2h 35m", g: ["Comedy", "Drama"], o: "Hindi", m: ["happy", "chill", "motivated"], d: "Three friends road-trip across Spain, face their fears and remember how to actually live." },
  { t: "The Intern", k: "movie", y: 2015, r: 7.1, l: "2h 1m", g: ["Comedy"], o: "English", m: ["happy", "chill"], d: "A 70-year-old widower becomes a senior intern at a fashion start-up and quietly wins everyone over." },
  { t: "Paddington 2", k: "movie", y: 2017, r: 7.8, l: "1h 43m", g: ["Family", "Comedy"], o: "English", m: ["happy", "chill"], d: "A very polite bear ends up in prison and makes it the friendliest place in London." },
  { t: "Brooklyn Nine-Nine", k: "series", y: 2013, r: 8.4, l: "8 seasons", g: ["Comedy", "Crime"], o: "English", m: ["happy", "bored", "chill"], d: "A goofy, brilliant detective and his oddball precinct solve crimes between pranks." },
  { t: "Panchayat", k: "series", y: 2020, r: 8.9, l: "3 seasons", g: ["Comedy", "Drama"], o: "Hindi", m: ["happy", "chill", "nostalgic"], d: "An engineering graduate becomes secretary of a sleepy village panchayat. Gentle, funny and very real." },
  { t: "Dhamaal", k: "movie", y: 2007, r: 7.4, l: "2h 16m", g: ["Comedy"], o: "Hindi", m: ["happy"], d: "Four lazy friends race to find hidden treasure in a non-stop slapstick chase." },
  { t: "Spider-Man: Into the Spider-Verse", k: "movie", y: 2018, r: 8.4, l: "1h 57m", g: ["Animation", "Action"], o: "English", m: ["happy", "excited", "motivated"], d: "Miles Morales teams up with Spider-heroes from other universes in a gorgeous comic-book ride." },
  { t: "Munna Bhai M.B.B.S.", k: "movie", y: 2003, r: 8.1, l: "2h 36m", g: ["Comedy", "Drama"], o: "Hindi", m: ["happy", "nostalgic"], d: "A lovable gangster enrols in medical college to make his parents proud, and treats patients with hugs." },

  // Need a hug
  { t: "The Pursuit of Happyness", k: "movie", y: 2006, r: 8.0, l: "1h 57m", g: ["Drama"], o: "English", m: ["sad", "motivated"], d: "A struggling salesman and his young son fight homelessness while he chases a stockbroker internship." },
  { t: "Taare Zameen Par", k: "movie", y: 2007, r: 8.3, l: "2h 45m", g: ["Drama", "Family"], o: "Hindi", m: ["sad", "motivated", "nostalgic"], d: "A misunderstood boy with dyslexia meets a teacher who finally sees his talent." },
  { t: "Soul", k: "movie", y: 2020, r: 8.0, l: "1h 40m", g: ["Animation", "Fantasy"], o: "English", m: ["sad", "mindblown", "chill"], d: "A jazz pianist gets stuck between life and the afterlife and rediscovers why small moments matter." },
  { t: "Little Women", k: "movie", y: 2019, r: 7.8, l: "2h 15m", g: ["Drama", "Romance"], o: "English", m: ["sad", "romantic", "nostalgic"], d: "The four March sisters grow up, chase dreams and hold on to each other." },
  { t: "Heartstopper", k: "series", y: 2022, r: 8.5, l: "3 seasons", g: ["Romance", "Drama"], o: "English", m: ["sad", "romantic", "chill"], d: "Two British schoolboys become friends and slowly fall for each other. Pure warmth." },
  { t: "October", k: "movie", y: 2018, r: 7.5, l: "1h 55m", g: ["Drama", "Romance"], o: "Hindi", m: ["sad", "romantic"], d: "A quiet, tender story of a careless young man who learns to care for a colleague in a coma." },
  { t: "Good Will Hunting", k: "movie", y: 1997, r: 8.3, l: "2h 6m", g: ["Drama"], o: "English", m: ["sad", "motivated"], d: "A janitor who is a secret maths genius is pushed by a therapist to face his past." },
  { t: "Inside Out", k: "movie", y: 2015, r: 8.1, l: "1h 35m", g: ["Animation", "Comedy"], o: "English", m: ["sad", "happy"], d: "The emotions inside a girl's head learn that sadness has a purpose too." },

  // Pumped
  { t: "Mad Max: Fury Road", k: "movie", y: 2015, r: 8.1, l: "2h", g: ["Action", "Sci-Fi"], o: "English", m: ["excited"], d: "A non-stop desert chase across a brutal wasteland, shot mostly with real stunts." },
  { t: "KGF: Chapter 2", k: "movie", y: 2022, r: 8.2, l: "2h 48m", g: ["Action", "Drama"], o: "Kannada", m: ["excited", "motivated"], d: "Rocky rules the gold mines of KGF and takes on the government itself." },
  { t: "John Wick", k: "movie", y: 2014, r: 7.4, l: "1h 41m", g: ["Action", "Thriller"], o: "English", m: ["excited"], d: "A retired hitman comes out of retirement after the wrong people steal his car and his dog." },
  { t: "Top Gun: Maverick", k: "movie", y: 2022, r: 8.2, l: "2h 10m", g: ["Action", "Drama"], o: "English", m: ["excited", "nostalgic"], d: "Maverick trains a new squad of elite pilots for a mission nobody is sure they can survive." },
  { t: "Money Heist", k: "series", y: 2017, r: 8.2, l: "5 parts", g: ["Crime", "Thriller"], o: "Spanish", m: ["excited", "bored", "mindblown"], d: "The Professor and his crew in red jumpsuits pull off the biggest heist in Spanish history." },
  { t: "Baahubali: The Beginning", k: "movie", y: 2015, r: 8.0, l: "2h 39m", g: ["Action", "Fantasy"], o: "Telugu", m: ["excited", "nostalgic"], d: "A young man raised near a waterfall discovers his royal past and a kingdom in chains." },
  { t: "Vikings", k: "series", y: 2013, r: 8.5, l: "6 seasons", g: ["Action", "Drama"], o: "English", m: ["excited", "bored"], d: "Ragnar Lothbrok leads raids across the sea and rises from farmer to legend." },
  { t: "War", k: "movie", y: 2019, r: 6.5, l: "2h 34m", g: ["Action", "Thriller"], o: "Hindi", m: ["excited"], d: "An Indian soldier hunts his former mentor across continents in slick set-pieces." },

  // Bored
  { t: "Stranger Things", k: "series", y: 2016, r: 8.7, l: "5 seasons", g: ["Sci-Fi", "Mystery"], o: "English", m: ["bored", "scared", "nostalgic"], d: "Kids in an 80s town uncover a secret lab, a missing friend and a monster from the Upside Down." },
  { t: "Breaking Bad", k: "series", y: 2008, r: 9.5, l: "5 seasons", g: ["Crime", "Drama"], o: "English", m: ["bored", "mindblown"], d: "A chemistry teacher with cancer turns to making meth and slowly becomes a kingpin." },
  { t: "Friends", k: "series", y: 1994, r: 8.9, l: "10 seasons", g: ["Comedy", "Romance"], o: "English", m: ["bored", "happy", "nostalgic", "chill"], d: "Six friends in New York hang out at Central Perk and turn everyday life into comedy gold." },
  { t: "Mirzapur", k: "series", y: 2018, r: 8.4, l: "3 seasons", g: ["Crime", "Thriller"], o: "Hindi", m: ["bored", "excited"], d: "Power, guns and family feuds rule a lawless town in Uttar Pradesh." },
  { t: "The Office", k: "series", y: 2005, r: 9.0, l: "9 seasons", g: ["Comedy"], o: "English", m: ["bored", "happy", "chill"], d: "A mockumentary about a paper company where the boss is the biggest joke." },
  { t: "Squid Game", k: "series", y: 2021, r: 8.0, l: "3 seasons", g: ["Thriller", "Drama"], o: "Korean", m: ["bored", "scared", "excited"], d: "Desperate people play deadly childhood games for a huge cash prize." },
  { t: "Dark", k: "series", y: 2017, r: 8.7, l: "3 seasons", g: ["Sci-Fi", "Mystery"], o: "German", m: ["bored", "mindblown"], d: "A missing child reveals a time-travel conspiracy linking four families across generations." },
  { t: "Scam 1992", k: "series", y: 2020, r: 9.2, l: "1 season", g: ["Crime", "Drama"], o: "Hindi", m: ["bored", "motivated"], d: "The rise and fall of Harshad Mehta, who shook the Indian stock market." },

  // Romantic
  { t: "La La Land", k: "movie", y: 2016, r: 8.0, l: "2h 8m", g: ["Musical", "Romance"], o: "English", m: ["romantic", "happy"], d: "A jazz pianist and an aspiring actress fall in love while chasing their dreams in LA." },
  { t: "Yeh Jawaani Hai Deewani", k: "movie", y: 2013, r: 7.2, l: "2h 40m", g: ["Romance", "Comedy"], o: "Hindi", m: ["romantic", "happy", "nostalgic"], d: "A trek in the mountains sparks a love story between a wanderer and a dreamer." },
  { t: "Pride & Prejudice", k: "movie", y: 2005, r: 7.8, l: "2h 9m", g: ["Romance", "Drama"], o: "English", m: ["romantic", "nostalgic"], d: "Elizabeth Bennet and the proud Mr Darcy clash, misunderstand and fall in love." },
  { t: "The Notebook", k: "movie", y: 2004, r: 7.8, l: "2h 3m", g: ["Romance", "Drama"], o: "English", m: ["romantic", "sad"], d: "A poor boy and a rich girl share a summer love that lasts a lifetime." },
  { t: "Crash Landing on You", k: "series", y: 2019, r: 8.7, l: "1 season", g: ["Romance", "Comedy"], o: "Korean", m: ["romantic", "bored"], d: "A South Korean heiress paraglides into North Korea and is hidden by an army captain." },
  { t: "Jab We Met", k: "movie", y: 2007, r: 7.9, l: "2h 18m", g: ["Romance", "Comedy"], o: "Hindi", m: ["romantic", "happy", "nostalgic"], d: "A heartbroken businessman meets a chatterbox girl on a train, and his life turns around." },
  { t: "About Time", k: "movie", y: 2013, r: 7.8, l: "2h 3m", g: ["Romance", "Sci-Fi"], o: "English", m: ["romantic", "chill", "sad"], d: "A young man learns he can time travel and uses it to find love and treasure ordinary days." },
  { t: "Dilwale Dulhania Le Jayenge", k: "movie", y: 1995, r: 8.0, l: "3h 9m", g: ["Romance", "Drama"], o: "Hindi", m: ["romantic", "nostalgic"], d: "Raj and Simran fall in love on a Europe trip, then he must win over her strict father." },

  // Spooky
  { t: "Get Out", k: "movie", y: 2017, r: 7.8, l: "1h 44m", g: ["Horror", "Mystery"], o: "English", m: ["scared", "mindblown"], d: "A young man visits his girlfriend's family and realises something is very wrong." },
  { t: "Tumbbad", k: "movie", y: 2018, r: 8.2, l: "1h 44m", g: ["Horror", "Fantasy"], o: "Hindi", m: ["scared", "mindblown"], d: "A greedy man searches for cursed gold guarded by a forgotten god in a rain-soaked village." },
  { t: "A Quiet Place", k: "movie", y: 2018, r: 7.5, l: "1h 30m", g: ["Horror", "Thriller"], o: "English", m: ["scared"], d: "A family must live in silence because blind creatures hunt anything that makes a sound." },
  { t: "Stree", k: "movie", y: 2018, r: 7.5, l: "2h 8m", g: ["Horror", "Comedy"], o: "Hindi", m: ["scared", "happy"], d: "A small town fears a spirit that abducts men at night, and the locals fight back with humour." },
  { t: "Wednesday", k: "series", y: 2022, r: 8.0, l: "2 seasons", g: ["Comedy", "Mystery"], o: "English", m: ["scared", "bored", "happy"], d: "Wednesday Addams investigates murders at a school for outcasts." },
  { t: "The Conjuring", k: "movie", y: 2013, r: 7.5, l: "1h 52m", g: ["Horror"], o: "English", m: ["scared"], d: "Paranormal investigators help a family terrorised by a dark presence in their farmhouse." },
  { t: "Black Mirror", k: "series", y: 2011, r: 8.7, l: "7 seasons", g: ["Sci-Fi", "Thriller"], o: "English", m: ["scared", "mindblown", "bored"], d: "Standalone stories about technology and the dark side of the near future." },
  { t: "Bhool Bhulaiyaa", k: "movie", y: 2007, r: 7.4, l: "2h 34m", g: ["Horror", "Comedy"], o: "Hindi", m: ["scared", "happy", "nostalgic"], d: "A haunted haveli, a mysterious spirit and a psychiatrist who may have the answer." },

  // Mind-blown
  { t: "Inception", k: "movie", y: 2010, r: 8.8, l: "2h 28m", g: ["Sci-Fi", "Thriller"], o: "English", m: ["mindblown", "excited"], d: "A thief who steals secrets from dreams is hired to plant an idea instead." },
  { t: "Interstellar", k: "movie", y: 2014, r: 8.7, l: "2h 49m", g: ["Sci-Fi", "Drama"], o: "English", m: ["mindblown", "motivated", "sad"], d: "Explorers travel through a wormhole to find humanity a new home, racing against time." },
  { t: "Shutter Island", k: "movie", y: 2010, r: 8.2, l: "2h 18m", g: ["Mystery", "Thriller"], o: "English", m: ["mindblown", "scared"], d: "A US Marshal investigates a disappearance at a hospital for the criminally insane." },
  { t: "The Matrix", k: "movie", y: 1999, r: 8.7, l: "2h 16m", g: ["Sci-Fi", "Action"], o: "English", m: ["mindblown", "excited", "nostalgic"], d: "A hacker learns the world he knows is a simulation and joins the fight to free humanity." },
  { t: "Andhadhun", k: "movie", y: 2018, r: 8.2, l: "2h 19m", g: ["Thriller", "Comedy"], o: "Hindi", m: ["mindblown", "happy"], d: "A pianist who pretends to be blind gets tangled in a murder, and nothing is what it seems." },
  { t: "Severance", k: "series", y: 2022, r: 8.7, l: "2 seasons", g: ["Sci-Fi", "Mystery"], o: "English", m: ["mindblown", "bored"], d: "Employees have their work and personal memories surgically split, until one starts to question it." },
  { t: "Drishyam", k: "movie", y: 2015, r: 8.2, l: "2h 43m", g: ["Thriller", "Drama"], o: "Hindi", m: ["mindblown", "bored"], d: "A cable TV operator builds the perfect alibi to protect his family from the police." },
  { t: "Arrival", k: "movie", y: 2016, r: 7.9, l: "1h 56m", g: ["Sci-Fi", "Drama"], o: "English", m: ["mindblown", "chill"], d: "A linguist races to understand alien visitors before the world jumps to war." },

  // Motivated
  { t: "Dangal", k: "movie", y: 2016, r: 8.3, l: "2h 41m", g: ["Drama", "Sport"], o: "Hindi", m: ["motivated"], d: "A former wrestler trains his daughters to become world-class champions." },
  { t: "Chak De! India", k: "movie", y: 2007, r: 8.1, l: "2h 33m", g: ["Drama", "Sport"], o: "Hindi", m: ["motivated", "nostalgic"], d: "A disgraced hockey coach turns a divided women's team into champions." },
  { t: "Rocky", k: "movie", y: 1976, r: 8.1, l: "2h", g: ["Drama", "Sport"], o: "English", m: ["motivated", "nostalgic"], d: "A small-time boxer gets a once-in-a-lifetime shot at the heavyweight champion." },
  { t: "The Social Network", k: "movie", y: 2010, r: 7.8, l: "2h", g: ["Drama"], o: "English", m: ["motivated", "mindblown"], d: "The founding of Facebook, told through ambition, code and courtroom battles." },
  { t: "12th Fail", k: "movie", y: 2023, r: 8.7, l: "2h 27m", g: ["Drama"], o: "Hindi", m: ["motivated", "sad"], d: "A boy from a small town restarts after failing his exams and fights his way into the civil services." },
  { t: "Suits", k: "series", y: 2011, r: 8.4, l: "9 seasons", g: ["Drama", "Comedy"], o: "English", m: ["motivated", "bored"], d: "A brilliant college dropout becomes a law firm associate without ever going to law school." },
  { t: "MS Dhoni: The Untold Story", k: "movie", y: 2016, r: 7.9, l: "3h 4m", g: ["Drama", "Sport"], o: "Hindi", m: ["motivated", "nostalgic"], d: "From a ticket collector in Ranchi to captain of India's World Cup winning team." },
  { t: "Whiplash", k: "movie", y: 2014, r: 8.5, l: "1h 46m", g: ["Drama", "Music"], o: "English", m: ["motivated", "excited"], d: "A young drummer is pushed to the edge by a ruthless instructor in pursuit of greatness." },

  // Chill
  { t: "The Grand Budapest Hotel", k: "movie", y: 2014, r: 8.1, l: "1h 39m", g: ["Comedy", "Adventure"], o: "English", m: ["chill", "happy"], d: "A legendary concierge and his lobby boy get caught up in a stolen painting caper." },
  { t: "My Neighbor Totoro", k: "movie", y: 1988, r: 8.1, l: "1h 26m", g: ["Animation", "Family"], o: "Japanese", m: ["chill", "nostalgic", "happy"], d: "Two sisters move to the countryside and befriend gentle forest spirits." },
  { t: "Ted Lasso", k: "series", y: 2020, r: 8.8, l: "3 seasons", g: ["Comedy", "Sport"], o: "English", m: ["chill", "happy", "motivated"], d: "An upbeat American football coach is hired to manage a struggling English soccer club." },
  { t: "Chef", k: "movie", y: 2014, r: 7.3, l: "1h 54m", g: ["Comedy", "Drama"], o: "English", m: ["chill", "happy"], d: "A chef quits his restaurant and starts a food truck road trip with his son." },
  { t: "Kiki's Delivery Service", k: "movie", y: 1989, r: 7.8, l: "1h 43m", g: ["Animation", "Fantasy"], o: "Japanese", m: ["chill", "nostalgic"], d: "A young witch moves to a seaside town and starts a flying delivery business." },
  { t: "Queen", k: "movie", y: 2013, r: 8.1, l: "2h 26m", g: ["Comedy", "Drama"], o: "Hindi", m: ["chill", "happy", "motivated"], d: "Dumped before her wedding, a Delhi girl goes on her honeymoon alone and finds herself." },
  { t: "Planet Earth II", k: "series", y: 2016, r: 9.4, l: "1 season", g: ["Documentary"], o: "English", m: ["chill", "mindblown"], d: "Breathtaking wildlife from islands, mountains, jungles, deserts, grasslands and cities." },
  { t: "Before Sunrise", k: "movie", y: 1995, r: 8.1, l: "1h 41m", g: ["Romance", "Drama"], o: "English", m: ["chill", "romantic"], d: "Two strangers meet on a train and spend one night walking and talking through Vienna." },

  // Nostalgic
  { t: "Harry Potter and the Sorcerer's Stone", k: "movie", y: 2001, r: 7.6, l: "2h 32m", g: ["Fantasy", "Adventure"], o: "English", m: ["nostalgic", "happy"], d: "An orphan discovers he is a wizard and begins his first year at Hogwarts." },
  { t: "Toy Story", k: "movie", y: 1995, r: 8.3, l: "1h 21m", g: ["Animation", "Comedy"], o: "English", m: ["nostalgic", "happy", "chill"], d: "A cowboy doll feels threatened when a flashy new space toy arrives." },
  { t: "Home Alone", k: "movie", y: 1990, r: 7.7, l: "1h 43m", g: ["Comedy", "Family"], o: "English", m: ["nostalgic", "happy"], d: "An eight-year-old is left behind at Christmas and defends his house from two burglars." },
  { t: "Lagaan", k: "movie", y: 2001, r: 8.1, l: "3h 44m", g: ["Drama", "Sport"], o: "Hindi", m: ["nostalgic", "motivated"], d: "Villagers challenge British officers to a cricket match to escape three years of tax." },
  { t: "Swades", k: "movie", y: 2004, r: 8.2, l: "3h 30m", g: ["Drama"], o: "Hindi", m: ["nostalgic", "motivated", "sad"], d: "A NASA scientist returns to his village in India and rediscovers where he belongs." },
  { t: "Back to the Future", k: "movie", y: 1985, r: 8.5, l: "1h 56m", g: ["Sci-Fi", "Adventure"], o: "English", m: ["nostalgic", "excited", "mindblown"], d: "A teenager is sent back to 1955 in a DeLorean and must make sure his parents meet." },
  { t: "Sholay", k: "movie", y: 1975, r: 8.1, l: "3h 24m", g: ["Action", "Adventure"], o: "Hindi", m: ["nostalgic", "excited"], d: "Two small-time crooks are hired to capture the dreaded dacoit Gabbar Singh." },
  { t: "The Lion King", k: "movie", y: 1994, r: 8.5, l: "1h 28m", g: ["Animation", "Drama"], o: "English", m: ["nostalgic", "sad", "motivated"], d: "A young lion prince flees after his father's death and must return to claim his place." },
];
