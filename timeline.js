/* Boot: the app loaded, so remove the load-failure note. */
(function () {
  const w = document.getElementById("js-load-warn");
  if (w) w.remove();
})();

/* -------------------------------------------------------------
   Data: milestones from the Big Bang to the modern era.
   yearsAgo: years before present (present = 0).
   era: broad cosmic/geological/human era.
   ------------------------------------------------------------- */
const { MILESTONES, ERA_COLORS, formatTime, formatShort, MAX_YEARS, HUMAN_MAX, LEARN_MORE, GLOSSARY, ERA_INFO, CURRICULUM_TAGS, curriculumTagsFor, KEYBOARD_SHORTCUTS } = TimelineCore;

function eventColor(i) { return TimelineCore.eventColor(i); }
function eventColorAlpha(i, a) { return TimelineCore.eventColorAlpha(i, a); }



/* -------------------------------------------------------------
   Images for each event (Wikimedia Commons, hotlinked with
   graceful fallback if offline).
   ------------------------------------------------------------- */
/* -------------------------------------------------------------
   Images for each event (Wikimedia Commons, hotlinked via
   Special:FilePath so any size works, with graceful fallback
   if offline).
   ------------------------------------------------------------- */
const COMMONS_FILE = (name) =>
  "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(name) + "?width=700";

const EVENT_MEDIA = {
  "The Big Bang": {
    caption: "The cosmic microwave background — the oldest light in the universe, mapped across the whole sky (ESA/Planck)",
    file: "CMB_Timeline75.jpg",
    url: "./img/the-big-bang.jpg",
    more: [
      { caption: "WMAP's map of the infant universe", file: "WMAP.jpg" },
      { caption: "Nine years of microwave sky", file: "Ilc_9yr_moll4096.png" },
    ],
  },
  "First Stars Ignite": {
    caption: "The Hubble Ultra Deep Field: a long exposure of mostly empty sky revealing thousands of galaxies (NASA/ESA)",
    file: "Hubble_ultra_deep_field.jpg",
    url: "./img/first-stars-ignite.jpg",
  },
  "Milky Way Forms": {
    caption: "The Milky Way arcing over the Black Rock Desert, Nevada",
    file: "Milky_Way_Night_Sky_Black_Rock_Desert_Nevada.jpg",
    url: "./img/milky-way-forms.jpg",
  },
  "Solar System Forms": {
    caption: "The Sun and planets of our solar system to scale",
    file: "Solar_System_true_color.jpg",
    url: "./img/solar-system-forms.jpg",
  },
  "Earth Forms": {
    caption: "Blue Marble — Earth photographed from Apollo 17, 1972 (NASA)",
    file: "The_Earth_seen_from_Apollo_17.jpg",
    url: "./img/earth-forms.jpg",
  },
  "First Life Appears": {
    caption: "Living stromatolites in Shark Bay, Australia — built by microbes much like the first life on Earth",
    file: "Stromatolites_in_Sharkbay.jpg",
    url: "./img/first-life-appears.jpg",
  },
  "Oxygenation of the Atmosphere": {
    caption: "Banded iron formation rock — layered iron rusted out of ancient oceans by the first oxygen",
    file: "Banded_iron_formation.jpg",
    url: "./img/oxygenation-of-the-atmosphere.jpg",
  },
  "First Complex Life": {
    caption: "Fossil of Anomalocaris, a metre-long predator of the Cambrian seas",
    file: "Anomalocaris_canadensis.jpg",
    url: "./img/first-complex-life.jpg",
  },
  "Dinosaurs Appear": {
    caption: "The holotype Tyrannosaurus rex skeleton at the American Museum of Natural History",
    file: "Tyrannosaurus_Rex_Holotype.jpg",
    url: "./img/dinosaurs-appear.jpg",
  },
  "Dinosaur Extinction": {
    caption: "The K-Pg boundary — fossil clay layer marking the asteroid impact, seen as a thin white line",
    file: "Thin_white_line = KT (now K-Pg) boundary (5090097984).jpg",
    url: "./img/dinosaur-extinction.jpg",
    more: [
      { caption: "Chicxulub crater, buried under Mexico", file: "Chicxulub.jpg" },
      { caption: "Meteor Crater, Arizona \u2014 a fresher scar", file: "Meteor_Crater.jpg" },
    ],
  },
  "First Hominids": {
    caption: "Lucy (AL 288-1), a 3.2-million-year-old hominid skeleton on display in Ethiopia",
    file: "Lucy_blackbg.jpg",
    url: "./img/first-hominids.jpg",
  },
  "Homo sapiens": {
    caption: "Jebel Irhoud 1 — a nearly complete early Homo sapiens skull from Morocco, ~315,000 years old",
    file: "Jebel_Irhoud-1_NMNH.jpg",
    url: "./img/homo-sapiens.jpg",
  },
  "Agriculture Begins": {
    caption: "Göbekli Tepe, Turkey — carved stone pillars raised by hunter-gatherers over 11,000 years ago",
    file: "Göbekli_Tepe.jpg",
    url: "./img/agriculture-begins.jpg",
  },
  "Writing Invented": {
    caption: "Cuneiform wedge-writing pressed into clay, the world first script",
    file: "Cuneiform_script.jpg",
    url: "./img/writing-invented.jpg",
  },
  "Great Pyramid of Giza": {
    caption: "The pyramids of Giza seen from the desert plateau",
    file: "All_Gizah_Pyramids.jpg",
    url: "./img/great-pyramid-of-giza.jpg",
    more: [
      { caption: "The Great Sphinx", file: "Sphinx.jpg" },
      { caption: "All three pyramids at sunset", file: "Giza_pyramids.jpg" },
    ],
  },
  "Roman Empire": {
    caption: "The Colosseum in Rome — the empire largest amphitheatre",
    file: "Colosseo_2020.jpg",
    url: "./img/roman-empire.jpg",
  },
  "Fall of Rome / Middle Ages": {
    caption: "The nave of Canterbury Cathedral — Gothic architecture of the Middle Ages",
    file: "Canterbury Cathedral Nave 1, Kent, UK - Diliff.jpg",
    url: "./img/fall-of-rome-middle-ages.jpg",
  },
  "Printing Press": {
    caption: "A reconstruction of Gutenberg movable-type press",
    file: "Gutenberg_press.png",
    url: "./img/printing-press.jpg",
  },
  "Industrial Revolution": {
    caption: "Power-loom weaving in 1835 — textile mills like this one drove the Industrial Revolution",
    file: "Powerloom_weaving_in_1835.jpg",
    url: "./img/industrial-revolution.jpg",
  },
  "First Powered Flight": {
    caption: "The Wright Flyer at Kitty Hawk, December 17, 1903 — the moment the machine left the ground",
    file: "First_flight2.jpg",
    url: "./img/first-powered-flight.jpg",
  },
  "Moon Landing": {
    caption: "Buzz Aldrin on the Moon, photographed by Neil Armstrong, July 1969 (NASA)",
    file: "Aldrin_Apollo_11_original.jpg",
    url: "./img/moon-landing.jpg",
    more: [
      { caption: "Saturn V launches Apollo 11", file: "Apollo_11_launch.jpg" },
      { caption: "Buzz Aldrin's bootprint", file: "Buzz_Aldrin.jpg" },
    ],
  },
  "Internet & World Wide Web": {
    caption: "A globe of the modern internet — every dot a network, every thread a data connection",
    file: "Internet_map_1024_-_transparent,_inverted.png",
    url: "./img/internet-world-wide-web.jpg",
  },
  "The Modern Era": {
    caption: "Blue Marble 2016 — our present-day Earth seen in full daylight (NASA/NOAA)",
    file: "The_Blue_Marble_(remastered).jpg",
    url: "./img/the-modern-era.jpg",
  },
  "Quasars Light Up": {
    caption: "Brilliant beacons of the quasar era — the brightest objects in the young universe",
    url: "./img/quasars-light-up.jpg",
  },
  "Cosmic Noon": {
    caption: "A star-forming nebula — the universe at 'cosmic noon', building stars ten times faster than today",
    url: "./img/cosmic-noon.jpg",
  },
  "The Cosmic Web Forms": {
    caption: "A map of the large-scale universe — galaxies clustered along the threads of the cosmic web",
    url: "./img/the-cosmic-web-forms.jpg",
  },
  "Dark Energy Takes Over": {
    caption: "Distant supernovae revealed the universe's expansion is accelerating — evidence for dark energy",
    url: "./img/dark-energy-takes-over.jpg",
  },
  "The Moon Forms": {
    caption: "Artist's impression of the giant impact that splashed debris into orbit — the birth of the Moon",
    url: "./img/the-moon-forms.jpg",
  },
  "The First Oceans": {
    caption: "Artist's impression of the early Earth, where the first oceans condensed from a cooling steam atmosphere",
    url: "./img/the-first-oceans.jpg",
  },
  "Late Heavy Bombardment": {
    caption: "The crater-pocked lunar surface — a record of the solar system's heavy asteroid blizzard",
    url: "./img/late-heavy-bombardment.jpg",
  },
  "Photosynthesis Invented": {
    caption: "Cyanobacteria — the microbes that invented oxygenic photosynthesis and changed the planet forever",
    url: "./img/photosynthesis-invented.jpg",
  },
  "Complex Cells (Eukaryotes)": {
    caption: "A unicellular eukaryote: one of the complex 'engulfing' cells born of the endosymbiotic partnership",
    url: "./img/complex-cells-eukaryotes.jpg",
  },
  "Cells Begin Pairing Up (Sex Evolves)": {
    caption: "Cell division with gene-crossover — the machinery of recombination that powers sexual reproduction",
    url: "./img/cells-begin-pairing-up-sex-evolves.jpg",
  },
  "Snowball Earth": {
    caption: "Glacial deposits near the equator — evidence that ice reached the tropics more than once",
    url: "./img/snowball-earth.jpg",
  },
  "Plants Cover the Land": {
    caption: "Early land plants like ferns spread across bare continents, building the first soils",
    url: "./img/plants-cover-the-land.jpg",
  },
  "Fire in Our Hands": {
    caption: "Fire meant warmth, light and safety — and cooked food may have powered our growing brains",
    url: "./img/fire-in-our-hands.jpg",
  },
  "The Wheel Turns": {
    caption: "One of the earliest known wheels — a solid wooden disc built up from planks",
    url: "./img/the-wheel-turns.jpg",
  },
  "The Alphabet": {
    caption: "An inscribed letter-scheme — the Phoenician letter names that became our A-B-C",
    url: "./img/the-alphabet.jpg",
  },
  "Two Worlds Collide": {
    caption: "A 16th-century map of the Americas — the moment two world biospheres reconnected",
    url: "./img/two-worlds-collide.jpg",
  },
  "Newton Rewrites the Sky": {
    caption: "Isaac Newton — whose Principia showed one set of laws rules apples and planets alike",
    url: "./img/newton-rewrites-the-sky.jpg",
  },
  "Vaccines Discovered": {
    caption: "A vial of vaccine — the technology that has saved hundreds of millions of lives since 1796",
    url: "./img/vaccines-discovered.jpg",
  },
  "The Transistor": {
    caption: "The first transistors — thumb-sized devices that shrank into billions per chip",
    url: "./img/the-transistor.jpg",
  },
  "The DNA Double Helix": {
    caption: "A DNA double-helix model — the molecule whose code we learned to read and edit",
    url: "./img/the-dna-double-helix.jpg",
  },
  "Smartphones Change Everything": {
    caption: "A modern smartphone: more computing power than the Apollo guidance computer, in a pocket",
    url: "./img/smartphones-change-everything.jpg",
  },
  "Fish Walk onto Land": {
    caption: "Tiktaalik roseae — the famous 'fishapod' whose fins bore the bones of your arms",
    url: "./img/fish-walk-onto-land.jpg",
  },
  "The Coal Forests": {
    caption: "A giant club-moss tree of the Carboniferous coal swamps — several storeys tall",
    url: "./img/the-coal-forests.jpg",
  },
  "The Great Dying": {
    caption: "Siberian volcanic rock at the Permian–Triassic boundary — the 'smoking gun'",
    url: "./img/the-great-dying.jpg",
  },
  "Whales Return to the Sea": {
    caption: "A blue whale — the largest animal ever, descended from small hoofed land mammals",
    url: "./img/whales-return-to-the-sea.jpg",
  },
  "The First Apes": {
    caption: "An ape in the canopy — our ancestors became the first tail-less, tree-swinging primates",
    url: "./img/the-first-apes.jpg",
  },
  "Out of Africa": {
    caption: "The migration routes by which modern humans populated the entire planet",
    url: "./img/out-of-africa.jpg",
  },
  "Democracy is Born": {
    caption: "A marble carving of Athenian democracy in action — citizens voting in the assembly",
    url: "./img/democracy-is-born.jpg",
  },
  "The Islamic Golden Age": {
    caption: "A brass astrolabe — an ancient computer for star navigation, prayer times and mathematics",
    url: "./img/the-islamic-golden-age.jpg",
  },
  "Electricity Lights Up the World": {
    caption: "Early electric lighting — the night sky over our cities changed forever",
    url: "./img/electricity-lights-up-the-world.jpg",
  },
  "Antibiotics Discovered": {
    caption: "Penicillium mould — the accidental discovery that defeated killer bacterial diseases",
    url: "./img/antibiotics-discovered.jpg",
  },
  "The Human Genome Mapped": {
    caption: "Human chromosomes — the Human Genome Project read our complete genetic blueprint",
    url: "./img/the-human-genome-mapped.jpg",
  },
  "Creation": {
    caption: "The Creation of Adam — Michelangelo's Sistine Chapel fresco of the Genesis story",
    url: "./img/creation.jpg",
  },
  "The Great Flood": {
    caption: "Gustave Doré's engraving of the Dove Returning to Noah's Ark",
    url: "./img/the-great-flood.jpg",
  },
  "Abraham's Journey": {
    caption: "Abraham the wanderer — the patriarch honoured by three world religions",
    url: "./img/abraham-s-journey.jpg",
  },
  "Exodus & Mount Sinai": {
    caption: "The crossing scene — the Exodus story as told for over three millennia",
    url: "./img/exodus-mount-sinai.jpg",
  },
  "King David Reigns": {
    caption: "King David — shepherd, giant-slayer, poet and the most famous king of Israel",
    url: "./img/king-david-reigns.jpg",
  },
  "Solomon's Temple": {
    caption: "An engraving of the First Temple in Jerusalem, as described in 1 Kings",
    url: "./img/solomon-s-temple.jpg",
  },
  "The Babylonian Exile": {
    caption: "The exile of Judah to Babylon — where the Jewish community rebuilt itself around scripture",
    url: "./img/the-babylonian-exile.jpg",
  },
  "The Return & Second Temple": {
    caption: "The Second Temple in Jerusalem — modest at first, later expanded by Herod into one of the ancient world's marvels",
    url: "./img/the-return-second-temple.jpg",
  },
  "The Birth of Jesus": {
    caption: "The Nativity — the Christmas story told around the world each December",
    url: "./img/the-birth-of-jesus.jpg",
  },
  "The Crucifixion & Resurrection": {
    caption: "The Crucifixion — the event at the centre of Christian belief",
    url: "./img/the-crucifixion-resurrection.jpg",
  },
  "The Second Temple Falls": {
    caption: "The Arch of Titus in Rome — showing the Temple's menorah carried away in triumph",
    url: "./img/the-second-temple-falls.jpg",
  },
  "Menes Unifies Egypt": {
    caption: "The Narmer Palette — carved stone celebrating the unification of Upper and Lower Egypt",
    url: "./img/menes-unifies-egypt.jpg",
  },
  "Hammurabi's Code": {
    caption: "The black basalt stele of Hammurabi — 282 laws carved for every citizen to read",
    url: "./img/hammurabi-s-code.jpg",
  },
  "The Neo-Assyrian Empire": {
    caption: "An Assyrian palace relief — war and hunting carved in stone as royal propaganda",
    url: "./img/the-neo-assyrian-empire.jpg",
  },
  "Darius & the Persian Empire": {
    caption: "Persepolis — the ceremonial capital of the Persian superpower",
    url: "./img/darius-the-persian-empire.jpg",
  },
  "Alexander the Great": {
    caption: "Alexander depicted in the famous 'Alexander Mosaic' — hunting the Persian king",
    url: "./img/alexander-the-great.jpg",
  },
  "The Caliphates Spread": {
    caption: "A caliphal gold dinar — the currency that linked Spain to Central Asia",
    url: "./img/the-caliphates-spread.jpg",
  },
  "The Mongol Empire": {
    caption: "The Mongol Empire at its height — the largest contiguous land empire ever conquered",
    url: "./img/the-mongol-empire.jpg",
  },
  "The British Empire": {
    caption: "The 1910 map of the British Empire — a quarter of the world in one colour",
    url: "./img/the-british-empire.jpg",
  },
  "The World Wars": {
    caption: "The mushroom cloud over Hiroshima — the war's devastating ending",
    url: "./img/the-world-wars.jpg",
  },
  "Recombination — First Light": {
    caption: "The cosmic microwave background — the oldest light in the universe, mapped across the whole sky",
    url: "./img/recombination-first-light.jpg",
  },
  "First Galaxy Clusters": {
    caption: "A galaxy cluster — thousands of galaxies bound together by gravity, the largest structures in the universe",
    url: "./img/first-galaxy-clusters.jpg",
  },

  "Black Holes": {
    caption: "The first image of a black hole \u2014 M87*, captured by the Event Horizon Telescope (2019)",
    file: "Black_hole_-_Messier_87.jpg",
  },
  "Supernovae": {
    caption: "The Crab Nebula \u2014 remnant of a supernova observed in 1054 CE",
    file: "Crab_Nebula.jpg",
  },
  "The Sun is Born": {
    caption: "The Sun in true colour",
    file: "Sun.jpg",
  },
  "Jupiter's Moons": {
    caption: "Jupiter and its four Galilean moons (NASA)",
    file: "Jupiter and Galilean moons.jpg",
  },
  "Saturn's Titan": {
    caption: "Titan in natural colour (NASA/Cassini)",
    file: "Titan in true color by Kevin M. Gill.jpg",
  },
  "The Cambrian Explosion": {
    caption: "A trilobite fossil from the Cambrian period",
    file: "Trilobite.jpg",
  },
  "The First Fish": {
    caption: "A fossil fish from the Devonian",
    file: "Dunkleosteus_terrelli.jpg",
  },
  "The First Trees": {
    caption: "An ancient fossil tree (Archaeopteris)",
    file: "Archaeopteris.jpg",
  },
  "The Permian Extinction": {
    caption: "Permian-Triassic boundary layer",
    file: "Permian-Triassic_boundary.jpg",
  },
  "The Age of Dinosaurs": {
    caption: "A Tyrannosaurus rex skeleton",
    file: "Tyrannosaurus_rex.jpg",
  },
  "Homo erectus": {
    caption: "A Homo erectus skull",
    file: "Homo_erectus.jpg",
  },
  "Neanderthals": {
    caption: "A Neanderthal reconstruction at the Natural History Museum, London",
    file: "Neanderthal man reconstruction, Natural History Museum, London.jpg",
  },
  "The Wheel": {
    caption: "The Ljubljana Marshes wooden wheel with axle",
    file: "Ljubljana Marshes Wheel with axle (oldest wooden wheel yet discovered).jpg",
  },
  "Darwin Publishes Origin of Species": {
    caption: "Charles Darwin",
    file: "Charles_Darwin_portrait.jpg",
  },
  "Einstein's Miracle Year": {
    caption: "Albert Einstein, 1921",
    file: "Albert Einstein 1921 by F Schmutzer.jpg",
  },
  "Marie Curie": {
    caption: "Marie Curie in her laboratory",
    file: "Marie_Curie.jpg",
  },
  "Sputnik Launches": {
    caption: "A replica of Sputnik 1",
    file: "Sputnik_1.jpg",
  },
  "Gagarin Orbits Earth": {
    caption: "Yuri Gagarin, first human in space",
    file: "Yuri Gagarin (1961) - Restoration.jpg",
  },
  "The Space Shuttle": {
    caption: "Space Shuttle Columbia launch",
    file: "Space_Shuttle_Columbia.jpg",
    more: [
      { caption: "Challenger, 1986 \u2014 the program's darkest day", file: "Challenger_explosion.jpg" },
    ],
  },
  "The International Space Station": {
    caption: "The International Space Station",
    file: "International_Space_Station.jpg",
  },
  "James Webb Space Telescope": {
    caption: "The James Webb Space Telescope",
    file: "James_Webb_Space_Telescope.jpg",
  },
  "United Nations Founded": {
    caption: "United Nations headquarters, New York",
    file: "United_Nations_headquarters.jpg",
  },
  "World War I": {
    caption: "Soldiers in the trenches of WWI",
    file: "World_War_I.jpg",
  },
  "World War II": {
    caption: "Allied troops on D-Day / World War II montage",
    file: "World War II collage.jpg",
  },
  "The Cold War": {
    caption: "Berlin Wall, symbol of the Cold War",
    file: "Berlin_Wall.jpg",
  },
  "Climate Tipping Points": {
    caption: "Global temperature anomaly",
    file: "Global_Temperature_Anomaly.svg",
  },
  "Paris Agreement": {
    caption: "Paris Agreement signing, 2015",
    file: "Paris Agreement (23079789663).jpg",
  },
  "CRISPR Gene Editing": {
    caption: "CRISPR-Cas9 gene editing",
    file: "CRISPR.jpg",
  },
  "ChatGPT and the AI Revolution": {
    caption: "Artificial intelligence concept",
    file: "Organization of a biological brain and a perceptron.png",
  },
  "Cosmic Inflation": {
    caption: "Artist's impression of cosmic inflation",
    file: "Universe_expansion.png",
  },
  "Dark Matter": {
    caption: "The Bullet Cluster \u2014 evidence for dark matter",
    file: "Bullet_cluster.jpg",
  },
  "The Cosmic Microwave Background": {
    caption: "WMAP map of the cosmic microwave background",
    file: "Ilc_9yr_moll4096.png",
  },
  "The First Atoms": {
    caption: "A hydrogen atom \u2014 the first atoms were hydrogen and helium",
    file: "Hydrogen_atom.svg",
  },
  "The First Molecules": {
    caption: "A hydrogen molecule \u2014 the first molecule",
    file: "Water_molecule.jpg",
  },
  "The First Galaxies": {
    caption: "A distant early galaxy (NASA/Hubble)",
    file: "Andromeda_Galaxy.jpg",
  },
  "The Cosmic Web": {
    caption: "Simulation of the cosmic web",
    file: "Cosmic_web.jpg",
  },
  "Quasars": {
    caption: "Artist's impression of a quasar",
    file: "Quasar.jpg",
  },
  "Dark Energy": {
    caption: "Dark energy drives the accelerating expansion",
    file: "Universe.jpg",
  },
  "The Milky Way's Bar": {
    caption: "Artist's impression of the Milky Way's barred spiral",
    file: "Milky_Way.jpg",
  },
  "The Asteroid Belt": {
    caption: "Artist's impression of the asteroid belt",
    file: "Asteroid_belt.jpg",
  },
  "Saturn's Rings": {
    caption: "Saturn and its rings (NASA/Cassini)",
    file: "Saturn_(planet)_large.jpg",
  },
  "The Kuiper Belt": {
    caption: "Artist's impression of the Kuiper Belt",
    file: "Pluto.jpg",
  },
  "Photosynthesis Evolves": {
    caption: "Leaves performing photosynthesis",
    file: "Photosynthesis.jpg",
  },
  "The Oxygen Revolution": {
    caption: "Banded iron formation from the Great Oxidation",
    file: "Banded_iron_formation.jpg",
  },
  "The First Eukaryotes": {
    caption: "Paramecium \u2014 a single-celled eukaryote",
    file: "Paramecium.jpg",
  },
  "The First Animals": {
    caption: "Dickinsonia \u2014 an Ediacaran animal",
    file: "Fossil.jpg",
  },
  "Multicellular Life": {
    caption: "Volvox \u2014 colonial green algae",
    file: "Algae.jpg",
  },
  "The First Brains": {
    caption: "A human brain",
    file: "Brain.jpg",
  },
  "The First Eyes": {
    caption: "A compound eye",
    file: "Compound_eye.jpg",
  },
  "The First Land Plants": {
    caption: "Moss \u2014 among the earliest land plants",
    file: "Moss.jpg",
  },
  "Plants Conquer Land": {
    caption: "Cooksonia \u2014 early land plant fossil",
    file: "Fern.jpg",
  },
  "The First Land Vertebrates": {
    caption: "Tiktaalik \u2014 the fishapod",
    file: "Fossil_fish.jpg",
  },
  "The Age of Amphibians": {
    caption: "Eryops \u2014 a giant amphibian",
    file: "Eryops.jpg",
  },
  "Jupiter's Great Red Spot": {
    caption: "Jupiter's Great Red Spot (NASA)",
    file: "Jupiter.jpg",
  },
  "The First Reptiles": {
    caption: "Hylonomus \u2014 an early reptile",
    file: "Lizard.jpg",
  },
  "The Age of Reptiles": {
    caption: "A dinosaur skeleton",
    file: "Dinosaur.jpg",
  },
  "The First Mammals": {
    caption: "Morganucodon \u2014 an early mammal",
    file: "Morganucodon.jpg",
  },
  "The First Birds": {
    caption: "Archaeopteryx fossil",
    file: "Archaeopteryx.jpg",
  },
  "The First Flowers": {
    caption: "A flowering plant",
    file: "Flower.jpg",
  },
  "Saturn's Rings Form": {
    caption: "Saturn's rings in detail (NASA/Cassini)",
    file: "Saturn_rings.jpg",
  },
  "The Asteroid Impact": {
    caption: "Chicxulub crater gravity map",
    file: "Chicxulub.jpg",
  },
  "The First Primates": {
    caption: "A lemur \u2014 a living primate",
    file: "Lemur.jpg",
  },
  "The First Whales": {
    caption: "Basilosaurus \u2014 an early whale",
    file: "Basilosaurus.jpg",
  },
  "Australopithecus": {
    caption: "Lucy \u2014 Australopithecus afarensis skeleton",
    file: "Australopithecus.jpg",
  },
  "The First Tools": {
    caption: "Oldowan stone tools",
    file: "Stone_tools.jpg",
  },
  "The Ice Ages": {
    caption: "Glacier during an ice age",
    file: "Glacier.jpg",
  },
  "Homo habilis": {
    caption: "Homo habilis skull",
    file: "Homo_habilis.jpg",
  },
  "The Discovery of Fire": {
    caption: "Fire \u2014 controlled by early humans",
    file: "Fire.jpg",
  },
  "Denisovans": {
    caption: "Denisova Cave in Siberia",
    file: "Cave.jpg",
  },
  "The Invention of Clothing": {
    caption: "Early clothing from animal skins",
    file: "Clothing.jpg",
  },
  "The First Language": {
    caption: "Human speech and language",
    file: "Speech.jpg",
  },
  "The First Burials": {
    caption: "An ancient burial site",
    file: "Burial.jpg",
  },
  "The First Boats": {
    caption: "An ancient dugout canoe",
    file: "Canoe.jpg",
  },
  "The Invention of the Needle": {
    caption: "A bone needle",
    file: "Needle.jpg",
  },
  "Cave Paintings": {
    caption: "Chauvet Cave paintings",
    file: "Cave_painting.jpg",
  },
  "The First Art": {
    caption: "Venus of Willendorf",
    file: "Venus_of_Willendorf.jpg",
  },
  "Megafauna Extinction": {
    caption: "Woolly mammoth",
    file: "Mammoth.jpg",
  },
  "The Agricultural Revolution": {
    caption: "Wheat field \u2014 farming begins",
    file: "Wheat.jpg",
  },
  "The First Cities": {
    caption: "Uruk \u2014 the first city",
    file: "Ziggurat.jpg",
  },
  "The Bronze Age": {
    caption: "Bronze tools and weapons",
    file: "Bronze.jpg",
  },
  "Judaism": {
    caption: "A Torah scroll",
    file: "Torah.jpg",
  },
  "The Code of Hammurabi": {
    caption: "Code of Hammurabi stele",
    file: "Hammurabi.jpg",
  },
  "Hinduism Takes Shape": {
    caption: "A Hindu temple",
    file: "Hindu_temple.jpg",
  },
  "The Exodus": {
    caption: "Moses parts the Red Sea (art)",
    file: "Moses.jpg",
  },
  "The Iron Age": {
    caption: "Iron smelting",
    file: "Iron.jpg",
  },
  "Zoroastrianism": {
    caption: "Zoroaster",
    file: "Zoroaster.jpg",
  },
  "Daniel in Babylon": {
    caption: "Ishtar Gate of Babylon",
    file: "Ishtar_Gate.jpg",
  },
  "The Hanging Gardens": {
    caption: "Artist's impression of the Hanging Gardens",
    file: "Babylon.jpg",
  },
  "Buddhism is Founded": {
    caption: "A Buddha statue",
    file: "Buddha.jpg",
  },
  "Cyrus the Great": {
    caption: "Cyrus Cylinder",
    file: "Cyrus_Cylinder.jpg",
  },
  "The Persian Empire": {
    caption: "Persepolis \u2014 capital of Persia",
    file: "Persepolis.jpg",
  },
  "Confucius": {
    caption: "Confucius",
    file: "Confucius.jpg",
  },
  "Taoism Emerges": {
    caption: "Laozi \u2014 founder of Taoism",
    file: "Laozi.jpg",
  },
  "Jainism": {
    caption: "Jain temple",
    file: "Jain_temple.jpg",
  },
  "Big Bang Nucleosynthesis": {
    caption: "Primordial elements forged in the Big Bang",
    file: "Universe.jpg",
  },
  "The Milky Way's Center": {
    caption: "The Milky Way's bright core",
    file: "Milky_Way.jpg",
  },
  "Galaxy Collisions": {
    caption: "Interacting galaxies (NASA/Hubble)",
    file: "Whirlpool_Galaxy.jpg",
  },
  "The First Skeletons": {
    caption: "Trilobite fossil with hard exoskeleton",
    file: "Trilobite.jpg",
  },
  "The Olmec Build Civilizations": {
    caption: "Olmec-style colossal stone head",
    file: "Stone_head.jpg",
  },

  "Esther & Purim": {
    caption: "Purim celebration",
    file: "Purim.jpg",
  },
  "Socrates": {
    caption: "Bust of Socrates",
    file: "Socrates.jpg",
  },
  "Hippocrates and Medicine": {
    caption: "Hippocrates",
    file: "Hippocrates.jpg",
  },
  "Plato's Academy": {
    caption: "Plato",
    file: "Plato.jpg",
  },
  "Aristotle": {
    caption: "Aristotle",
    file: "Aristotle.jpg",
  },
  "Euclid's Geometry": {
    caption: "Euclid",
    file: "Euclid.jpg",
  },
  "Ashoka the Great": {
    caption: "Ashoka pillar",
    file: "Ashoka.jpg",
  },
  "Qin Shi Huang Unifies China": {
    caption: "Qin Shi Huang",
    file: "Qin_Shi_Huang.jpg",
  },
  "The Great Wall of China": {
    caption: "The Great Wall of China",
    file: "Great_Wall_of_China.jpg",
  },
  "Archimedes": {
    caption: "Archimedes",
    file: "Archimedes.jpg",
  },
  "The Terracotta Army": {
    caption: "Terracotta Army",
    file: "Terracotta_Army.jpg",
  },
  "The Han Dynasty": {
    caption: "Han dynasty",
    file: "Han.jpg",
  },
  "The Dead Sea Scrolls Written": {
    caption: "Dead Sea Scrolls",
    file: "Dead_Sea_Scrolls.jpg",
  },
  "Julius Caesar": {
    caption: "Julius Caesar",
    file: "Julius_Caesar.jpg",
  },
  "The Roman Empire": {
    caption: "The Colosseum, Rome",
    file: "Colosseum.jpg",
    more: [
      { caption: "The Pantheon, still roofed after 2,000 years", file: "Pantheon.jpg" },
      { caption: "The Forum, Rome's downtown", file: "Roman_Forum.jpg" },
    ],
  },
  "Augustus Founds the Empire": {
    caption: "Augustus of Prima Porta",
    file: "Augustus.jpg",
  },
  "The Maya Civilization": {
    caption: "Maya pyramid at Chichen Itza",
    file: "Maya.jpg",
  },
  "The Crucifixion": {
    caption: "Crucifixion (art)",
    file: "Crucifixion.jpg",
  },
  "Paul's Missionary Journeys": {
    caption: "Paul the Apostle",
    file: "Paul.jpg",
  },
  "Kingdom of Axum": {
    caption: "Axum obelisk",
    file: "Axum.jpg",
  },
  "First Council of Nicaea": {
    caption: "First Council of Nicaea (icon)",
    file: "Council.jpg",
  },
  "Constantine and Christianity": {
    caption: "Constantine the Great",
    file: "Constantine.jpg",
  },
  "The Gupta Empire": {
    caption: "Gupta art",
    file: "Gupta.jpg",
  },
  "Justinian's Code": {
    caption: "Justinian I",
    file: "Justinian.jpg",
  },
  "Islam is Founded": {
    caption: "The Kaaba, Mecca",
    file: "Kaaba.jpg",
  },
  "The Tang Dynasty": {
    caption: "Tang dynasty art",
    file: "Tang.jpg",
  },
  "The Caliphates": {
    caption: "Dome of the Rock",
    file: "Dome_of_the_Rock.jpg",
  },
  "Charlemagne": {
    caption: "Charlemagne",
    file: "Charlemagne.jpg",
  },
  "Shinto": {
    caption: "Itsukushima Shrine, Japan",
    file: "Torii.jpg",
  },
  "The Ghana Empire": {
    caption: "Koumbi Saleh ruins",
    file: "Ghana.jpg",
  },
  "The Song Dynasty": {
    caption: "Song dynasty painting",
    file: "Song.jpg",
  },
  "The Swahili Coast": {
    caption: "Kilwa ruins, Swahili Coast",
    file: "Swahili.jpg",
  },
  "The Crusades": {
    caption: "Crusader castle (Krak des Chevaliers)",
    file: "Crusades.jpg",
  },
  "Magna Carta": {
    caption: "Magna Carta (1215)",
    file: "Magna_Carta.jpg",
  },
  "Great Zimbabwe": {
    caption: "Great Zimbabwe ruins",
    file: "Great_Zimbabwe.jpg",
  },
  "The Mali Empire & Mansa Musa": {
    caption: "Mansa Musa",
    file: "Mansa_Musa.jpg",
  },
  "The Black Death": {
    caption: "The Black Death (art)",
    file: "Black_Death.jpg",
  },
  "The Ming Treasure Voyages": {
    caption: "Zheng He's treasure ship",
    file: "Zheng_He.jpg",
  },
  "The Renaissance": {
    caption: "The Mona Lisa (Leonardo da Vinci)",
    file: "Mona_Lisa.jpg",
    more: [
      { caption: "The Last Supper", file: "The_Last_Supper.jpg" },
      { caption: "The Sistine Chapel ceiling", file: "Sistine_Chapel.jpg" },
    ],
  },
  "The Aztec Empire": {
    caption: "Aztec Sun Stone",
    file: "Aztec.jpg",
  },
  "The Inca Empire": {
    caption: "Machu Picchu",
    file: "Machu_Picchu.jpg",
  },
  "The Ottoman Empire": {
    caption: "Topkapi Palace, Istanbul",
    file: "Topkapi.jpg",
  },
  "The Fall of Constantinople": {
    caption: "Walls of Constantinople",
    file: "Constantinople.jpg",
  },
  "The Songhai Empire": {
    caption: "Timbuktu manuscript",
    file: "Timbuktu.jpg",
  },
  "Sikhism is Founded": {
    caption: "Golden Temple, Amritsar",
    file: "Golden_Temple.jpg",
  },
  "The Protestant Reformation": {
    caption: "Martin Luther",
    file: "Martin_Luther.jpg",
  },
  "The Mughal Empire": {
    caption: "Taj Mahal",
    file: "Taj_Mahal.jpg",
    more: [
      { caption: "Agra Fort", file: "Agra_Fort.jpg" },
    ],
  },
  "Copernicus Moves the Sun": {
    caption: "Nicolaus Copernicus",
    file: "Copernicus.jpg",
  },
  "Counter-Reformation": {
    caption: "St. Peter's Basilica",
    file: "St_Peters.jpg",
  },
  "Mercator's World Atlas": {
    caption: "Mercator projection map",
    file: "Mercator.jpg",
  },
  "The Spanish Armada": {
    caption: "The Spanish Armada",
    file: "Armada.jpg",
  },
  "Shakespeare": {
    caption: "William Shakespeare",
    file: "Shakespeare.jpg",
  },
  "The Dutch East India Company (VOC)": {
    caption: "Dutch East India ship",
    file: "East_Indiaman.jpg",
  },
  "Galileo's Telescope": {
    caption: "Galileo's telescope",
    file: "Galileo_telescope.jpg",
  },
  "The Thirty Years' War": {
    caption: "Thirty Years' War battle",
    file: "Battle.jpg",
  },
  "The Scientific Method": {
    caption: "Francis Bacon",
    file: "Francis_Bacon.jpg",
  },
  "The Qing Dynasty": {
    caption: "Forbidden City, Beijing",
    file: "Forbidden_City.jpg",
  },
  "The Microscope": {
    caption: "Early microscope",
    file: "Microscope.jpg",
  },
  "The Glorious Revolution": {
    caption: "William III of England",
    file: "William_III.jpg",
  },
  "The Steam Engine": {
    caption: "Watt steam engine",
    file: "Steam_engine.jpg",
  },
  "The United States is Founded": {
    caption: "US Declaration of Independence",
    file: "Declaration_of_Independence.jpg",
  },
  "The French Revolution": {
    caption: "Storming of the Bastille",
    file: "Bastille.jpg",
  },
  "George Washington Becomes President": {
    caption: "George Washington",
    file: "George_Washington.jpg",
  },
  "The Haitian Revolution": {
    caption: "Toussaint Louverture",
    file: "Haiti.jpg",
  },
  "John Adams": {
    caption: "John Adams",
    file: "John_Adams.jpg",
  },
  "The Electric Battery": {
    caption: "Voltaic pile",
    file: "Voltaic_pile.jpg",
  },
  "Thomas Jefferson": {
    caption: "Thomas Jefferson",
    file: "Thomas_Jefferson.jpg",
  },
  "Napoleonic Wars": {
    caption: "Napoleon Bonaparte",
    file: "Napoleon.jpg",
  },
  "Hundred Years' War": {
    caption: "Joan of Arc \u2014 Hundred Years' War",
    file: "Joan_of_Arc.jpg",
  },
  "The Portuguese & Spanish Empires": {
    caption: "Age of Sail caravel",
    file: "Caravela.jpg",
  },

  "The Steam Locomotive": {
    caption: "Stephenson's Rocket locomotive",
    file: "Stephenson_Rocket.jpg",
  },
  "Beethoven": {
    caption: "Ludwig van Beethoven",
    file: "Beethoven.jpg",
  },
  "James Madison": {
    caption: "James Madison, 4th US president",
    file: "James_Madison.jpg",
  },
  "James Monroe": {
    caption: "James Monroe, 5th US president",
    file: "James_Monroe.jpg",
  },
  "The Electric Motor": {
    caption: "An early electric motor",
    file: "Electric_motor.jpg",
  },
  "Andrew Jackson": {
    caption: "Andrew Jackson, 7th US president",
    file: "Andrew_Jackson.jpg",
  },
  "Mormonism": {
    caption: "Joseph Smith, founder of Mormonism",
    file: "Joseph_Smith.jpg",
  },
  "Abolition of Slavery (UK)": {
    caption: "William Wilberforce, abolitionist",
    file: "William_Wilberforce.jpg",
  },
  "Refrigeration": {
    caption: "Early refrigeration",
    file: "Refrigerator.jpg",
  },
  "Martin Van Buren": {
    caption: "Martin Van Buren, 8th US president",
    file: "Martin_Van_Buren.jpg",
  },
  "Photography is Born": {
    caption: "Early daguerreotype camera",
    file: "Daguerreotype.jpg",
  },
  "William Henry Harrison": {
    caption: "William Henry Harrison, 9th US president",
    file: "William_Henry_Harrison.jpg",
  },
  "John Tyler": {
    caption: "John Tyler, 10th US president",
    file: "John_Tyler.jpg",
  },
  "The Telegraph": {
    caption: "Morse telegraph key",
    file: "Telegraph.jpg",
  },
  "James K. Polk": {
    caption: "James K. Polk, 11th US president",
    file: "James_K_Polk.jpg",
  },
  "The Sewing Machine": {
    caption: "An early sewing machine",
    file: "Sewing_machine.jpg",
  },
  "Anesthesia": {
    caption: "Early anesthesia (ether)",
    file: "Ether.jpg",
  },
  "The Taiping Rebellion": {
    caption: "Taiping Rebellion",
    file: "Taiping.jpg",
  },
  "Zachary Taylor": {
    caption: "Zachary Taylor, 12th US president",
    file: "Zachary_Taylor.jpg",
  },
  "Crimean War": {
    caption: "Crimean War \u2014 Florence Nightingale",
    file: "Florence_Nightingale.jpg",
  },
  "Millard Fillmore": {
    caption: "Millard Fillmore, 13th US president",
    file: "Millard_Fillmore.jpg",
  },
  "Franklin Pierce": {
    caption: "Franklin Pierce, 14th US president",
    file: "Franklin_Pierce.jpg",
  },
  "The Bessemer Process": {
    caption: "Bessemer steel converter",
    file: "Bessemer.jpg",
  },
  "James Buchanan": {
    caption: "James Buchanan, 15th US president",
    file: "James_Buchanan.jpg",
  },
  "The American Civil War": {
    caption: "American Civil War battle",
    file: "Gettysburg.jpg",
  },
  "Abraham Lincoln Leads Through Civil War": {
    caption: "Abraham Lincoln",
    file: "Abraham_Lincoln.jpg",
  },
  "Maxwell's Equations": {
    caption: "James Clerk Maxwell",
    file: "James_Clerk_Maxwell.jpg",
  },
  "Pasteur and Germ Theory": {
    caption: "Louis Pasteur",
    file: "Louis_Pasteur.jpg",
  },
  "Mendel's Laws of Inheritance": {
    caption: "Gregor Mendel",
    file: "Gregor_Mendel.jpg",
  },
  "Meiji Japan Industrialises": {
    caption: "Emperor Meiji",
    file: "Meiji.jpg",
  },
  "Meiji Restoration": {
    caption: "Meiji Restoration leaders",
    file: "Samurai.jpg",
  },
  "Ulysses S. Grant": {
    caption: "Ulysses S. Grant, 18th US president",
    file: "Ulysses_S_Grant.jpg",
  },
  "Germany Unifies": {
    caption: "Otto von Bismarck unifies Germany",
    file: "Bismarck.jpg",
  },
  "Japan Meiji Restoration": {
    caption: "Meiji-era Japan",
    file: "Tokyo.jpg",
  },
  "The Telephone": {
    caption: "Alexander Graham Bell's telephone",
    file: "Telephone.jpg",
  },
  "Rutherford B. Hayes": {
    caption: "Rutherford B. Hayes, 19th US president",
    file: "Hayes.jpg",
  },
  "The Light Bulb": {
    caption: "Edison's light bulb",
    file: "Light_bulb.jpg",
  },
  "Chinese Exclusion Act": {
    caption: "Chinese Exclusion Act era",
    file: "Chinatown.jpg",
  },
  "James A. Garfield": {
    caption: "James A. Garfield, 20th US president",
    file: "Garfield.jpg",
  },
  "Chester A. Arthur": {
    caption: "Chester A. Arthur, 21st US president",
    file: "Arthur.jpg",
  },
  "The Automobile": {
    caption: "Benz Patent-Motorwagen, first automobile",
    file: "Automobile.jpg",
  },
  "Tesla and AC Power": {
    caption: "Nikola Tesla",
    file: "Nikola_Tesla.jpg",
  },
  "Grover Cleveland": {
    caption: "Grover Cleveland, 22nd/24th US president",
    file: "Grover_Cleveland.jpg",
  },
  "Benjamin Harrison": {
    caption: "Benjamin Harrison, 23rd US president",
    file: "Benjamin_Harrison.jpg",
  },
  "Ellis Island Opens": {
    caption: "Ellis Island immigrants",
    file: "Ellis_Island.jpg",
  },
  "X-Rays Discovered": {
    caption: "First X-ray image (R\u00f6ntgen)",
    file: "X-ray.jpg",
  },
  "Radio": {
    caption: "Guglielmo Marconi and early radio",
    file: "Radio.jpg",
  },
  "William McKinley": {
    caption: "William McKinley, 25th US president",
    file: "McKinley.jpg",
  },
  "The Boxer Rebellion": {
    caption: "Boxer Rebellion, China 1900",
    file: "Boxer_Rebellion.jpg",
  },
  "Theodore Roosevelt Takes Office": {
    caption: "Theodore Roosevelt",
    file: "Theodore_Roosevelt.jpg",
  },
  "Plastic is Invented": {
    caption: "Bakelite \u2014 the first plastic",
    file: "Plastic.jpg",
  },
  "Ellis Island Peak": {
    caption: "Ellis Island Great Hall",
    file: "Immigrants.jpg",
  },
  "William Howard Taft": {
    caption: "William Howard Taft, 27th US president",
    file: "William_Howard_Taft.jpg",
  },
  "Woodrow Wilson": {
    caption: "Woodrow Wilson, 28th US president",
    file: "Woodrow_Wilson.jpg",
  },
  "The Great Migration": {
    caption: "Great Migration families",
    file: "Great_Migration.jpg",
  },
  "The Russian Revolution": {
    caption: "Vladimir Lenin, Russian Revolution",
    file: "Lenin.jpg",
  },
  "Soviet Union Founded": {
    caption: "Flag of the Soviet Union",
    file: "USSR.jpg",
  },
  "Warren G. Harding": {
    caption: "Warren G. Harding, 29th US president",
    file: "Harding.jpg",
  },
  "Calvin Coolidge": {
    caption: "Calvin Coolidge, 30th US president",
    file: "Calvin_Coolidge.jpg",
  },
  "The Rocket": {
    caption: "V-2 rocket",
    file: "Rocket.jpg",
  },
  "Television": {
    caption: "Early television set",
    file: "Television.jpg",
  },
  "Commonwealth of Nations": {
    caption: "Commonwealth flags",
    file: "Commonwealth.jpg",
  },
  "Herbert Hoover": {
    caption: "Herbert Hoover, 31st US president",
    file: "Herbert_Hoover.jpg",
  },
  "Radar": {
    caption: "Early radar station",
    file: "Radar.jpg",
  },
  "Spanish Civil War": {
    caption: "Guernica by Picasso \u2014 Spanish Civil War",
    file: "Guernica.jpg",
  },
  "Nuclear Fission": {
    caption: "Nuclear fission diagram",
    file: "Otto_Hahn.jpg",
  },
  "The Jet Engine": {
    caption: "Early jet engine",
    file: "Jet_engine.jpg",
  },
  "The Helicopter": {
    caption: "Igor Sikorsky's helicopter",
    file: "Helicopter.jpg",
  },
  "Olympics Revived": {
    caption: "Ancient Olympia, birthplace of the Games",
    file: "Olympia.jpg",
  },
  "Boer War": {
    caption: "Boer fighters",
    file: "Boers.jpg",
  },
  "Russian Civil War": {
    caption: "Leon Trotsky, founder of the Red Army",
    file: "Trotsky.jpg",
  },
  "Women's Suffrage (US)": {
    caption: "Suffrage march for votes for women",
    file: "Suffrage.jpg",
  },
  "The Great Depression": {
    caption: "Migrant Mother (Dorothea Lange, 1936)",
    file: "Migrant_Mother.jpg",
  },
  "World Cup First (1930)": {
    caption: "Association football",
    file: "Soccer.jpg",
  },
  "FDR and the New Deal": {
    caption: "TVA dam \u2014 signature New Deal public works",
    file: "TVA.jpg",
  },

  "Bracero Program": {
    caption: "Bracero farm workers",
    file: "Farm_workers.jpg",
  },
  "Bretton Woods Conference": {
    caption: "Mount Washington Hotel, Bretton Woods",
    file: "Bretton_Woods.jpg",
  },
  "Microwave Oven": {
    caption: "A microwave oven",
    file: "Microwave.jpg",
  },
  "India Gains Independence": {
    caption: "Mahatma Gandhi",
    file: "Gandhi.jpg",
  },
  "The State of Israel is Founded": {
    caption: "David Ben-Gurion declares independence",
    file: "Israel.jpg",
  },
  "The Korean War": {
    caption: "Korean War",
    file: "Korean_War.jpg",
  },
  "People's Republic of China": {
    caption: "Mao Zedong proclaims the PRC",
    file: "Mao_Zedong.jpg",
  },
  "The Solar Cell": {
    caption: "Solar panels",
    file: "Solar_cell.jpg",
  },
  "The Vietnam War": {
    caption: "Vietnam War",
    file: "Vietnam.jpg",
  },
  "The Silicon Chip": {
    caption: "An integrated circuit",
    file: "Integrated_circuit.jpg",
  },
  "The Pacemaker": {
    caption: "A cardiac pacemaker",
    file: "Pacemaker.jpg",
  },
  "JFK and the New Frontier": {
    caption: "John F. Kennedy",
    file: "John_F_Kennedy.jpg",
  },
  "Silent Spring": {
    caption: "Rachel Carson, author of Silent Spring",
    file: "DDT.jpg",
  },
  "Civil Rights Act (1964)": {
    caption: "Martin Luther King Jr.",
    file: "Martin_Luther_King.jpg",
  },
  "Hart-Celler Immigration Act": {
    caption: "Immigration to America",
    file: "Immigration.jpg",
  },
  "The Laser": {
    caption: "A laser beam",
    file: "Laser.jpg",
  },
  "Harry S. Truman": {
    caption: "Harry S. Truman, 33rd US president",
    file: "Harry_S_Truman.jpg",
  },
  "Dwight D. Eisenhower": {
    caption: "Dwight D. Eisenhower, 34th US president",
    file: "Dwight_D_Eisenhower.jpg",
  },
  "The Internet (ARPANET)": {
    caption: "Early ARPANET computer",
    file: "Computer.jpg",
  },
  "Fiber Optics": {
    caption: "Fiber optic cables",
    file: "Fujikura optic fiber at Science Museum.jpg",
  },
  "The CT Scanner": {
    caption: "A CT scanner",
    file: "CT_scan.jpg",
  },
  "Lyndon B. Johnson": {
    caption: "Lyndon B. Johnson, 36th US president",
    file: "Johnson.jpg",
  },
  "Richard Nixon": {
    caption: "Richard Nixon, 37th US president",
    file: "Richard_Nixon.jpg",
  },
  "Apollo-Soyuz: East Meets West in Orbit": {
    caption: "Apollo-Soyuz handshake in orbit",
    file: "Soyuz.jpg",
  },
  "Personal Computer": {
    caption: "Apple II personal computer",
    file: "Apple_II.jpg",
  },
  "MRI Scanner": {
    caption: "An MRI scanner",
    file: "MRI.jpg",
  },
  "China's Economic Miracle": {
    caption: "Shanghai skyline",
    file: "Shanghai.jpg",
  },
  "GPS Navigation": {
    caption: "GPS satellite",
    file: "GPS.jpg",
  },
  "IVF (Test Tube Baby)": {
    caption: "IVF embryo",
    file: "IVF.jpg",
  },
  "Ronald Reagan's Presidency": {
    caption: "Ronald Reagan, 40th US president",
    file: "Ronald_Reagan.jpg",
  },
  "Refugee Convention": {
    caption: "Refugees (UNHCR)",
    file: "Refugee.jpg",
  },
  "3D Printing": {
    caption: "A 3D printer",
    file: "3D_printer.jpg",
  },
  "EEC Founded": {
    caption: "European flag",
    file: "Europe.jpg",
  },
  "Earth Day": {
    caption: "Earth from space",
    file: "Earth.jpg",
  },
  "The World Wide Web": {
    caption: "Tim Berners-Lee",
    file: "Tim_Berners-Lee.jpg",
    more: [
      { caption: "The first web server: a NeXT cube at CERN", file: "First_Web_Server.jpg" },
    ],
  },
  "Stonewall Uprising": {
    caption: "Stonewall Inn",
    file: "Stonewall.jpg",
  },
  "The Gulf War": {
    caption: "Operation Desert Storm",
    file: "Desert_Storm.jpg",
  },
  "A Multi-Polar World Emerges": {
    caption: "Globalization",
    file: "Globalization.jpg",
  },
  "European Union Founded": {
    caption: "EU flag",
    file: "EU_flag.jpg",
  },
  "Bill Clinton": {
    caption: "Bill Clinton, 42nd US president",
    file: "Bill_Clinton.jpg",
  },
  "NAFTA": {
    caption: "North American trade",
    file: "Trade.jpg",
  },
  "Stem Cells Discovered": {
    caption: "Stem cells",
    file: "Cells.jpg",
  },
  "Kyoto Protocol": {
    caption: "Kyoto, Japan",
    file: "Kyoto.jpg",
  },
  "George W. Bush": {
    caption: "George W. Bush, 43rd US president",
    file: "George_W_Bush.jpg",
  },
  "War in Afghanistan": {
    caption: "Afghanistan",
    file: "Afghanistan.jpg",
  },
  "Iraq War": {
    caption: "Baghdad, Iraq War",
    file: "Baghdad.jpg",
  },
  "Woodstock (1969)": {
    caption: "Woodstock festival crowd",
    file: "Woodstock.jpg",
  },
  "Arab-Israeli Wars": {
    caption: "Six-Day War",
    file: "Sinai.jpg",
  },
  "2008 Financial Crisis": {
    caption: "Wall Street",
    file: "Wall_Street.jpg",
  },
  "Barack Obama Elected": {
    caption: "Barack Obama, 44th US president",
    file: "Barack_Obama.jpg",
  },
  "Falklands War": {
    caption: "Falkland Islands",
    file: "Falkland_Islands.jpg",
  },
  "DACA": {
    caption: "Dreamers march",
    file: "Dreamers.jpg",
  },
  "African Union": {
    caption: "African Union headquarters",
    file: "African_Union.jpg",
  },
  "Same-Sex Marriage (US)": {
    caption: "Rainbow flag",
    file: "Marriage.jpg",
  },
  "Donald Trump": {
    caption: "Donald Trump, 45th/47th US president",
    file: "Donald_Trump.jpg",
  },
  "Arab League": {
    caption: "Arab League",
    file: "Cairo.jpg",
  },
  "Organization of American States": {
    caption: "OAS headquarters",
    file: "OAS.jpg",
  },
  "mRNA Vaccines": {
    caption: "mRNA vaccine vial",
    file: "Vaccine.jpg",
  },
  "Joe Biden": {
    caption: "Joe Biden, 46th US president",
    file: "Joe_Biden.jpg",
  },
  "Syrian Refugee Crisis": {
    caption: "Syrian refugees",
    file: "Syria.jpg",
  },
  "Ukrainian Refugee Crisis": {
    caption: "Kyiv, Ukraine",
    file: "Ukraine.jpg",
  },
  "Decolonization": {
    caption: "African independence",
    file: "Africa.jpg",
  },
  "The Civil Rights Movement": {
    caption: "Selma march",
    file: "Selma.jpg",
  },
  "The Feminist Movement": {
    caption: "Women's march",
    file: "Feminism.jpg",
  },
  "The Digital Revolution": {
    caption: "Smartphone",
    file: "Smartphone.jpg",
  },
  "The Space Age": {
    caption: "Saturn V launch",
    file: "Saturn_V.jpg",
  },
  "Gerald Ford": {
    caption: "Gerald Ford, 38th US president",
    file: "Gerald_Ford.jpg",
  },
  "Jimmy Carter": {
    caption: "Jimmy Carter, 39th US president",
    file: "Jimmy_Carter.jpg",
  },
  "Mars Rovers": {
    caption: "Curiosity rover on Mars",
    file: "Curiosity.jpg",
  },
  "Voyager Probes": {
    caption: "Voyager probe",
    file: "Voyager.jpg",
  },
  "Marshall Plan": {
    caption: "Rebuilding Europe \u2014 Marshall Plan aid",
    file: "Europe.jpg",
  },
  "The Contraceptive Pill": {
    caption: "Medicine \u2014 the Pill (1960)",
    file: "Medicine.jpg",
  },
  "Korean War": {
    caption: "Korea",
    file: "Korea.jpg",
  },
  "NATO Founded": {
    caption: "Brussels \u2014 NATO headquarters",
    file: "Brussels.jpg",
  },
  "Gulf War": {
    caption: "Desert Storm, 1991",
    file: "Desert.jpg",
  },
  "Bitcoin": {
    caption: "Blockchain \u2014 the technology behind Bitcoin",
    file: "Blockchain.jpg",
  },
  "ASEAN": {
    caption: "Bangkok \u2014 founding ASEAN capital",
    file: "Bangkok.jpg",
  },
  "George H.W. Bush": {
    caption: "George H.W. Bush, 41st US president",
    file: "Bush.jpg",
  },

  "First Mars Colony": {
    caption: "Artist's impression of a Mars colony",
    file: "Mars_colony.jpg",
  },
  "Mars Colony": {
    caption: "Mars \u2014 destination for a future colony",
    file: "Mars.jpg",
  },
  "First Human on Mars": {
    caption: "An astronaut on Mars (artist's impression)",
    file: "Mars.jpg",
  },
  "Terraforming Mars": {
    caption: "Mars \u2014 a candidate for future terraforming",
    file: "Mars.jpg",
  },
  "AI Passes the Turing Threshold": {
    caption: "A humanoid robot",
    file: "Robot.jpg",
  },
  "Artificial General Intelligence": {
    caption: "A robot \u2014 future general intelligence",
    file: "Robot.jpg",
  },
  "Fusion Energy Goes Commercial": {
    caption: "A fusion reactor",
    file: "Fusion.jpg",
  },
  "Fusion Energy": {
    caption: "Fusion energy concept",
    file: "Fusion.jpg",
  },
  "Lunar Base Established": {
    caption: "The Moon \u2014 site of a future base",
    file: "Moon.jpg",
  },
  "Quantum Computing": {
    caption: "A quantum processor",
    file: "Quantum.jpg",
  },
  "Brain-Computer Interfaces": {
    caption: "Neurons \u2014 the target of BCIs",
    file: "Neuron.jpg",
  },
  "Longevity Escape Velocity": {
    caption: "A brain scan \u2014 aging research",
    file: "Brain_scan.jpg",
  },
  "Space Tourism": {
    caption: "A SpaceX launch \u2014 commercial spaceflight",
    file: "SpaceX.jpg",
  },
  "Asteroid Mining": {
    caption: "An asteroid",
    file: "Asteroid.jpg",
  },
  "Carbon Capture": {
    caption: "A factory \u2014 carbon capture target",
    file: "Factory.jpg",
  },
  "Autonomous Vehicles": {
    caption: "Highway traffic \u2014 soon driverless",
    file: "Highway.jpg",
  },
  "Synthetic Biology": {
    caption: "A biology lab",
    file: "Lab.jpg",
  },
  "Universal Basic Income": {
    caption: "Money \u2014 the basis of UBI",
    file: "Money.jpg",
  },
  "Space Elevator": {
    caption: "An elevator cable concept",
    file: "Cable.jpg",
  },
  "Space-Based Solar Power": {
    caption: "Solar panels",
    file: "Solar_panels.jpg",
  },
  "Mind Uploading": {
    caption: "A brain scan \u2014 mapping the mind",
    file: "Brain_scan.jpg",
  },
  "Population Peaks": {
    caption: "A crowded city",
    file: "Crowd.jpg",
  },
  "The 2100 Problem": {
    caption: "Earth at night \u2014 the century ahead",
    file: "Earth_night.jpg",
  },

  "WikiLeaks Publishes Cablegate": {
    caption: "WikiLeaks founder Julian Assange",
    file: "Julian_Assange.jpg",
  },
  "Silk Road: Crime on the Dark Web": {
    caption: "Ross Ulbricht, convicted Silk Road founder",
    file: "Ross_Ulbricht.jpg",
  },
  "Snowden Reveals Mass Surveillance": {
    caption: "Edward Snowden in 2013",
    file: "Edward_Snowden.jpg",
  },
  "Ethereum and Smart Contracts": {
    caption: "The Ethereum logo",
    file: "Ethereum.jpg",
  },
  "Assange Arrested in London": {
    caption: "Free Assange protest art",
    file: "Free_Assange.jpg",
  },
  "Stuxnet: The First Cyberweapon": {
    caption: "A centrifuge cascade like those Stuxnet wrecked",
    file: "Stuxnet.jpg",
  },
};

/* -------------------------------------------------------------
   Log-scale positioning.
   Map yearsAgo (0 to 13.8e9) onto the track width.
   We use log10(yearsAgo + 1) so human history isn't crushed
   into an invisible sliver at the right edge.
   ------------------------------------------------------------- */
let scaleMode = "deep"; // "deep" (all 13.8 Bya, log) | "human" (farming → today, log)

function fracFor(i) {
  const m = MILESTONES[i];
  if (scaleMode === "human") {
    return TimelineCore.visibleInCivilization(m) ? TimelineCore.fracFor(m.yearsAgo, HUMAN_MAX) : null;
  }
  if (scaleMode === "powers") {
    if (m.era !== "World Powers") return null; // only superpower events
    const oldest = Math.max(...MILESTONES.filter((mm) => mm.era === "World Powers").map((mm) => mm.yearsAgo));
    return TimelineCore.fracFor(m.yearsAgo, oldest); // scale to the Powers range itself
  }
  if (scaleMode === "future") {
    if (m.yearsAgo >= 0) return null; // only future events
    const futureEvents = MILESTONES.filter((mm) => mm.yearsAgo < 0);
    const minFuture = Math.min(...futureEvents.map((mm) => mm.yearsAgo));
    return TimelineCore.fracFor(-m.yearsAgo, -minFuture);
  }
  // deep time: clamp future events to present
  if (m.yearsAgo < 0) return 1;
  return TimelineCore.fracFor(m.yearsAgo, MAX_YEARS);
}



/* -------------------------------------------------------------
   Format times for labels
   ------------------------------------------------------------- */

/* -------------------------------------------------------------
   Render markers
   ------------------------------------------------------------- */
const markersContainer = document.getElementById("markers");
const connectorsContainer = document.getElementById("connectors");
const track = document.getElementById("track");

MILESTONES.forEach((m, i) => {
  const frac = fracFor(i);

  const color = eventColor(i);
  const colorSoft = eventColorAlpha(i, 0.3);

  const marker = document.createElement("div");
  marker.className = "marker";
  marker.setAttribute("aria-label", `${m.title}, ${formatTime(m.yearsAgo)}`);
  marker.setAttribute("role", "button");
  marker.tabIndex = 0;
  marker.style.left = `${(frac * 100).toFixed(4)}%`;
  marker.style.background = color;
  marker.style.boxShadow = `0 0 0 3px ${colorSoft}`;
  marker.dataset.index = i;
  marker.dataset.era = m.era;

  const label = document.createElement("div");
  label.className = "marker-label";
  label.textContent = `${formatShort(m.yearsAgo)} · ${m.title}`;
  label.style.left = `${(frac * 100).toFixed(4)}%`;
  label.style.borderLeft = `2px solid ${color}`;
  label.style.paddingLeft = "6px";

  const connector = document.createElement("div");
  connector.className = "connector";
  connector.style.left = `${(frac * 100).toFixed(4)}%`;
  connector.style.background = eventColorAlpha(i, 0.33);

  markersContainer.appendChild(marker);
  markersContainer.appendChild(label);
  connectorsContainer.appendChild(connector);
});

/* Store positions so we can sync connectors */
const markerEls = Array.from(markersContainer.querySelectorAll(".marker"));
const connectorEls = Array.from(connectorsContainer.querySelectorAll(".connector"));
const labelEls = Array.from(markersContainer.querySelectorAll(".marker-label"));

/* Make labels clickable to select their event (mirrors marker click) */
labelEls.forEach((el, i) => {
  el.style.pointerEvents = "auto";
  el.setAttribute("role", "button");
  el.tabIndex = 0;
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    cancelClose();
    pinnedIndex = (pinnedIndex === i) ? null : i;
    hoveredIndex = null;
    updatePanel();
  });
  el.addEventListener("mouseenter", () => {
    cancelClose();
    hoveredIndex = i;
    updatePanel();
  });
  el.addEventListener("mouseleave", () => {
    hoveredIndex = null;
    if (pinnedIndex === null) scheduleClose();
  });
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    pinnedIndex = (pinnedIndex === i) ? null : i;
    hoveredIndex = null;
    updatePanel();
    if (pinnedIndex === i && panel.classList.contains("open")) {
      panelReturnFocus = el;
      panel.focus({ preventScroll: true });
    }
  });
});

/* -------------------------------------------------------------
   Staggered label layout.
   Labels sit in tiers above the number line; when two labels
   would overlap horizontally the lower one moves to the next
   tier up, so nothing is jumbled together.
   ------------------------------------------------------------- */
function layoutLabels() {
  const mobile = window.innerWidth <= 640;
  const lineTop = mobile ? 150 : 200;
  const tierH = mobile ? 20 : 22;
  const maxAbove = 4;   // tiers above the line before overflowing below
  const trackRect = track.getBoundingClientRect();

  const items = Array.from(labelEls)
    .filter((el) => el.style.display !== "none")
    .map((el) => {
      // provisional
      el.style.top = `${lineTop - 10 - tierH}px`;
      const r2 = el.getBoundingClientRect();
      return { el, x: r2.left - trackRect.left, w: r2.width };
    });

  items.sort((a, b) => a.x - b.x);

  // Two-pass collision: prefer above the line; overflow to below when crowded.
  const aboveRows = [];  // aboveRows[t] = array of {x,w}
  const belowRows = [];  // belowRows[t] = array of {x,w}
  const clash = (row, x, w, minGap) => row.some((o) => !(x + w + minGap < o.x || o.x + o.w + minGap < x));

  items.forEach((it) => {
    const minGap = 8;
    // try above
    let placed = false;
    let t = 0;
    for (; t <= maxAbove; t++) {
      const row = aboveRows[t] || (aboveRows[t] = []);
      if (!clash(row, it.x, it.w, minGap)) { placed = true; break; }
    }
    if (placed) {
      (aboveRows[t] = aboveRows[t] || []).push({ x: it.x, w: it.w });
      it.el.style.top = `${lineTop - 10 - (t + 1) * tierH}px`;
      it.el.dataset.side = "above";
      return;
    }
    // overflow below
    let bt = 0;
    for (; bt <= maxAbove; bt++) {
      const row = belowRows[bt] || (belowRows[bt] = []);
      if (!clash(row, it.x, it.w, minGap)) { placed = true; break; }
    }
    if (!placed) bt = belowRows.length;
    (belowRows[bt] = belowRows[bt] || []).push({ x: it.x, w: it.w });
    it.el.style.top = `${lineTop + 14 + (bt + 1) * tierH}px`;
    it.el.dataset.side = "below";
  });
}

layoutLabels();

/* Re-stagger when the window (and thus the vw-scaled track) changes */
let resizeRaf = null;
window.addEventListener("resize", () => {
  if (resizeRaf) cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    layoutLabels();
    updateWash();
  });
});

/* -------------------------------------------------------------
   Context wash — background colored by the events in view.
   ------------------------------------------------------------- */
const washBlobs = Array.from(document.querySelectorAll(".wash .blob"));

function updateWash() {
  const vp = viewportEl;
  if (!vp) return;
  const vr = vp.getBoundingClientRect();
  const cx = vr.left + vr.width / 2;

  const nearest = markerEls
    .filter((el) => el.style.display !== "none")
    .map((el) => {
      const r = el.getBoundingClientRect();
      return { el, i: Number(el.dataset.index), d: Math.abs(r.left + r.width / 2 - cx) };
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, washBlobs.length);

  washBlobs.forEach((blob, k) => {
    const it = nearest[k];
    if (!it) return;
    const r = it.el.getBoundingClientRect();
    blob.style.left = `${r.left + window.scrollX - window.innerWidth * 0.28}px`;
    blob.style.top = `${r.top - window.innerHeight * 0.18}px`;
    blob.style.background = eventColorAlpha(it.i, 0.16 - k * 0.03);
  });
}

const viewportEl = document.querySelector(".viewport");
viewportEl.addEventListener("scroll", () => {
  if (washRaf) cancelAnimationFrame(washRaf);
  washRaf = requestAnimationFrame(updateWash);
});
let washRaf = null;

updateWash();

/* -------------------------------------------------------------
   Panel / detail logic
   ------------------------------------------------------------- */
const panel = document.getElementById("panel");
const panelTitle = document.getElementById("panel-title");
const panelTime = document.getElementById("panel-time");
const panelBody = document.getElementById("panel-body");
const closeBtn = document.getElementById("close-btn");

let pinnedIndex = null;   // clicked / selected marker (stays open)
let hoveredIndex = null;  // marker currently hovered
let closeTimer = null;

function setMarkerActive(index) {
  markerEls.forEach((el, i) => {
    const color = eventColor(i);
    el.classList.toggle("active", i === index);
    if (i === index) {
      el.style.background = color;
      el.style.boxShadow = `0 0 0 5px ${eventColorAlpha(i, 0.34)}, 0 0 18px ${eventColorAlpha(i, 0.55)}`;
      el.style.transform = "translate(-50%, -50%) scale(1.5)";
    } else {
      el.style.boxShadow = `0 0 0 3px ${eventColorAlpha(i, 0.3)}`;
      el.style.transform = "translate(-50%, -50%)";
    }
  });
  connectorEls.forEach((el, i) => {
    el.classList.toggle("active", i === index);
    if (i === index) {
      el.style.background = eventColor(i);
      el.style.height = "90px";
    } else {
      el.style.background = eventColorAlpha(i, 0.33);
      el.style.height = "0";
    }
  });
}

/* Human-friendly gap between two events, e.g. "66 million years" */
function formatGap(years) {
  const a = Math.abs(years);
  if (a < 1) {
    const mo = Math.max(1, Math.round(a * 12));
    return mo === 1 ? "1 month" : mo + " months";
  }
  const r = Math.abs(Math.round(a));
  const trim = (v) => (Math.round(v * 100) / 100).toString();
  if (r >= 1e9) return trim(r / 1e9) + " billion years";
  if (r >= 1e6) return trim(r / 1e6) + " million years";
  if (r >= 1000) return r.toLocaleString("en-US") + " years";
  return r === 1 ? "1 year" : r + " years";
}

/* Gallery state: which shot of an event the strip shows (default: primary). */
const stripImgChoice = {};

function mediaShots(media, title) {
  const shots = [];
  if (media && (media.url || media.file)) {
    shots.push({ caption: media.caption || title, src: media.url || COMMONS_FILE(media.file) });
    (media.more || []).forEach(function (extra) {
      if (extra && (extra.url || extra.file)) {
        shots.push({ caption: extra.caption || title, src: extra.url || COMMONS_FILE(extra.file) });
      }
    });
  }
  return shots;
}

function renderDetail(index) {
  const m = MILESTONES[index];
  const lang = (typeof uiLang !== "undefined" ? uiLang : "en") || "en";
  const tr = (m.translations && m.translations[lang]) ? m.translations[lang] : null;
  const kidText = (tr && tr.kid) ? tr.kid : m.kid;
  const funText = (tr && tr.fun) ? tr.fun : m.fun;
  const summaryText = (tr && tr.summary) ? tr.summary : m.summary;
  const deepTexts = (tr && tr.deep) ? tr.deep : m.deep;
  panelTitle.textContent = m.title;
  panelTime.textContent = formatTime(m.yearsAgo);

  /* Era-tinted header chrome */
  const tint = eventColor(index);
  panel.style.setProperty("--panel-accent", tint);
  panel.style.setProperty("--panel-tint", eventColorAlpha(index, 0.1));
  if (typeof prevBtn !== "undefined" && prevBtn) {
    prevBtn.disabled = index <= 0;
    nextBtn.disabled = index >= MILESTONES.length - 1;
  }

  const color = eventColor(index);
    const era = document.createElement("div");
  era.className = "era-chip";
  era.style.setProperty("--era-color", color);
  era.textContent = "";
  {
    const dot = document.createElement("span");
    dot.className = "dot";
    era.appendChild(dot);
    era.appendChild(document.createTextNode(m.era));
  }

  /* For young explorers — pitched at a 6-year-old */
  const kid = document.createElement("div");
  kid.className = "kid-card";
  const kidH = document.createElement("h3");
  kidH.textContent = (TimelineCore.STRINGS[uiLang] || TimelineCore.STRINGS.en).kidTitle;
  const kidP = document.createElement("p");
  kidP.textContent = kidText;
  const funP = document.createElement("p");
  funP.className = "fun";
  funP.textContent = `💡 Did you know? ${funText}`;
  kid.appendChild(kidH);
  kid.appendChild(kidP);
  kid.appendChild(funP);

  /* The bigger story — general audience */
  const story = document.createElement("div");
  story.className = "story-cell";
  const storyH = document.createElement("h3");
  storyH.textContent = (TimelineCore.STRINGS[uiLang] || TimelineCore.STRINGS.en).storyTitle;
  const storyP = document.createElement("p");
  const lens = (localStorage.getItem("ct-lens") || "scientific");
  const perspective = (m.perspectives && m.perspectives[lens]) ? m.perspectives[lens] : summaryText;
  storyP.textContent = perspective;
  story.appendChild(storyH);
  story.appendChild(storyP);

  const twoCol = document.createElement("div");
  twoCol.className = "two-col";
  twoCol.appendChild(kid);
  twoCol.appendChild(story);

  /* Go deeper — expert level: numbers, mechanisms, open questions */
  const deep = document.createElement("div");
  deep.className = "detail-block";
  const deepH = document.createElement("h3");
  deepH.textContent = (TimelineCore.STRINGS[uiLang] || TimelineCore.STRINGS.en).deepTitle;
  const ul = document.createElement("ul");
  deepTexts.forEach((d) => {
    const li = document.createElement("li");
    li.textContent = d;
    ul.appendChild(li);
  });
  deep.appendChild(deepH);
  deep.appendChild(ul);

  /* Words to know: glossary terms used in this event's text */
  const glossary = document.createElement("div");
  glossary.className = "glossary-chips";
  const glTitle = document.createElement("span");
  glTitle.className = "gl-title";
  glTitle.textContent = "🔤 Words to know";
  glossary.appendChild(glTitle);
  const haystack = (m.kid + " " + m.summary + " " + m.deep.join(" ")).toLowerCase();
  const matches = TimelineCore.glossaryTermsFor(haystack);
  matches.forEach(function (pair) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "glossary-chip";
    chip.textContent = pair.term;
    chip.title = pair.def;
    chip.dataset.term = pair.term;
    glossary.appendChild(chip);
  });
  if (matches.length === 0) {
    glTitle.textContent = "";
    glossary.style.display = "none";
  } else {
    const moreChip = document.createElement("button");
    moreChip.type = "button";
    moreChip.className = "glossary-chip";
    moreChip.textContent = "see all terms";
    moreChip.id = "glossary-open-inline";
    glossary.appendChild(moreChip);
  }

  panelBody.innerHTML = "";

  /* Bottom story strip: what came before / now viewing / what came after.
     Every card carries the same info: picture, title, date, gap, kid summary. */
  const strip = document.getElementById("story-strip");
  if (strip) {
    strip.innerHTML = "";
    const cards = [];
    if (index > 0) cards.push({ idx: index - 1, nav: "prev", dir: "What came before" });
    cards.push({ idx: index, nav: "now", dir: "Now viewing" });
    if (index < MILESTONES.length - 1) cards.push({ idx: index + 1, nav: "next", dir: "What came after" });
    cards.forEach(function (c) {
      const cm = MILESTONES[c.idx];
      const cLang = (typeof uiLang !== "undefined" ? uiLang : "en") || "en";
      const cTr = (cm.translations && cm.translations[cLang]) ? cm.translations[cLang] : null;
      const cKid = (cTr && cTr.kid) ? cTr.kid : cm.kid;
      const cMedia = EVENT_MEDIA[cm.title];
      const el = document.createElement(c.nav === "now" ? "div" : "button");
      el.className = "story-card" + (c.nav === "now" ? " current" : "");
      el.dataset.nav = c.nav;
      if (c.nav !== "now") el.type = "button";
      el.style.setProperty("--era-color", eventColor(c.idx));
      const shots = mediaShots(cMedia, cm.title);
      if (shots.length) {
        const pick = Math.min(stripImgChoice[cm.title] || 0, shots.length - 1);
        const img = document.createElement("img");
        img.src = shots[pick].src;
        img.referrerPolicy = "no-referrer";
        img.alt = shots[pick].caption;
        img.loading = "lazy";
        img.addEventListener("error", () => { img.style.display = "none"; });
        el.appendChild(img);
      }
      const body = document.createElement("div");
      body.className = "scard-body";
      const dEl = document.createElement("div");
      dEl.className = "sdir";
      dEl.textContent = c.dir;
      const tEl = document.createElement("div");
      tEl.className = "stitle";
      tEl.textContent = cm.title;
      const gEl = document.createElement("div");
      gEl.className = "sgap";
      gEl.textContent = c.nav === "now"
        ? formatTime(cm.yearsAgo)
        : formatGap(cm.yearsAgo - m.yearsAgo) + (c.idx < index ? " earlier" : " later") +
          " \u00b7 " + formatTime(cm.yearsAgo);
      const kEl = document.createElement("div");
      kEl.className = "skid";
      kEl.textContent = cKid;
      body.appendChild(dEl);
      body.appendChild(tEl);
      body.appendChild(gEl);
      body.appendChild(kEl);
      if (c.nav === "now") {
        const det = document.createElement("button");
        det.type = "button";
        det.className = "scard-details seg";
        det.textContent = "Details";
        det.addEventListener("click", function (e) {
          e.stopPropagation();
          openPanel();
          const idx = displayedIndex();
          panelReturnFocus = idx !== null ? markerEls[idx] : null;
          panel.focus({ preventScroll: true });
        });
        body.appendChild(det);
      }
      el.appendChild(body);
      if (c.nav !== "now") el.addEventListener("click", function () { selectEvent(c.idx); });
      strip.appendChild(el);
    });
    strip.style.display = "";
    strip.removeAttribute("hidden");
    strip.classList.remove("hidden");
  }
  panelBody.appendChild(era);
  panelBody.appendChild(twoCol);
  panelBody.appendChild(deep);
  panelBody.appendChild(glossary);

  /* Progress tracking */
  try {
    const read = JSON.parse(localStorage.getItem("ct-read") || "[]");
    if (read.indexOf(m.title) === -1) {
      read.push(m.title);
      localStorage.setItem("ct-read", JSON.stringify(read));
    }
    const badge = document.getElementById("progress-badge");
    if (badge) badge.textContent = read.length + " / " + MILESTONES.length + " read";
  } catch { /* best-effort: ignore failure and continue */ }

  if (LEARN_MORE[m.title]) {
    const more = document.createElement("a");
    more.className = "learn-more";
    more.href = LEARN_MORE[m.title];
    more.target = "_blank";
    more.rel = "noopener";
    more.textContent = (TimelineCore.STRINGS[uiLang] || TimelineCore.STRINGS.en).readMore.replace("🔗 Read more", "🔗") + ": " + m.title + " · Wikipedia";
    panelBody.appendChild(more);
  }

  /* See-also cross-references */
  if (m.seeAlso && m.seeAlso.length) {
    const sa = document.createElement("div");
    sa.className = "see-also";
    const saTitle = document.createElement("span");
    saTitle.className = "gl-title";
    saTitle.textContent = "🔗 See also";
    sa.appendChild(saTitle);
    m.seeAlso.forEach(function (title) {
      const idx = MILESTONES.findIndex(function (mm) { return mm.title === title; });
      if (idx === -1) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "glossary-chip";
      btn.textContent = title;
      btn.title = formatTime(MILESTONES[idx].yearsAgo);
      btn.addEventListener("click", function () { selectEvent(idx); });
      sa.appendChild(btn);
    });
    if (sa.children.length > 1) panelBody.appendChild(sa);
  }

  /* More images: thumbnails of every shot; picking one swaps the strip photo */
  const myShots = mediaShots(EVENT_MEDIA[m.title], m.title);
  if (myShots.length > 1) {
    const gal = document.createElement("div");
    gal.className = "detail-block more-images";
    const galH = document.createElement("h3");
    galH.textContent = "More images (" + myShots.length + ")";
    gal.appendChild(galH);
    const row = document.createElement("div");
    row.className = "more-images-row";
    myShots.forEach(function (shot, si) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "more-images-thumb" + ((stripImgChoice[m.title] || 0) === si ? " picked" : "");
      b.title = shot.caption;
      b.setAttribute("aria-label", "Show image: " + shot.caption);
      const th = document.createElement("img");
      th.src = shot.src;
      th.alt = shot.caption;
      th.loading = "lazy";
      th.referrerPolicy = "no-referrer";
      th.addEventListener("error", () => { b.style.display = "none"; });
      b.appendChild(th);
      b.addEventListener("click", function () {
        stripImgChoice[m.title] = si;
        updatePanel();
      });
      row.appendChild(b);
    });
    gal.appendChild(row);
    panelBody.appendChild(gal);
  }
}

function displayedIndex() {
  return hoveredIndex !== null ? hoveredIndex : pinnedIndex;
}

function isNarrowLayout() {
  return window.innerWidth < 1100;
}

function openPanel() {
  panel.classList.add("open");
}

function updatePanel() {
  const idx = displayedIndex();
  if (idx === null) {
    const focusWasInside = panel.contains(document.activeElement);
    panel.classList.remove("open");
    setMarkerActive(null);
    const strip = document.getElementById("story-strip");
    if (strip) { strip.style.display = "none"; strip.setAttribute("hidden", ""); strip.classList.add("hidden"); strip.innerHTML = ""; }
    // Never leave keyboard focus inside the now-hidden panel.
    if (focusWasInside) {
      const back = panelReturnFocus;
      if (back && document.contains(back) && back.getClientRects().length > 0) returnFocusQuietly(back);
      else track.focus({ preventScroll: true });
    }
    panelReturnFocus = null;
    return;
  }
  // Wide screens open the detail sidebar automatically; narrow screens show
  // the story strip instead and open the bottom sheet only on demand
  // (Details button, panel arrows) so the timeline stays visible.
  if (!isNarrowLayout() || panel.classList.contains("open")) panel.classList.add("open");
  setMarkerActive(idx);
  renderDetail(idx);
  if (pinnedIndex !== null) updateHash();
}

function scheduleClose() {
  if (closeTimer) clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    if (pinnedIndex === null && hoveredIndex === null) {
      updatePanel();
    }
  }, 120);
}

function cancelClose() {
  if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
}

/* -------------------------------------------------------------
   Focus management. Overlays (modals + the detail panel) move
   focus in when they open, trap Tab while open, and hand focus
   back to whatever opened them when they close.
   ------------------------------------------------------------- */
const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

let overlayTrap = null;           // modal that currently owns the keyboard
let overlayOpener = null;         // element that receives focus back on close
let panelReturnFocus = null;      // element the panel returns focus to on close
let suppressMarkerReopen = false; // true while returning focus after a close

function focusablesIn(container) {
  return Array.prototype.filter.call(
    container.querySelectorAll(FOCUSABLE),
    (el) => el.getClientRects().length > 0
  );
}

/* Remember the opener, own the Tab trap, and move focus into the
   modal once it has had a frame to paint. */
function openModalFocus(modal, firstFocus, opener) {
  overlayOpener = opener || document.activeElement;
  overlayTrap = modal;
  setTimeout(firstFocus, 60);
}

function closeModalFocus(modal) {
  if (overlayTrap === modal) overlayTrap = null;
  const opener = overlayOpener;
  overlayOpener = null;
  if (!opener || opener === document.body) return;
  if (!document.contains(opener) || opener.getClientRects().length === 0) return;
  opener.focus();
}

/* One Tab trap for whichever modal is open: Tab cycles inside it. */
document.addEventListener("keydown", function (e) {
  if (e.key !== "Tab" || !overlayTrap) return;
  const items = focusablesIn(overlayTrap);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (!overlayTrap.contains(active)) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  } else if (e.shiftKey && active === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
});

/* Return focus to an element (e.g. a marker) without letting the
   marker's focus handler immediately re-open what we just closed. */
function returnFocusQuietly(el) {
  suppressMarkerReopen = true;
  el.focus();
  suppressMarkerReopen = false;
}

/* Marker interactions */
markerEls.forEach((el, i) => {
  el.addEventListener("mouseenter", () => {
    cancelClose();
    hoveredIndex = i;
    updatePanel();
  });
  el.addEventListener("mouseleave", () => {
    hoveredIndex = null;
    if (pinnedIndex === null) scheduleClose();
  });
  el.addEventListener("focus", () => {
    // Skip the hover-preview when focus is being restored after a close.
    if (suppressMarkerReopen) return;
    hoveredIndex = i;
    updatePanel();
  });
  el.addEventListener("blur", () => {
    hoveredIndex = null;
    if (pinnedIndex === null) scheduleClose();
  });
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    cancelClose();
    pinnedIndex = (pinnedIndex === i) ? null : i;
    hoveredIndex = null;
    updatePanel();
  });
  // Enter/Space pin the event like a click, then hand keyboard focus
  // to the panel that just opened (Escape brings it back here).
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    pinnedIndex = (pinnedIndex === i) ? null : i;
    hoveredIndex = null;
    updatePanel();
    if (pinnedIndex === i && panel.classList.contains("open")) {
      panelReturnFocus = el;
      panel.focus({ preventScroll: true });
    }
  });
});

/* Keep panel open while the cursor is over it */
panel.addEventListener("mouseenter", cancelClose);
panel.addEventListener("mouseleave", () => {
  if (pinnedIndex === null) scheduleClose();
});

/* Panel click should not deselect */
panel.addEventListener("click", (e) => e.stopPropagation());

/* Track click: deselect when clicking the track background */
track.addEventListener("click", (e) => {
  const t = e.target;
  if (t === track || t.classList.contains("number-line") || t.classList.contains("axis") || t.classList.contains("tick-label")) {
    pinnedIndex = null;
    hoveredIndex = null;
    cancelClose();
    updatePanel();
  }
});

closeBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const idx = displayedIndex();
  panelReturnFocus = idx !== null ? markerEls[idx] : null;
  pinnedIndex = null;
  hoveredIndex = null;
  cancelClose();
  updatePanel();
});

/* Keyboard */
track.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    const base = hoveredIndex !== null ? hoveredIndex : (pinnedIndex !== null ? pinnedIndex : 0);
    let next = base + (e.key === "ArrowLeft" ? -1 : 1);
    next = Math.max(0, Math.min(MILESTONES.length - 1, next));
    markerEls[next].focus();
    hoveredIndex = next;
    pinnedIndex = null;
    cancelClose();
    updatePanel();
  }
  if (e.key === "Escape") {
    const idx = displayedIndex();
    panelReturnFocus = idx !== null ? markerEls[idx] : null;
    pinnedIndex = null;
    hoveredIndex = null;
    cancelClose();
    updatePanel();
  }
});

/* Close when clicking page background */
document.body.addEventListener("click", (e) => {
  if (e.target === document.body) {
    pinnedIndex = null;
    hoveredIndex = null;
    cancelClose();
    updatePanel();
  }
});

/* Panel navigation arrows */
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");

function scrollToMarker(i) {
  const el = markerEls[i];
  if (!el) return;
  const vp = viewportEl;
  const vr = vp.getBoundingClientRect();
  const mr = el.getBoundingClientRect();
  const overshoot = (mr.left + mr.width / 2) - (vr.left + vr.width / 2);
  const target = Math.max(
    0,
    Math.min(vp.scrollWidth - vp.clientWidth, vp.scrollLeft + overshoot)
  );
  vp.scrollTo({ left: target, behavior: "smooth" });
}

function step(delta) {
  const idx = pinnedIndex !== null ? pinnedIndex : (hoveredIndex !== null ? hoveredIndex : 0);
  const next = Math.max(0, Math.min(MILESTONES.length - 1, idx + delta));
  pinnedIndex = next;
  hoveredIndex = null;
  cancelClose();
  updatePanel();
  scrollToMarker(next);
}

prevBtn.addEventListener("click", (e) => { e.stopPropagation(); step(-1); });
nextBtn.addEventListener("click", (e) => { e.stopPropagation(); step(1); });

/* Arrow keys work in the panel too */
panel.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
  if (e.key === "Escape") {
    const idx = displayedIndex();
    panelReturnFocus = idx !== null ? markerEls[idx] : null;
    pinnedIndex = null;
    hoveredIndex = null;
    cancelClose();
    updatePanel();
  }
});

/* -------------------------------------------------------------
   Scale modes & re-layout
   ------------------------------------------------------------- */
const numberLineEl = document.querySelector(".number-line");
const modeDeepBtn = document.getElementById("mode-deep");
const modeHumanBtn = document.getElementById("mode-human");
const modePowersBtn = document.getElementById("mode-powers");
const zoomOutBtn = document.getElementById("zoom-out");
const zoomInBtn = document.getElementById("zoom-in");
const BASE_VW = { deep: 350, human: 350, powers: 260, future: 300 };
let zoom = 1;

function buildLineGradient() {
  // Era-level bands: each era gets a colour stop at its first and last event.
  // This keeps the gradient string short enough for the browser to parse.
  const eraOrder = [];
  const eraRanges = {};
  MILESTONES.forEach((m, i) => {
    const f = fracFor(i);
    if (f === null || isNaN(f)) return;
    if (scaleMode !== "future" && m.era === "Future") return; // future events only show in Future mode
    if (!eraRanges[m.era]) {
      eraRanges[m.era] = { first: f, last: f, color: eventColor(i) };
      eraOrder.push(m.era);
    } else {
      eraRanges[m.era].last = f;
      // keep the colour of the middle-ish event for variety
    }
  });
  // Build stops: at each era boundary, transition to the era colour
  const stops = [];
  eraOrder.forEach((era) => {
    const r = eraRanges[era];
    const lo = Math.max(0, r.first * 100);
    const hi = Math.min(100, r.last * 100);
    stops.push(`${r.color} ${lo.toFixed(2)}%`);
    stops.push(`${r.color} ${hi.toFixed(2)}%`);
  });
  // Sort by position (extract the trailing percentage)
  stops.sort((a, b) => {
    const ma = a.match(/([\d.]+)%\s*$/);
    const mb = b.match(/([\d.]+)%\s*$/);
    const pa = ma ? parseFloat(ma[1]) : 0;
    const pb = mb ? parseFloat(mb[1]) : 0;
    return pa - pb;
  });
  if (stops.length) {
    numberLineEl.style.backgroundImage = `linear-gradient(90deg, ${stops.join(", ")})`;
  }
}

function applyPositions() {
  track.style.width = trackWidthVw().toFixed(2) + "vw";
  track.style.minWidth = track.style.width;
  markerEls.forEach((el, i) => {
    const f = fracFor(i);
    const hidden = f === null;
    [el, labelEls[i], connectorEls[i]].forEach((node) => {
      node.style.display = hidden ? "none" : "";
    });
    if (hidden) return;
    const pct = `${(f * 100).toFixed(4)}%`;
    el.style.left = pct;
    labelEls[i].style.left = pct;
    connectorEls[i].style.left = pct;
  });
  layoutLabels();
  buildLineGradient();
  updateWash();
  if (typeof syncZoomUI === "function") syncZoomUI();
}

function trackWidthVw() {
  return BASE_VW[scaleMode] * zoom;
}


function syncZoomUI() {
  const slider = document.getElementById("zoom-slider");
  const val = document.getElementById("zoom-val");
  if (slider) slider.value = Math.round(zoom * 100);
  if (val) val.textContent = Math.round(zoom * 100) + "%";
  // flash the zoom indicator
  const ind = document.getElementById("zoom-indicator");
  if (ind) {
    ind.textContent = Math.round(zoom * 100) + "%";
    ind.classList.add("visible");
    clearTimeout(ind._hideTimer);
    ind._hideTimer = setTimeout(() => ind.classList.remove("visible"), 1200);
  }
}

/* anchorContentPx: keep this content-x pixel under the same viewport spot after resize */
function setZoom(next, anchorContentPx, anchorViewportX) {
  zoom = Math.min(4, Math.max(0.35, next));
  const vp = viewportEl;
  const old = track.getBoundingClientRect().width;
  const aContent = anchorContentPx != null ? anchorContentPx : vp.scrollLeft + vp.clientWidth / 2;
  const aView = anchorViewportX != null ? anchorViewportX : vp.clientWidth / 2;
  track.style.width = trackWidthVw().toFixed(2) + "vw";
  track.style.minWidth = track.style.width;
  // keep the same content point under the same viewport position
  const newContentX = (aContent / old) * track.getBoundingClientRect().width;
  vp.scrollLeft = Math.max(
    0,
    Math.min(vp.scrollWidth - vp.clientWidth, newContentX - aView)
  );
  requestAnimationFrame(() => { layoutLabels(); updateWash(); });
  syncZoomUI();
}

zoomOutBtn.addEventListener("click", () => setZoom(zoom / 1.25));
zoomInBtn.addEventListener("click", () => setZoom(zoom * 1.25));
const zoomSlider = document.getElementById("zoom-slider");
if (zoomSlider) {
  zoomSlider.addEventListener("input", () => setZoom(Number(zoomSlider.value) / 100));
}

/* ── Coalesced, cursor-anchored zoom ───────────────────────────────
   Wheel events fire far faster than rAF, so we accumulate deltas into a
   single target zoom and apply it once per frame. The anchor (content
   coordinate under the cursor) is captured on the FIRST wheel of a burst
   so the timeline never drifts or "skips" while scrolling.
   shift+wheel still scrolls horizontally; trackpad pinch (ctrl+wheel)
   zooms gently and proportionally. */
let pendingZoom = null;
let pendingAnchor = null;
let zoomRafId = 0;

function scheduleZoom(step, contentX, viewX) {
  if (pendingZoom === null) {
    pendingZoom = zoom;
    pendingAnchor = { contentX: contentX, viewX: viewX };
  }
  pendingZoom = Math.min(4, Math.max(0.35, pendingZoom * step));
  if (!zoomRafId) {
    zoomRafId = requestAnimationFrame(function () {
      zoomRafId = 0;
      const target = pendingZoom;
      const anchor = pendingAnchor;
      pendingZoom = null;
      pendingAnchor = null;
      setZoom(target, anchor.contentX, anchor.viewX);
    });
  }
}

viewportEl.addEventListener("wheel", function (e) {
  if (scaleMode === undefined) return;
  const vp = viewportEl;
  // Ctrl/Cmd + wheel → zoom (anchored at cursor)
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault();
    const vr = vp.getBoundingClientRect();
    const contentX = vp.scrollLeft + (e.clientX - vr.left);
    const viewX = e.clientX - vr.left;
    const step = Math.exp(-e.deltaY * 0.012);
    scheduleZoom(step, contentX, viewX);
    return;
  }
  // Otherwise → horizontal scroll (translate vertical wheel into horizontal scroll)
  e.preventDefault();
  // support both line (deltaMode 0/1) and pixel (deltaMode 0) deltas
  let delta = e.deltaY;
  if (e.deltaMode === 1) delta *= 40;       // lines → pixels
  if (e.deltaMode === 2) delta *= vp.clientHeight; // pages
  // smooth out trackpad vs mouse: clamp per-event delta
  const maxStep = vp.clientWidth * 0.15;
  if (Math.abs(delta) > maxStep) delta = Math.sign(delta) * maxStep;
  vp.scrollLeft = Math.max(0, Math.min(vp.scrollWidth - vp.clientWidth, vp.scrollLeft + delta));
}, { passive: false });

/* double-click zooms in, alt+double-click zooms out — anchored at cursor */
viewportEl.addEventListener("dblclick", function (e) {
  const vp = viewportEl;
  const vr = vp.getBoundingClientRect();
  const contentX = vp.scrollLeft + (e.clientX - vr.left);
  setZoom(e.altKey ? zoom / 1.5 : zoom * 1.5, contentX, e.clientX - vr.left);
});

/* reset zoom on a double-click of the % readout */
const zoomValEl = document.getElementById("zoom-val");
if (zoomValEl) {
  zoomValEl.style.cursor = "pointer";
  zoomValEl.title = "Click to reset zoom to 100%";
  function resetZoomToStart() {
    setZoom(1, viewportEl.scrollLeft + viewportEl.clientWidth / 2, viewportEl.clientWidth / 2);
  }
  zoomValEl.addEventListener("click", resetZoomToStart);
  // The readout is a role="button": Enter/Space must work too.
  zoomValEl.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    resetZoomToStart();
  });
}

/* + / - / ArrowUp / ArrowDown keys zoom when the timeline has focus.
   Zoom is anchored at the selected dot (if any) so zooming in
   reveals the space around that event, and zooming out restores context. */
function zoomAnchor() {
  const idx = displayedIndex();
  if (idx !== null && markerEls[idx]) {
    const m = markerEls[idx];
    const r = m.getBoundingClientRect();
    const vp = viewportEl;
    const vr = vp.getBoundingClientRect();
    const contentX = vp.scrollLeft + (r.left + r.width / 2 - vr.left);
    const viewX = r.left + r.width / 2 - vr.left;
    return { contentX, viewX };
  }
  return { contentX: viewportEl.scrollLeft + viewportEl.clientWidth / 2, viewX: viewportEl.clientWidth / 2 };
}
function handleZoomKey(e) {
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (e.key === "+" || e.key === "=" || e.key === "ArrowUp") {
    e.preventDefault();
    const a = zoomAnchor();
    setZoom(zoom * 1.25, a.contentX, a.viewX);
  } else if (e.key === "-" || e.key === "_" || e.key === "ArrowDown") {
    e.preventDefault();
    const a = zoomAnchor();
    setZoom(zoom / 1.25, a.contentX, a.viewX);
  }
}
track.addEventListener("keydown", handleZoomKey);
document.addEventListener("keydown", handleZoomKey);

function setScaleMode(mode) {
  if (scaleMode === mode) return;
  scaleMode = mode;
  modeDeepBtn.classList.toggle("on", mode === "deep");
  modeHumanBtn.classList.toggle("on", mode === "human");
  modePowersBtn.classList.toggle("on", mode === "powers");
  if (modeFutureBtn) modeFutureBtn.classList.toggle("on", mode === "future");
  // Keep the pressed state exposed to assistive tech in sync with the class.
  modeDeepBtn.setAttribute("aria-pressed", String(mode === "deep"));
  modeHumanBtn.setAttribute("aria-pressed", String(mode === "human"));
  modePowersBtn.setAttribute("aria-pressed", String(mode === "powers"));
  if (modeFutureBtn) modeFutureBtn.setAttribute("aria-pressed", String(mode === "future"));
  viewportEl.scrollLeft = 0;
  const current = displayedIndex();
  if (current !== null && fracFor(current) === null) {
    pinnedIndex = null;
    hoveredIndex = null;
    cancelClose();
    updatePanel();
  } else if (pinnedIndex !== null && hoveredIndex === null) {
    scrollToMarker(pinnedIndex);
  }
  applyPositions();
  updateHash();
}

modeDeepBtn.addEventListener("click", () => setScaleMode("deep"));
modeHumanBtn.addEventListener("click", () => setScaleMode("human"));
modePowersBtn.addEventListener("click", () => setScaleMode("powers"));
const modeFutureBtn = document.getElementById("mode-future");
if (modeFutureBtn) modeFutureBtn.addEventListener("click", () => setScaleMode("future"));

/* -------------------------------------------------------------
   Event selection helpers + search + era legend jumps
   ------------------------------------------------------------- */
function selectEvent(i) {
  if (fracFor(i) === null) setScaleMode("deep");
  cancelClose();
  pinnedIndex = i;
  hoveredIndex = null;
  updatePanel();
  scrollToMarker(i);
  if (NARRATE_ON) speakText(MILESTONES[i].kid);
}

/* Curriculum filter chips */
  (function tagFeature() {
    if (!document.getElementById("tags")) return;
    const tagsRow = document.getElementById("tags");
    const label = document.createElement("span");
    label.className = "tags-label";
    label.textContent = "subjects:";
    tagsRow.appendChild(label);

    let activeTag = null;
    const chipEls = [];

    function applyTagFilter(tag) {
      activeTag = tag;
      chipEls.forEach(function (c) {
        const on = c.dataset.tag === tag;
        c.classList.toggle("on", on);
        c.setAttribute("aria-pressed", String(on));
      });
      markerEls.forEach(function (el, i) {
        const matches = tag === null || curriculumTagsFor(MILESTONES[i]).indexOf(tag) !== -1;
        el.classList.toggle("dimmed", !matches);
        labelEls[i].classList.toggle("dimmed", !matches);
        connectorEls[i].classList.toggle("dimmed", !matches);
      });
    }

    CURRICULUM_TAGS.forEach(function (tag) {
      const used = MILESTONES.some(function (m) {
        return curriculumTagsFor(m).indexOf(tag) !== -1;
      });
      if (!used) return;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "tag-chip";
      chip.dataset.tag = tag;
      chip.textContent = tag;
      chip.setAttribute("aria-pressed", "false");
      chip.addEventListener("click", function () {
        const next = activeTag === tag ? null : tag;
        applyTagFilter(next); // syncs every chip's aria-pressed
      });
      chipEls.push(chip);
      tagsRow.appendChild(chip);
    });
  })();

/* ── Surprise me: open a random event visible in the current view ──
   Candidates are the events whose marker is shown in the active scale
   mode; when a curriculum filter is active we prefer matching events
   if any exist. selectEvent() pins the event and updates the permalink. */
const surpriseBtn = document.getElementById("surprise-btn");
if (surpriseBtn) {
  surpriseBtn.addEventListener("click", function () {
    const visible = [];
    MILESTONES.forEach(function (m, i) {
      if (fracFor(i) !== null) visible.push(i);
    });
    if (!visible.length) return;
    let pool = visible;
    const filterActive = !!document.querySelector(".tag-chip.on");
    if (filterActive) {
      const matches = visible.filter(function (i) {
        return !markerEls[i].classList.contains("dimmed");
      });
      if (matches.length) pool = matches;
    }
    const pick = TimelineCore.pickRandomMilestone(pool, Math.random);
    if (pick !== null) selectEvent(pick);
  });
}

/* ── Export: download the events visible in this view as CSV or JSON ──
   "Visible" means the marker is shown in the active scale mode; when a
   curriculum chip is active we only export the matching events. */
function exportVisibleEvents(format) {
  const activeChip = document.querySelector(".tag-chip.on");
  const activeTag = activeChip ? activeChip.dataset.tag : null;
  const list = MILESTONES.filter(function (m, i) {
    if (fracFor(i) === null) return false;
    if (activeTag !== null && curriculumTagsFor(m).indexOf(activeTag) === -1) return false;
    return true;
  });
  const isCsv = format === "csv";
  const content = isCsv ? TimelineCore.milestonesToCsv(list) : TimelineCore.milestonesToJson(list);
  const blob = new Blob([content], { type: isCsv ? "text/csv" : "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "cosmic-timeline-events." + (isCsv ? "csv" : "json");
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const exportCsvBtn = document.getElementById("export-csv-btn");
if (exportCsvBtn) {
  exportCsvBtn.addEventListener("click", function () { exportVisibleEvents("csv"); });
}
const exportJsonBtn = document.getElementById("export-json-btn");
if (exportJsonBtn) {
  exportJsonBtn.addEventListener("click", function () { exportVisibleEvents("json"); });
}

  /* Era legend chips jump to the first event of that era */
document.getElementById("legend").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const chip = e.target.closest(".chip");
  if (!chip) return;
  e.preventDefault();
  const era = chip.dataset.era;
  if (!era) return;
  const idx = MILESTONES.findIndex((m) => m.era === era && fracFor(MILESTONES.indexOf(m)) !== null) !== -1
    ? MILESTONES.findIndex((m) => m.era === era && fracFor(MILESTONES.indexOf(m)) !== null)
    : MILESTONES.findIndex((m) => m.era === era);
  if (idx !== -1) selectEvent(idx);
});
document.getElementById("legend").addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  const era = chip.dataset.era;
  if (!era) return;
  let idx = MILESTONES.findIndex(
    (m) => m.era === era && fracFor(MILESTONES.indexOf(m)) !== null
  );
  if (idx === -1) {
    setScaleMode("deep");
    idx = MILESTONES.findIndex((m) => m.era === era);
  }
  if (idx !== -1) selectEvent(idx);
});

/* Search */
const searchInput = document.getElementById("search-input");
const searchResults = document.getElementById("search-results");

function hideResults() {
  searchResults.hidden = true;
  searchResults.innerHTML = "";
  searchInput.setAttribute("aria-expanded", "false");
}

function runSearch() {
  const q = searchInput.value.trim().toLowerCase();
  if (!q) { hideResults(); return; }
  let matches = [];
  if (TimelineCore.searchMilestones) {
    matches = TimelineCore.searchMilestones(q, 12);
  } else {
    const words = q.split(/\s+/).filter(Boolean);
    MILESTONES.forEach((m, i) => {
      const hay = `${m.title} ${m.era} ${m.summary} ${m.kid} ${m.fun} ${m.deep.join(" ")} ${m.yearsAgo} ${curriculumTagsFor(m).join(" ")}`.toLowerCase();
      if (words.every((w) => hay.includes(w))) matches.push(i);
    });
  }
  searchResults.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");
  searchResults.innerHTML = "";
  if (!matches.length) {
    const div = document.createElement("div");
    div.className = "search-empty";
    div.textContent = "No matching events on this timeline.";
    searchResults.appendChild(div);
    return;
  }
  matches.forEach((i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "search-result";
    const dot = document.createElement("span");
    dot.className = "sr-dot";
    dot.style.background = eventColor(i);
    const label = document.createElement("span");
    label.textContent = MILESTONES[i].title;
    const time = document.createElement("span");
    time.className = "sr-time";
    time.textContent = formatTime(MILESTONES[i].yearsAgo);
    btn.appendChild(dot);
    btn.appendChild(label);
    btn.appendChild(time);
    btn.addEventListener("mousedown", (e) => e.preventDefault()); // keep input focus
    btn.addEventListener("click", () => {
      selectEvent(i);
      hideResults();
      if (panel.classList.contains("open")) {
        // Keyboard flow: land focus in the panel that just opened.
        panelReturnFocus = markerEls[i];
        panel.focus({ preventScroll: true });
      } else {
        searchInput.blur();
      }
    });
    searchResults.appendChild(btn);
  });
}

searchInput.addEventListener("input", runSearch);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const first = searchResults.querySelector(".search-result");
    if (first) first.click();
  }
  if (e.key === "Escape") {
    searchInput.value = "";
    hideResults();
    searchInput.blur();
  }
});

/* Apply the timeline to the current scale mode right away */
applyPositions();

/* -------------------------------------------------------------
   Guided tour: walk the full story automatically.
   ------------------------------------------------------------- */
const tourBtn = document.getElementById("tour-btn");
let tourIndex = 0;
let tourTimer = null;
const TOUR_DELAY = 6000;

function updateTourButton(text) {
  tourBtn.textContent = text;
}

function tourLabel() {
  return "⏸ Tour " + String(tourIndex + 1) + "/" + MILESTONES.length + " · " + MILESTONES[tourIndex].title;
}

function stopTour() {
  if (tourTimer) { clearInterval(tourTimer); tourTimer = null; }
  updateTourButton("▶ Take the tour");
}

function startTour() {
  stopTour();
  tourIndex = 0;
  selectEvent(tourIndex);
  updateTourButton(tourLabel());
  tourTimer = setInterval(function () {
    tourIndex += 1;
    if (tourIndex >= MILESTONES.length) { stopTour(); return; }
    selectEvent(tourIndex);
    updateTourButton(tourLabel());
  }, TOUR_DELAY);
}

tourBtn.addEventListener("click", function () {
  if (tourTimer) { stopTour(); } else { startTour(); }
});

/* Stop the tour if the user takes over by hovering or pinning */
markerEls.forEach(function (el) {
  ["mouseenter", "click"].forEach(function (evt) {
    el.addEventListener(evt, function () { if (tourTimer) stopTour(); });
  });
});

/* -------------------------------------------------------------
   Keyboard shortcuts help
   ------------------------------------------------------------- */
const shortcutsBtn = document.getElementById("shortcuts-help-btn");
const shortcutsModal = document.getElementById("shortcuts-modal");
const shortcutsCloseBtn = document.getElementById("shortcuts-close");
const shortcutsList = document.getElementById("shortcuts-list");

function openShortcuts() {
  shortcutsList.innerHTML = "";
  KEYBOARD_SHORTCUTS.forEach(function (shortcut) {
    const item = document.createElement("li");
    item.className = "glossary-item";
    const keys = document.createElement("b");
    keys.textContent = shortcut.keys;
    const description = document.createElement("p");
    description.textContent = shortcut.description;
    item.appendChild(keys);
    item.appendChild(description);
    shortcutsList.appendChild(item);
  });
  shortcutsModal.hidden = false;
  openModalFocus(shortcutsModal, function () { shortcutsCloseBtn.focus(); });
}

function closeShortcuts() {
  shortcutsModal.hidden = true;
  closeModalFocus(shortcutsModal);
}

shortcutsBtn.addEventListener("click", openShortcuts);
shortcutsCloseBtn.addEventListener("click", closeShortcuts);
shortcutsModal.addEventListener("click", function (e) {
  if (e.target === shortcutsModal) closeShortcuts();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !shortcutsModal.hidden) closeShortcuts();
  if (e.key !== "?" || !shortcutsModal.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  e.preventDefault();
  openShortcuts();
});

/* -------------------------------------------------------------
   Glossary modal
   ------------------------------------------------------------- */
const glossaryBtn = document.getElementById("glossary-btn");
const glossaryModal = document.getElementById("glossary-modal");
const glossaryCloseBtn = document.getElementById("glossary-close");
const glossaryList = document.getElementById("glossary-list");
const packsModalShared = document.getElementById("packs-modal");

function openGlossary() {
  glossaryList.innerHTML = "";
  Object.keys(GLOSSARY).forEach(function (term) {
    const item = document.createElement("div");
    item.className = "glossary-item";
    const b = document.createElement("b");
    b.textContent = term;
    const p = document.createElement("p");
    p.textContent = GLOSSARY[term];
    item.appendChild(b);
    item.appendChild(p);
    glossaryList.appendChild(item);
  });
  glossaryModal.hidden = false;
  openModalFocus(glossaryModal, function () { glossaryCloseBtn.focus(); });
}

function closeGlossary() {
  glossaryModal.hidden = true;
  closeModalFocus(glossaryModal);
}

glossaryBtn.addEventListener("click", function () {
  if (glossaryModal.hidden) openGlossary(); else closeGlossary();
});
glossaryCloseBtn.addEventListener("click", closeGlossary);
glossaryModal.addEventListener("click", function (e) {
  if (e.target === glossaryModal) closeGlossary();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    if (!glossaryModal.hidden) closeGlossary();
    if (!quizModal.hidden) closeQuiz();
    if (typeof mapModal !== "undefined" && !mapModal.hidden) closeMap();
    if (typeof packsModalShared !== "undefined" && !packsModalShared.hidden) {
      packsModalShared.hidden = true;
      closeModalFocus(packsModalShared);
    }
  }
});

/* -------------------------------------------------------------
   Map view — offline SVG world, one dot per geocoded event.
   Coincident dots get a deterministic jitter so all stay clickable.
   ------------------------------------------------------------- */
const mapBtn = document.getElementById("map-btn");
const mapModal = document.getElementById("map-modal");
const mapCloseBtn = document.getElementById("map-close");
const mapDots = document.getElementById("map-dots");
const mapCount = document.getElementById("map-count");
const SVG_NS = "http://www.w3.org/2000/svg";

function projectCoords(lat, lon) {
  return [(lon + 180) * (1000 / 360), (90 - lat) * (500 / 180)];
}

/* ------------------------------------------------------------
   Compare view — two eras side by side: counts, spans, bookends.
   ------------------------------------------------------------ */
(function compareFeature() {
  const btn = document.getElementById("compare-btn");
  const modal = document.getElementById("compare-modal");
  const closeBtn = document.getElementById("compare-close");
  const selA = document.getElementById("compare-a");
  const selB = document.getElementById("compare-b");
  const table = document.getElementById("compare-table");
  if (!btn || !modal) return;
  const eras = Object.keys(ERA_INFO);
  eras.forEach(function (era) {
    [selA, selB].forEach(function (sel) {
      const o = document.createElement("option");
      o.value = era;
      o.textContent = era;
      sel.appendChild(o);
    });
  });
  selA.value = "Life";
  selB.value = "Modern";
  function eraStats(era) {
    const evs = MILESTONES.filter(function (m) { return m.era === era; });
    const ages = evs.map(function (m) { return m.yearsAgo; });
    const oldest = Math.max.apply(null, ages);
    const youngest = Math.min.apply(null, ages);
    return { count: evs.length, oldest: oldest, youngest: youngest,
      span: oldest - youngest, first: evs[0], last: evs[evs.length - 1] };
  }
  function fmtSpan(y) {
    return y < 1000 ? Math.round(y) + " years" : formatTime(y).replace(" ago", "");
  }
  function evCell(st) {
    const d = document.createElement("div");
    d.appendChild(document.createTextNode(st.title));
    d.appendChild(document.createElement("br"));
    const sp = document.createElement("span");
    sp.style.color = "var(--muted)";
    sp.textContent = formatTime(st.yearsAgo);
    d.appendChild(sp);
    return d;
  }
  function countCell(st, color, maxLog) {
    const d = document.createElement("div");
    const b = document.createElement("b");
    b.textContent = st.count + " events";
    d.appendChild(b);
    const bar = document.createElement("div");
    bar.className = "compare-bar";
    const fill = document.createElement("div");
    const pct = maxLog > 0 ? (Math.log10(st.span + 1) / maxLog) * 100 : 0;
    fill.style.width = pct.toFixed(1) + "%";
    fill.style.background = color;
    bar.appendChild(fill);
    d.appendChild(bar);
    const sp = document.createElement("div");
    sp.textContent = fmtSpan(st.span);
    d.appendChild(sp);
    return d;
  }
  function renderCompare() {
    const a = eraStats(selA.value), b = eraStats(selB.value);
    const maxLog = Math.max(Math.log10(a.span + 1), Math.log10(b.span + 1));
    const ca = eventColor(MILESTONES.indexOf(a.first));
    const cb = eventColor(MILESTONES.indexOf(b.first));
    table.innerHTML = "";
    const grid = document.createElement("div");
    grid.className = "compare-grid";
    [["", null, null],
     ["Era A: " + selA.value, "A", ca],
     ["Era B: " + selB.value, "B", cb]].forEach(function (h, i) {
      const d = document.createElement("div");
      d.className = "chead";
      if (i === 0) { d.textContent = ""; }
      else {
        d.textContent = h[0] + " ";
        const view = document.createElement("button");
        view.type = "button";
        view.className = "seg compare-view";
        view.textContent = "View " + (i === 1 ? selA.value : selB.value) + " \u25b6";
        view.dataset.side = h[1];
        view.dataset.color = h[2];
        view.addEventListener("click", function () {
          closeCompare();
          const era = view.dataset.side === "A" ? selA.value : selB.value;
          const idx = MILESTONES.findIndex(function (m) { return m.era === era; });
          if (idx !== -1) selectEvent(idx);
        });
        d.appendChild(view);
      }
      grid.appendChild(d);
    });
    function row(label, da, db) {
      const lab = document.createElement("div");
      lab.className = "cmetric";
      lab.textContent = label;
      grid.appendChild(lab);
      grid.appendChild(da);
      grid.appendChild(db);
    }
    row("Events + span", countCell(a, ca, maxLog), countCell(b, cb, maxLog));
    row("First event", evCell(a.first), evCell(b.first));
    row("Most recent", evCell(a.last), evCell(b.last));
    function gapCell(st) {
      const d = document.createElement("div");
      d.textContent = fmtSpan(st.span / Math.max(1, st.count - 1));
      return d;
    }
    row("Avg gap", gapCell(a), gapCell(b));
    table.appendChild(grid);
  }
  function openCompare() {
    renderCompare();
    modal.hidden = false;
    openModalFocus(modal, function () { closeBtn.focus(); });
  }
  function closeCompare() { modal.hidden = true; closeModalFocus(modal); }
  btn.addEventListener("click", function () {
    if (modal.hidden) openCompare(); else closeCompare();
  });
  closeBtn.addEventListener("click", closeCompare);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeCompare(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) closeCompare();
  });
  selA.addEventListener("change", renderCompare);
  selB.addEventListener("change", renderCompare);
})();

function openMap() {
  document.getElementById("world-land").setAttribute("d", TimelineCore.WORLD_LAND);
  mapDots.innerHTML = "";
  const groups = {};
  MILESTONES.forEach(function (m, i) {
    if (!m.coords || (m.coords[0] === 0 && m.coords[1] === 0)) return;
    const k = m.coords[0] + "," + m.coords[1];
    (groups[k] = groups[k] || []).push(i);
  });
  let n = 0;
  const selected = displayedIndex();
  Object.keys(groups).forEach(function (k) {
    const g = groups[k];
    g.forEach(function (idx, rank) {
      const m = MILESTONES[idx];
      let xy = projectCoords(m.coords[0], m.coords[1]);
      if (g.length > 1) {
        const r = Math.min(2 + g.length * 0.5, 9);
        const a = (rank / g.length) * Math.PI * 2;
        xy = [xy[0] + r * Math.cos(a), xy[1] + r * Math.sin(a)];
      }
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("cx", xy[0].toFixed(1));
      c.setAttribute("cy", xy[1].toFixed(1));
      c.setAttribute("r", 5);
      c.setAttribute("fill", eventColor(idx));
      c.setAttribute("class", "map-dot" + (idx === selected ? " selected" : ""));
      c.setAttribute("data-title", m.title);
      // Roving tabindex: one dot sits in the Tab order, arrows move within.
      c.setAttribute("role", "button");
      c.setAttribute("tabindex", n === 0 ? "0" : "-1");
      c.setAttribute("aria-label", m.title + ", " + formatTime(m.yearsAgo));
      const tip = document.createElementNS(SVG_NS, "title");
      tip.textContent = m.title + " — " + formatTime(m.yearsAgo);
      c.appendChild(tip);
      c.addEventListener("click", function () {
        closeMap();
        selectEvent(idx);
      });
      c.addEventListener("keydown", function (e) {
        const dots = Array.prototype.slice.call(mapDots.querySelectorAll(".map-dot"));
        const at = dots.indexOf(c);
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          closeMap();
          selectEvent(idx);
          if (panel.classList.contains("open")) {
            panelReturnFocus = markerEls[idx];
            panel.focus({ preventScroll: true });
          }
          return;
        }
        let target = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") target = dots[(at + 1) % dots.length];
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") target = dots[(at - 1 + dots.length) % dots.length];
        if (!target) return;
        e.preventDefault();
        e.stopPropagation(); // arrows here must not reach the zoom shortcuts
        c.setAttribute("tabindex", "-1");
        target.setAttribute("tabindex", "0");
        target.focus();
      });
      mapDots.appendChild(c);
      n += 1;
    });
  });
  mapCount.textContent = n + " places plotted · click a dot to jump to that event";
  mapModal.hidden = false;
  openModalFocus(mapModal, function () { mapCloseBtn.focus(); });
}

function closeMap() {
  mapModal.hidden = true;
  closeModalFocus(mapModal);
}

if (mapBtn) mapBtn.addEventListener("click", openMap);
if (mapCloseBtn) mapCloseBtn.addEventListener("click", closeMap);
if (mapModal) mapModal.addEventListener("click", function (e) {
  if (e.target === mapModal) closeMap();
});

/* Any "see all terms" chip opens the modal too */
document.addEventListener("click", function (e) {
  if (e.target && e.target.id === "glossary-open-inline") openGlossary();
});

/* -------------------------------------------------------------
   Quiz mode
   ------------------------------------------------------------- */
const quizBtn = document.getElementById("quiz-btn");
const quizModal = document.getElementById("quiz-modal");
const quizCloseBtn = document.getElementById("quiz-close");
const quizProgress = document.getElementById("quiz-progress");
const quizQuestion = document.getElementById("quiz-question");
const quizOptions = document.getElementById("quiz-options");
const quizFeedback = document.getElementById("quiz-feedback");
const quizNext = document.getElementById("quiz-next");

let quizQuestions = [];
let quizPos = 0;
let quizScore = 0;

function openQuiz() {
  teacherModeActive = false;
  quizQuestions = TimelineCore.makeQuiz(5);
  quizPos = 0;
  quizScore = 0;
  renderQuizQuestion();
  quizModal.hidden = false;
  // Explicit opener: the in-quiz "New quiz" button replaces itself, so
  // document.activeElement would be gone by the time the quiz closes.
  openModalFocus(quizModal, function () { quizCloseBtn.focus(); }, quizBtn);
}

/* Teacher quiz mode */
const teacherQuizBtn = document.getElementById("teacher-quiz-btn");
const teacherQuizModal = document.getElementById("teacher-quiz-modal");
const teacherQuizClose = document.getElementById("teacher-quiz-close");
const teacherQuizEras = document.getElementById("teacher-quiz-eras");
const tqCount = document.getElementById("tq-count");
const tqDiff = document.getElementById("tq-diff");
const tqStart = document.getElementById("tq-start");
const tqExport = document.getElementById("tq-export");

let teacherScores = [];
let teacherModeActive = false;

function openTeacherQuiz() {
  teacherQuizEras.innerHTML = "";
  Object.keys(ERA_INFO).forEach(function (era) {
    const lbl = document.createElement("label");
    lbl.style.fontSize = "0.78rem";
    lbl.style.display = "inline-flex";
    lbl.style.alignItems = "center";
    lbl.style.gap = "0.25rem";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = era;
    cb.checked = true;
    lbl.appendChild(cb);
    lbl.appendChild(document.createTextNode(era));
    teacherQuizEras.appendChild(lbl);
  });
  teacherQuizModal.hidden = false;
  openModalFocus(teacherQuizModal, function () { teacherQuizClose.focus(); });
}

function closeTeacherQuiz() {
  teacherQuizModal.hidden = true;
  closeModalFocus(teacherQuizModal);
}

function buildTeacherQuiz() {
  const eras = [...teacherQuizEras.querySelectorAll("input:checked")].map((c) => c.value);
  const count = Math.max(3, Math.min(20, parseInt(tqCount.value, 10) || 8));
  const diff = tqDiff.value;
  const filter = (m) => eras.indexOf(m.era) !== -1;
  const n = Math.ceil(count / 2);
  const qs1 = TimelineCore.makeQuiz(n, Math.random, filter);
  const qs2 = TimelineCore.makeEraQuiz(count - n, Math.random, filter);
  // adjust options for easy difficulty
  const qs = qs1.concat(qs2);
  qs.forEach(function (q) {
    if (diff === "easy" && q.options.length > 2) {
      // keep correct + one distractor
      const correct = q.options[q.answerIndex];
      const others = q.options.filter(function (o, i) { return i !== q.answerIndex; });
      const one = others[Math.floor(Math.random() * others.length)];
      q.options = [correct, one].sort(function () { return Math.random() - 0.5; });
      q.answerIndex = q.options.indexOf(correct);
    }
  });
  return qs;
}

if (teacherQuizBtn) teacherQuizBtn.addEventListener("click", function () {
  teacherQuizModal.hidden ? openTeacherQuiz() : closeTeacherQuiz();
});
if (teacherQuizClose) teacherQuizClose.addEventListener("click", closeTeacherQuiz);
if (teacherQuizModal) teacherQuizModal.addEventListener("click", function (e) { if (e.target === teacherQuizModal) closeTeacherQuiz(); });
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !teacherQuizModal.hidden) closeTeacherQuiz();
});

if (tqStart) tqStart.addEventListener("click", function () {
  teacherModeActive = true;
  teacherScores = [];
  const qs = buildTeacherQuiz();
  if (!qs.length) return;
  teacherQuizModal.hidden = true;
  quizQuestions = qs;
  quizPos = 0;
  quizScore = 0;
  renderQuizQuestion();
  quizModal.hidden = false;
  // The teacher modal hides before the quiz opens, so hand focus back
  // to the toolbar button that opened it when the quiz ends.
  openModalFocus(quizModal, function () { quizCloseBtn.focus(); }, teacherQuizBtn);
});

if (tqExport) tqExport.addEventListener("click", function () {
  const header = "question,answer,score";
  const lines = teacherScores.map(function (s) { return '"' + s.q.replace(/"/g, '""') + '","' + s.a.replace(/"/g, '""') + '",' + s.score; });
  const csv = [header].concat(lines).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "teacher-quiz-scores.csv";
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

/* Order quiz */
const orderQuizBtn = document.getElementById("order-quiz-btn");
const orderQuizModal = document.getElementById("order-quiz-modal");
const orderQuizClose = document.getElementById("order-quiz-close");
const orderQuizProgress = document.getElementById("order-quiz-progress");
const orderQuizQuestion = document.getElementById("order-quiz-question");
const orderQuizOptions = document.getElementById("order-quiz-options");
const orderQuizFeedback = document.getElementById("order-quiz-feedback");
const orderQuizNext = document.getElementById("order-quiz-next");

let orderQuestions = [];
let orderPos = 0;
let orderPicks = [];

function renderOrderQuestion() {
  const q = orderQuestions[orderPos];
  orderQuizProgress.textContent = "Question " + (orderPos + 1) + " of " + orderQuestions.length;
  orderQuizQuestion.textContent = q.question;
  orderQuizFeedback.hidden = true;
  orderQuizNext.hidden = true;
  orderQuizOptions.innerHTML = "";
  orderPicks = [];
  q.options.forEach(function (opt) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-option";
    btn.textContent = opt;
    btn.addEventListener("click", function () {
      if (orderPicks.indexOf(opt) !== -1) return;
      orderPicks.push(opt);
      btn.classList.add("correct");
      btn.disabled = true;
      if (orderPicks.length === q.options.length) {
        const ok = orderPicks.join("||") === q.correctOrder.join("||");
        orderQuizFeedback.hidden = false;
        orderQuizFeedback.textContent = (ok ? "✔ Correct! " : "✘ The correct order is: ") + q.correctOrder.join(" → ");
        orderQuizNext.hidden = false;
        orderQuizNext.textContent = orderPos + 1 < orderQuestions.length ? "Next ▶" : "Done ▶";
      }
    });
    orderQuizOptions.appendChild(btn);
  });
}

function openOrderQuiz() {
  orderQuestions = TimelineCore.makeOrderQuiz(4);
  orderPos = 0;
  if (!orderQuestions.length) return;
  renderOrderQuestion();
  orderQuizModal.hidden = false;
  openModalFocus(orderQuizModal, function () { orderQuizClose.focus(); });
}

function closeOrderQuiz() {
  orderQuizModal.hidden = true;
  closeModalFocus(orderQuizModal);
}

if (orderQuizBtn) orderQuizBtn.addEventListener("click", function () {
  orderQuizModal.hidden ? openOrderQuiz() : closeOrderQuiz();
});
if (orderQuizClose) orderQuizClose.addEventListener("click", closeOrderQuiz);
if (orderQuizModal) orderQuizModal.addEventListener("click", function (e) { if (e.target === orderQuizModal) closeOrderQuiz(); });
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !orderQuizModal.hidden) closeOrderQuiz();
});
if (orderQuizNext) orderQuizNext.addEventListener("click", function () {
  orderPos += 1;
  if (orderPos >= orderQuestions.length) {
    closeOrderQuiz();
    return;
  }
  renderOrderQuestion();
});

const imageQuizBtn = document.getElementById("image-quiz-btn");
if (imageQuizBtn) imageQuizBtn.addEventListener("click", function () {
  teacherModeActive = false;
  quizQuestions = TimelineCore.makeImageQuiz(5);
  quizPos = 0;
  quizScore = 0;
  if (!quizQuestions.length) return;
  renderQuizQuestion();
  quizModal.hidden = false;
  openModalFocus(quizModal, function () { quizCloseBtn.focus(); });
});

function closeQuiz() {
  quizModal.hidden = true;
  closeModalFocus(quizModal);
}

function renderQuizQuestion() {
  const q = quizQuestions[quizPos];
  quizProgress.textContent =
    "Question " + (quizPos + 1) + " of " + quizQuestions.length + " · Score " + quizScore +
    (q.type === "which-first" ? " · Which came first?" :
     q.type === "era-match" ? " · Which era?" : " · Which is oldest?");
  quizQuestion.textContent = q.question;
  const qImg = document.getElementById("quiz-image");
  if (qImg) {
    if (q.type === "image-quiz" && EVENT_MEDIA[q.eventTitle] && EVENT_MEDIA[q.eventTitle].url) {
      qImg.src = EVENT_MEDIA[q.eventTitle].url;
      qImg.alt = q.eventTitle;
      qImg.style.display = "block";
    } else {
      qImg.style.display = "none";
    }
  }
  quizFeedback.hidden = true;
  quizNext.hidden = true;
  quizOptions.innerHTML = "";
  q.options.forEach(function (opt, idx) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-option";
    btn.textContent = opt;
    btn.addEventListener("click", function () { answerQuiz(q, idx, btn); });
    quizOptions.appendChild(btn);
  });
}

function answerQuiz(q, idx, btn) {
  const buttons = quizOptions.querySelectorAll(".quiz-option");
  buttons.forEach(function (b) { b.disabled = true; });
  const correct = idx === q.answerIndex;
  if (correct) quizScore += 1;
  if (teacherModeActive) teacherScores.push({ q: q.question, a: q.answer, score: correct ? 1 : 0 });
  buttons[q.answerIndex].classList.add("correct");
  if (!correct) btn.classList.add("wrong");
  quizFeedback.hidden = false;
  quizFeedback.textContent = (correct ? "✔ Correct! " : "✘ Not quite — ") + q.fact;
  quizNext.hidden = false;
  quizNext.textContent = quizPos + 1 < quizQuestions.length ? "Next question ▶" : "See result ▶";
  quizProgress.textContent =
    "Question " + (quizPos + 1) + " of " + quizQuestions.length + " · Score " + quizScore;
}

quizNext.addEventListener("click", function () {
  quizPos += 1;
  if (quizPos >= quizQuestions.length) {
    quizProgress.textContent = "Score " + quizScore + " / " + quizQuestions.length;
    quizQuestion.textContent = quizScore + "/" + quizQuestions.length + " — " +
      (quizScore === quizQuestions.length ? "perfect! You are a time traveller." :
       quizScore >= quizQuestions.length / 2 ? "solid work, historian!" : "a reason to keep exploring — take the tour!");
    quizOptions.innerHTML = "";
    quizFeedback.hidden = true;
    quizNext.hidden = true;
    const again = document.createElement("button");
    again.type = "button";
    again.className = "quiz-option";
    again.textContent = "🔁 New quiz";
    again.addEventListener("click", openQuiz);
    quizOptions.appendChild(again);
    return;
  }
  renderQuizQuestion();
});

quizBtn.addEventListener("click", function () {
  if (quizModal.hidden) openQuiz(); else closeQuiz();
});
quizCloseBtn.addEventListener("click", closeQuiz);
quizModal.addEventListener("click", function (e) {
  if (e.target === quizModal) closeQuiz();
});

/* -------------------------------------------------------------
   Riddle mode: guess the event from clues
   ------------------------------------------------------------- */
(function riddlesFeature() {
  const riddlesBtn = document.getElementById("riddles-btn");
  const riddlesModal = document.getElementById("riddles-modal");
  const riddlesClose = document.getElementById("riddles-close");
  const riddlesProgress = document.getElementById("riddles-progress");
  const riddlesClues = document.getElementById("riddles-clues");
  const riddlesOptions = document.getElementById("riddles-options");
  const riddlesFeedback = document.getElementById("riddles-feedback");
  const riddlesNext = document.getElementById("riddles-next");

  let riddleQuestions = [];
  let riddlePos = 0;
  let riddleScore = 0;
  let riddleAnswered = false;

  function openRiddles() {
    riddleQuestions = TimelineCore.makeRiddleGame(5);
    riddlePos = 0;
    riddleScore = 0;
    renderRiddle();
    riddlesModal.hidden = false;
    // Explicit opener: the toolbar handler blurs the button first.
    openModalFocus(riddlesModal, function () { riddlesClose.focus(); }, riddlesBtn);
  }

  function closeRiddles() { riddlesModal.hidden = true; stopSpeech(); closeModalFocus(riddlesModal); }

  function renderRiddle() {
    const q = riddleQuestions[riddlePos];
    riddlesProgress.textContent = "Riddle " + (riddlePos + 1) + " of " + riddleQuestions.length + " · Score " + riddleScore;
    riddlesClues.innerHTML = "";
    q.clues.forEach(function (clue) {
      const div = document.createElement("div");
      div.className = "riddle-clue";
      div.textContent = clue;
      riddlesClues.appendChild(div);
    });
    const head = document.createElement("div");
    head.className = "quiz-question";
    head.textContent = "Which event am I?";
    riddlesClues.insertBefore(head, riddlesClues.firstChild);
    riddlesFeedback.hidden = true;
    riddlesNext.hidden = true;
    riddlesOptions.innerHTML = "";
    riddleAnswered = false;
    q.options.forEach(function (opt, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option";
      btn.textContent = opt;
      btn.addEventListener("click", function () { answerRiddle(q, idx, btn); });
      riddlesOptions.appendChild(btn);
    });
  }

  function answerRiddle(q, idx, btn) {
    if (riddleAnswered) return;
    riddleAnswered = true;
    const buttons = riddlesOptions.querySelectorAll(".quiz-option");
    buttons.forEach(function (b) { b.disabled = true; });
    const correct = idx === q.answerIndex;
    if (correct) riddleScore += 1;
    buttons[q.answerIndex].classList.add("correct");
    if (!correct) btn.classList.add("wrong");
    riddlesFeedback.hidden = false;
    riddlesFeedback.textContent = (correct ? "✔ Correct! It's " : "✘ It was ") + q.answer + " — " + q.fact;
    riddlesNext.hidden = false;
    riddlesNext.textContent = riddlePos + 1 < riddleQuestions.length ? "Next riddle ▶" : "See result ▶";
    if (NARRATE_ON) speakText(riddlesFeedback.textContent);
  }

  riddlesNext.addEventListener("click", function () {
    riddlePos += 1;
    if (riddlePos >= riddleQuestions.length) {
      riddlesProgress.textContent = "Score " + riddleScore + " / " + riddleQuestions.length;
      riddlesClues.innerHTML = "";
      const head = document.createElement("div");
      head.className = "quiz-question";
      head.textContent = "You solved " + riddleScore + " of " + riddleQuestions.length + " riddles!";
      riddlesClues.appendChild(head);
      riddlesFeedback.hidden = true;
      riddlesNext.hidden = true;
      riddlesOptions.innerHTML = "";
      const again = document.createElement("button");
      again.type = "button";
      again.className = "quiz-option";
      again.textContent = "🔁 New riddles";
      again.addEventListener("click", openRiddles);
      riddlesOptions.appendChild(again);
      return;
    }
    renderRiddle();
  });

  riddlesBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    riddlesBtn.blur();
    if (riddlesModal.hidden) openRiddles(); else closeRiddles();
  });
  riddlesClose.addEventListener("click", closeRiddles);
  riddlesModal.addEventListener("click", function (e) {
    if (e.target === riddlesModal) closeRiddles();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !riddlesModal.hidden) closeRiddles();
  });
})();

const I18N = TimelineCore.STRINGS;
const browserLang = (navigator.language || navigator.userLanguage || 'en').slice(0, 2).toLowerCase();
const urlLang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('ct-lang') || browserLang;
let uiLang = (['en','it'].includes(urlLang)) ? urlLang : 'en';
function applyLang() {
  localStorage.setItem('ct-lang', uiLang);
  const dict = I18N[uiLang] || I18N.en;
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
  const si = document.getElementById('search-input');
  if (si) si.placeholder = (dict.searchPlaceholder || '').replace('€search-hints€', searchHintWords());
  const ls = document.getElementById('lang-select');
  if (ls) ls.value = uiLang;
  document.documentElement.lang = uiLang;
}
function searchHintWords() {
  return (uiLang === 'it') ? 'luna, ossigeno, Roma' : 'moon, oxygen, Rome';
}
let NARRATE_ON = false;
let speechRate = parseFloat(localStorage.getItem("ct-rate") || "0.95");
if (!(speechRate >= 0.5 && speechRate <= 1.5)) speechRate = 0.95;
function speakText(text) {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = (uiLang === 'it') ? 'it-IT' : 'en-US';
    u.rate = speechRate;
    window.speechSynthesis.speak(u);
  } catch { /* best-effort: ignore failure and continue */ }
}
function stopSpeech() {
  try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch { /* best-effort: ignore failure and continue */ }
}

/* -------------------------------------------------------------
   Story reader: full-screen, large type, kid tier
   ------------------------------------------------------------- */
(function readerFeature() {
  const reader = document.getElementById('story-reader');
  if (!reader) return;
  let idx = 0;
  let open = false;
  function render() {
    const m = MILESTONES[idx];
    document.getElementById('reader-time').textContent = formatTime(m.yearsAgo);
    document.getElementById('reader-title').textContent = m.title;
    const kidEl = document.getElementById('reader-kid');
    kidEl.textContent = m.kid;
    const sumEl = document.getElementById('reader-summary');
    if (sumEl) { sumEl.textContent = m.summary; sumEl.hidden = false; }
    document.getElementById('reader-guide').textContent = TimelineCore.STRINGS[uiLang].readerGuided;
    if (NARRATE_ON) speakText(m.kid);
  }
  const readerClose = document.getElementById('reader-close');
  function openReader(i) {
    idx = i; open = true; reader.hidden = false;
    document.body.style.overflow = 'hidden';
    render();
    openModalFocus(reader, function () { readerClose.focus(); });
    try { scrollToMarker(i); } catch { /* best-effort: ignore failure and continue */ }
  }
  function closeReader() {
    open = false; reader.hidden = true;
    document.body.style.overflow = '';
    stopSpeech();
    closeModalFocus(reader);
  }
  function flip(delta) {
    idx = (idx + delta + MILESTONES.length) % MILESTONES.length;
    render();
    try { scrollToMarker(idx); } catch { /* best-effort: ignore failure and continue */ }
  }
  readerClose.addEventListener('click', closeReader);
  document.getElementById('reader-prev').addEventListener('click', function () { flip(-1); });
  document.getElementById('reader-next').addEventListener('click', function () { flip(1); });
  document.getElementById('reader-full').addEventListener('click', function () {
    if (document.documentElement.requestFullscreen) {
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    }
  });
  document.getElementById('reader-narrate').addEventListener('click', function () {
    if (NARRATE_ON) { stopSpeech(); NARRATE_ON = false; }
    else { NARRATE_ON = true; speakText(MILESTONES[idx].kid); }
  });
  document.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); flip(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); flip(-1); }
    if (e.key === 'Escape') closeReader();
  });
  document.getElementById('read-btn').addEventListener('click', function () {
    openReader(pinnedIndex !== null ? pinnedIndex : 0);
  });
  window.__storyReader = { openReader: openReader, closeReader: closeReader, isOpen: function () { return open; } };
})();

/* Audio settings modal: voice pick + narration speed (persisted).
   The ElevenLabs key fields are reserved for a future cloud-voice step. */
(function settingsFeature() {
  const btn = document.getElementById("settings-btn");
  const modal = document.getElementById("settings-modal");
  const closeBtn = document.getElementById("settings-close");
  const voiceSel = document.getElementById("voice-select");
  const rateSlider = document.getElementById("rate-slider");
  const rateVal = document.getElementById("rate-val");
  if (!btn || !modal) return;
  function fillVoices() {
    if (!voiceSel || !("speechSynthesis" in window)) return;
    voiceSel.innerHTML = "";
    const voices = window.speechSynthesis.getVoices();
    voices.forEach(function (v, i) {
      const o = document.createElement("option");
      o.value = String(i);
      o.textContent = v.name + (v.lang ? " (" + v.lang + ")" : "");
      voiceSel.appendChild(o);
    });
    const saved = parseInt(localStorage.getItem("ct-voice") || "-1", 10);
    if (voices[saved]) voiceSel.value = String(saved);
  }
  function syncRate() {
    if (rateVal) rateVal.textContent = speechRate.toFixed(2) + "\u00d7";
    if (rateSlider) rateSlider.value = String(Math.round(speechRate * 100));
  }
  function openSettings() {
    fillVoices();
    syncRate();
    modal.hidden = false;
    openModalFocus(modal, function () { closeBtn.focus(); });
  }
  function closeSettings() { modal.hidden = true; closeModalFocus(modal); }
  btn.addEventListener("click", function () {
    if (modal.hidden) openSettings(); else closeSettings();
  });
  closeBtn.addEventListener("click", closeSettings);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeSettings(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) closeSettings();
  });
  if (voiceSel) voiceSel.addEventListener("change", function () {
    localStorage.setItem("ct-voice", voiceSel.value);
  });
  if (rateSlider) rateSlider.addEventListener("input", function () {
    speechRate = Math.min(1.5, Math.max(0.5, parseInt(rateSlider.value, 10) / 100));
    localStorage.setItem("ct-rate", String(speechRate));
    syncRate();
  });
  if ("speechSynthesis" in window) window.speechSynthesis.onvoiceschanged = fillVoices;
})();

/* narration toggle in the toolbar */
(function narrateFeature() {
  const nb = document.getElementById('narrate-btn');
  if (!nb) return;
  nb.addEventListener('click', function () {
    NARRATE_ON = !NARRATE_ON;
    nb.textContent = NARRATE_ON ? '⏹ Stop narration' : '🔊 Narrate';
    nb.setAttribute('aria-pressed', String(NARRATE_ON));
    if (NARRATE_ON) {
      const idx = pinnedIndex !== null ? pinnedIndex : (hoveredIndex !== null ? hoveredIndex : 0);
      speakText(MILESTONES[idx].kid);
    } else stopSpeech();
  });
})();



/* lang switch wiring */
(function langFeature() {
  const sel = document.getElementById('lang-select');
  if (!sel) return;
  applyLang();
  sel.addEventListener('change', function () {
    uiLang = sel.value;
    applyLang();
    if (typeof updatePanel === 'function') updatePanel();
  });
})();

/* -------------------------------------------------------------
   Lens (perspective) switching
   ------------------------------------------------------------- */
(function lensFeature() {
  const sel = document.getElementById("lens-select");
  if (!sel) return;
  sel.value = localStorage.getItem("ct-lens") || "scientific";
  sel.addEventListener("change", function () {
    localStorage.setItem("ct-lens", sel.value);
    if (typeof updatePanel === "function") updatePanel();
  });
})();

/* -------------------------------------------------------------
   Era classroom packs — multi-page printable worksheets
   ------------------------------------------------------------- */
(function packsFeature() {
  const packsBtn   = document.getElementById("packs-btn");
  const packsModal = document.getElementById("packs-modal");
  const packsClose = document.getElementById("packs-close");
  const packsList  = document.getElementById("packs-list");

  function closePacks() { packsModal.hidden = true; closeModalFocus(packsModal); }

  function openPacks() {
    packsList.innerHTML = "";
    Object.keys(ERA_INFO).forEach(function (era) {
      const count = MILESTONES.filter(function (m) { return m.era === era; }).length;
      if (!count) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = era + "  (" + count + " events)";
      btn.addEventListener("click", function () {
        closePacks();
        buildEraPack(era);
        try { window.print(); } catch { /* best-effort: ignore failure and continue */ }
      });
      packsList.appendChild(btn);
    });
    packsModal.hidden = false;
    openModalFocus(packsModal, function () { packsClose.focus(); });
  }

  packsBtn.addEventListener("click", function () { packsModal.hidden ? openPacks() : closePacks(); });
  packsClose.addEventListener("click", closePacks);
  packsModal.addEventListener("click", function (e) { if (e.target === packsModal) closePacks(); });
})();

function buildEraPack(era) {
  const events = MILESTONES.filter(function (m) { return m.era === era; });
  const sheet = document.getElementById("print-sheet");
  sheet.innerHTML = "";

  const h1 = document.createElement("h1");
  h1.textContent = era + " — classroom pack";
  const sub = document.createElement("div");
  sub.className = "pack-sub";
  sub.textContent = "Cosmic Timeline · " + events.length + " events · student name ______________ · class ______";
  sheet.appendChild(h1);
  sheet.appendChild(sub);

  const introH = document.createElement("h2");
  introH.textContent = "About this era";
  const introP = document.createElement("p");
  introP.textContent = ERA_INFO[era] || "";
  sheet.appendChild(introH);
  sheet.appendChild(introP);

  const stripH = document.createElement("h2");
  stripH.textContent = "Timeline strip — write the year for each event";
  sheet.appendChild(stripH);
  events.forEach(function (m) {
    const row = document.createElement("div");
    const name = document.createElement("span");
    name.textContent = m.title;
    name.style.fontSize = "10pt";
    const gap = document.createElement("span");
    gap.className = "pack-fill";
    gap.style.display = "inline-block";
    gap.style.width = "60%";
    row.appendChild(name);
    row.appendChild(gap);
    sheet.appendChild(row);
  });

  events.forEach(function (m, i) {
    const ev = document.createElement("div");
    ev.className = "pack-event";
    const h3 = document.createElement("h3");
    h3.textContent = (i + 1) + ". " + m.title;
    const when = document.createElement("div");
    when.className = "when";
    when.textContent = formatTime(m.yearsAgo);
    const story = document.createElement("p");
    story.textContent = m.kid + " " + m.fun;
    const bigger = document.createElement("p");
    bigger.textContent = m.summary;
    const qs = document.createElement("ul");
    qs.className = "pack-questions";
    const PROMPTS = [
      "What surprised you most about this event?",
      "Why did this matter for what came next?",
      "How might life be different without it?",
    ];
    PROMPTS.forEach(function (qq) {
      const li = document.createElement("li");
      li.textContent = qq;
      qs.appendChild(li);
    });
    ev.appendChild(h3);
    ev.appendChild(when);
    ev.appendChild(story);
    ev.appendChild(bigger);
    ev.appendChild(qs);
    sheet.appendChild(ev);
  });

  const matchH = document.createElement("h2");
  matchH.textContent = "Words to know (" + era + ")";
  const chipBox = document.createElement("div");
  const addedTerms = {};
  Object.keys(GLOSSARY).forEach(function (term) {
    events.forEach(function (m) {
      const hay = (m.summary + " " + m.deep.join(" ")).toLowerCase();
      if (hay.includes(term.toLowerCase()) && !addedTerms[term]) {
        addedTerms[term] = true;
        const chip = document.createElement("span");
        chip.className = "chip";
        chip.textContent = term + " — " + GLOSSARY[term];
        chipBox.appendChild(chip);
      }
    });
  });
  sheet.appendChild(matchH);
  sheet.appendChild(chipBox);

  const essay = document.createElement("div");
  essay.className = "pack-essay";
  const eh = document.createElement("h2");
  eh.textContent = "Essay prompt";
  const ep = document.createElement("p");
  ep.textContent = "Essay: choose the event from this era you think changed the world the most, and argue why.";
  const ruled = document.createElement("div");
  ruled.className = "pack-lines";
  for (let li = 0; li < 12; li++) ruled.appendChild(document.createElement("div"));
  essay.appendChild(eh);
  essay.appendChild(ep);
  essay.appendChild(ruled);
  sheet.appendChild(essay);

  const footer = document.createElement("footer");
  footer.textContent = "Cosmic Timeline Era Pack · " + era + " · generated from timeline-core data · images via Wikimedia Commons (see site credits)";
  sheet.appendChild(footer);
  sheet.hidden = false;
}

/* -------------------------------------------------------------
   Printable handout — a one-page worksheet for the selected event
   ------------------------------------------------------------- */
function buildHandout(index) {
  const m = MILESTONES[index];
  const sheet = document.getElementById("print-sheet");
  sheet.innerHTML = "";
  const h1 = document.createElement("h1");
  h1.textContent = m.title;
  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = formatTime(m.yearsAgo) + " · " + m.era + " · Cosmic Timeline classroom handout";
  const story = document.createElement("h2");
  story.textContent = "The bigger story";
  const storyP = document.createElement("p");
  storyP.textContent = m.summary;
  const kid = document.createElement("h2");
  kid.textContent = "Explain it to a 6-year-old";
  const kidP = document.createElement("p");
  kidP.textContent = m.kid + " 💡 " + m.fun;
  const deep = document.createElement("h2");
  deep.textContent = "Go deeper — discussion points";
  const ul = document.createElement("ul");
  m.deep.forEach(function (d) {
    const li = document.createElement("li");
    li.textContent = d;
    ul.appendChild(li);
  });
  sheet.appendChild(h1);
  sheet.appendChild(meta);
  sheet.appendChild(story);
  sheet.appendChild(storyP);
  sheet.appendChild(kid);
  sheet.appendChild(kidP);
  sheet.appendChild(deep);
  sheet.appendChild(ul);
  const words = TimelineCore.glossaryTermsFor(
    (m.summary + " " + m.deep.join(" ")).toLowerCase()
  );
  if (words.length) {
    const w = document.createElement("h2");
    w.textContent = "Words to know";
    const chipBox = document.createElement("div");
    words.forEach(function (pair) {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = pair.term;
      chipBox.appendChild(chip);
    });
    sheet.appendChild(w);
    sheet.appendChild(chipBox);
  }
  const footer = document.createElement("footer");
  footer.textContent = "Printed from The Cosmic Timeline · Discussion prompts: Which of these events surprised you? What do you think made it possible?";
  sheet.appendChild(footer);
}

const printBtn = document.getElementById("print-btn");
printBtn.addEventListener("click", function () {
  let idx = pinnedIndex !== null ? pinnedIndex : (hoveredIndex !== null ? hoveredIndex : 0);
  if (fracFor(idx) === null) { setScaleMode("deep"); idx = pinnedIndex !== null ? pinnedIndex : 0; }
  buildHandout(idx);
  window.print();
});

/* -------------------------------------------------------------
   Shareable permalinks: #event=<slug>&mode=<deep|human>
   ------------------------------------------------------------- */
function slugFor(i) {
  return TimelineCore.slugify(MILESTONES[i].title);
}

function updateHash() {
  if (typeof history === "undefined" || !history.replaceState) return;
  const parts = [];
  if (pinnedIndex !== null) parts.push("event=" + slugFor(pinnedIndex));
  if (scaleMode !== "deep") parts.push("mode=" + scaleMode);
  history.replaceState(null, "", parts.length ? "#" + parts.join("&") : "#");
}

function restoreFromHash() {
  const h = location.hash.replace(/^#/, "");
  const params = new URLSearchParams(h);
  const query = new URLSearchParams(location.search);
  if (!h && ![...query.keys()].length) return false;
  // hash wins; query string is the fallback (used by ?event= embed links)
  const mode = params.get("mode") || query.get("mode");
  const ev = params.get("event") || query.get("event");
  let matched = false;
  if (["deep", "human", "powers", "future"].includes(mode)) {
    if (mode !== scaleMode) setScaleMode(mode);
    matched = true;
  }
  if (ev) {
    const idx = MILESTONES.findIndex(function (m) {
      return TimelineCore.slugify(m.title) === ev;
    });
    if (idx !== -1) {
      if (scaleMode === "human" && MILESTONES[idx].yearsAgo > HUMAN_MAX) setScaleMode("deep");
      pinnedIndex = idx;
      hoveredIndex = null;
      cancelClose();
      updatePanel();
      scrollToMarker(idx);
      updateHash();
      matched = true;
    }
  }
  return matched;
}

const _hadHash = !!location.hash;
/* Panel resize (wide screens) */
(function panelResize() {
  const handle = document.getElementById("panel-resize-handle");
  const panel = document.getElementById("panel");
  if (!handle || !panel) return;
  const saved = localStorage.getItem("ct-panel-width");
  if (saved) {
    const w = Math.max(320, Math.min(720, parseInt(saved, 10)));
    document.documentElement.style.setProperty("--panel-width", w + "px");
  }
  let dragging = false;
  handle.addEventListener("mousedown", function (e) {
    dragging = true;
    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
    e.preventDefault();
  });
  window.addEventListener("mousemove", function (e) {
    if (!dragging) return;
    const w = Math.max(320, Math.min(720, window.innerWidth - e.clientX));
    document.documentElement.style.setProperty("--panel-width", w + "px");
  });
  window.addEventListener("mouseup", function () {
    if (!dragging) return;
    dragging = false;
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    const v = getComputedStyle(document.documentElement).getPropertyValue("--panel-width").trim();
    if (v) localStorage.setItem("ct-panel-width", v);
  });
})();

restoreFromHash();
if (!_hadHash && pinnedIndex === null) {
  // Surface the detail panel on first load so the "meat" is visible
  // without scrolling; don't pollute the URL hash. On narrow screens the
  // story strip covers this; the sheet opens on demand instead.
  pinnedIndex = 0;
  if (window.innerWidth >= 1100) panel.classList.add("open");
  setMarkerActive(0);
  renderDetail(0);
}

/* Era legend */
const legend = document.getElementById("legend");
Object.keys(ERA_COLORS).forEach((era) => {
  const chip = document.createElement("span");
  chip.className = "chip";
  chip.dataset.era = era;
  chip.title = ERA_INFO[era] || era; // era explainer on hover
  chip.setAttribute("role", "button");
  chip.setAttribute("tabindex", "0");
  chip.setAttribute("aria-label", "Jump to " + era);
  const swatch = document.createElement("span");
  swatch.className = "swatch";
  swatch.style.background = ERA_COLORS[era];
  swatch.style.color = ERA_COLORS[era];
  chip.appendChild(swatch);
  chip.appendChild(document.createTextNode(era));
  legend.appendChild(chip);
});

/* Axis labels were removed — compact tiered labels sit on each marker now */



/* PWA: register the service worker and warm the image cache so
   the app works offline after the first full pass.
   ?reset=1 unregisters workers + clears caches (desktop pinned-build rescue). */
if (new URLSearchParams(location.search).get("reset")) {
  (async () => {
    const regs = await navigator.serviceWorker.getRegistrations();
    regs.forEach((r) => r.unregister());
    const keys = await caches.keys();
    keys.forEach((k) => caches.delete(k));
    location.replace(location.pathname);
  })();
} else if ("serviceWorker" in navigator && (location.protocol === "http:" || location.protocol === "https:")) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
  // Images are cached on demand by the service worker's runtime cache,
  // so we no longer pre-fetch all 77 (which throttled the Wikimedia IP).
}
/* -------------------------------------------------------------
   Share / embed helpers
   ------------------------------------------------------------- */
(function shareFeature() {
  const copyLinkBtn = document.getElementById("copy-link-btn");
  const copyEmbedBtn = document.getElementById("copy-embed-btn");
  if (!copyLinkBtn || !copyEmbedBtn) return;

  function currentSlug() {
    const t = (document.getElementById("panel-title") || {}).textContent || "";
    return (window.TimelineCore && window.TimelineCore.slugify) ? window.TimelineCore.slugify(t) : t.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  }
  function baseUrl() {
    return location.origin + location.pathname;
  }
  function copy(text, btn) {
    const done = () => { const prev = btn.textContent; btn.textContent = "✓ Copied"; setTimeout(() => { btn.textContent = prev; }, 1400); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => { fallback(text); done(); });
    } else { fallback(text); done(); }
  }
  function fallback(text) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch { /* best-effort: ignore failure and continue */ } document.body.removeChild(ta);
  }

  copyLinkBtn.addEventListener("click", function () {
    const url = baseUrl() + "#event=" + currentSlug();
    copy(url, copyLinkBtn);
  });
  copyEmbedBtn.addEventListener("click", function () {
    const url = baseUrl() + "?event=" + currentSlug() + "&embed=1";
    const code = '<iframe src="' + url + '" width="100%" height="420" style="border:0;border-radius:8px;" loading="lazy" title="Cosmic Timeline"></iframe>';
    copy(code, copyEmbedBtn);
  });
})();

/* -------------------------------------------------------------
   Embed mode: ?embed=1 renders a compact chrome-less view
   ------------------------------------------------------------- */
(function embedMode() {
  const params = new URLSearchParams(location.search);
  if (params.get("embed") !== "1") return;
  document.body.classList.add("embed-mode");
  // hide heavy chrome
  const style = document.createElement("style");
  style.textContent = ".embed-mode header .header-controls, .embed-mode .legend, .embed-mode #progress-badge, .embed-mode .privacy-note { display:none !important; } .embed-mode .viewport { height: 260px; } .embed-mode .panel { max-height: 160px; }";
  document.head.appendChild(style);
})();
