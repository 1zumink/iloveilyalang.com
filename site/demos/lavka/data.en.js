/* ============================================================
   ЛАВКА РЕДКИХ ТРАВ — английские тексты каталога.
   Накладываются поверх data.js по id, только если LANG === "en".
   ============================================================ */
if (LANG === "en") {
  const RARITY = { "РЕДКАЯ": "RARE", "ОПАСНАЯ": "DANGEROUS", "ЛЕГЕНД.": "LEGEND.", "ОБЫЧНАЯ": "COMMON" };

  Object.assign(CATS.lunar,  { label: "LUNAR" });
  Object.assign(CATS.fire,   { label: "FIERY" });
  Object.assign(CATS.cosmic, { label: "COSMIC" });
  Object.assign(CATS.earth,  { label: "EARTHEN" });
  Object.assign(CATS.aqua,   { label: "AQUATIC" });

  const HERBS_EN = {
    fern:    { name: "Moon Fern", season: "AUTUMN / FULL MOON", effect: "+12 night vision",
               lore: "Unfurls its leaves only under a full moon. Harvested with a silver sickle before the first dew." },
    mak:     { name: "Dragon Poppy", season: "SUMMER", effect: "+20 fire resistance",
               lore: "The petals smoulder without burning. Keep away from parchment and wizards' beards." },
    crocus:  { name: "Elven Crocus", season: "SPRING", effect: "cures fatigue",
               lore: "Grows only where elves have danced. Smells of dawn and forgotten songs." },
    dust:    { name: "Stardust", season: "METEOR SHOWER", effect: "+40 mana",
               lore: "Shards of fallen stars. They glow in the dark and chime softly when magic is near." },
    sala:    { name: "Salamander Root", season: "ALL YEAR", effect: "keeps you warm in the frost",
               lore: "Warm to the touch even in winter. The base of every endurance potion." },
    mint:    { name: "Shadow Mint", season: "NIGHT", effect: "+5 stealth",
               lore: "Cool and almost transparent. In the shade it turns invisible to the uninitiated." },
    frost:   { name: "Moon Frost", season: "WINTER", effect: "slows down time",
               lore: "Frost that never melts in your palm. Every snowflake is a frozen moment." },
    tear:    { name: "Phoenix Tear", season: "REBIRTH", effect: "heals any wound",
               lore: "Falls once a century, when the phoenix burns. One drop is one life saved." },
    shroom:  { name: "Mirage Mushrooms", season: "AUTUMN / RAINS", effect: "brings visions",
               lore: "Grow in rings on old stumps. Take a careless bite and you'll be chatting with mushrooms." },
    kelp:    { name: "Abyssal Kelp", season: "LOW TIDE", effect: "+15 underwater breathing",
               lore: "Brought up from the bottom of mermaid bays. Smells of salt and old ships." },
    crystal: { name: "Mana Crystal", season: "FULL MOON", effect: "stores mana for 30 days",
               lore: "A faceted clot of pure magic. Resonates with its owner's spells." },
    vine:    { name: "Thorny Bindweed", season: "ALL YEAR", effect: "binds potions together",
               lore: "Clingy and stubborn. Herbalists use it as a thickener and a ward." },
    eye:     { name: "Bog Eye", season: "FOG", effect: "sees through lies",
               lore: "Never blinks and always looks north. Handy in potions of insight." },
    emoon:   { name: "Midnight Bloom", season: "NEW MOON", effect: "+10 prophetic dreams",
               lore: "Opens at the darkest hour. Closes from any light, even a candle's." },
    ember:   { name: "Smouldering Ember Grass", season: "DROUGHT", effect: "lights a campfire",
               lore: "A dry blade of grass that flares up at a single word. A travelling mage's companion." },
    sprout:  { name: "Primrose Sprout", season: "EARLY SPRING", effect: "makes potions grow faster",
               lore: "The first green after the snow. A symbol of beginnings and a fermentation catalyst." },
  };
  HERBS.forEach((h) => Object.assign(h, HERBS_EN[h.id], { rarity: RARITY[h.rarity] || h.rarity }));

  const RECIPES_EN = {
    clearnight: { name: "Clear Night Elixir", time: "15 minutes", yield: "3 servings", cauldron: "copper pot",
      desc: "Soothes eyes tired from reading grimoires all night and grants sharp night vision.",
      lore: "Found in the margins of a blind astronomer's diary — in his old age he saw the stars again.",
      amts: ["2 leaves", "a pinch", "1 snowflake"],
      steps: [
        "Pour cold spring water over the moon fern and leave it in full moonlight for an hour.",
        "Bring to a gentle steam, never a boil — or the potion goes blind.",
        "Toss in a pinch of shadow mint and stir counterclockwise 12 times.",
        "Add a snowflake of moon frost at the very end — the infusion turns silver.",
        "Strain through a cobweb and pour into dark vials.",
      ] },
    hearth: { name: "Warm Hearth Brew", time: "40 minutes", yield: "5 servings", cauldron: "cast-iron cauldron",
      desc: "Warms a traveller on the road between kingdoms and holds the heat until dawn.",
      lore: "Gryphon couriers take a flask of it over high mountain passes, where even flame freezes.",
      amts: ["1 root", "2 blades", "1 petal"],
      steps: [
        "Grate the salamander root and dry-roast it until it glows golden.",
        "Pour in two ladles of water and add the ember grass — the brew will hiss.",
        "At the first bubble, lower a dragon poppy petal with tweezers.",
        "Simmer on a low flame until the steam smells of campfire and cinnamon.",
        "Pour into a travel flask — the brew keeps itself warm for a day.",
      ] },
    second: { name: "Second Wind Potion", time: "2 hours", yield: "2 servings", cauldron: "silver cauldron",
      desc: "Restores mana after a long gryphon flight and gives a mage their strength back.",
      lore: "The archmages of the Misty Tower brew it before spell tournaments. The recipe was a secret for ages.",
      amts: ["3 flowers", "1 pinch", "1 shard"],
      steps: [
        "Steep the elven crocus in morning dew for three hours, until it turns clear.",
        "Temper the silver cauldron in moonlight before pouring in the infusion.",
        "Sprinkle in the stardust — the liquid should flash blue and quietly chime.",
        "Lower the mana crystal shard and don't breathe on the potion for seven heartbeats.",
        "Take it off the heat the moment the chiming stops — or the mana boils away.",
        "Pour into crystal phials and drink within one day.",
      ] },
    oracle: { name: "Prophetic Dreams Infusion", time: "one night", yield: "1 serving", cauldron: "clay bowl",
      desc: "Opens the door to prophetic dreams. Drink right before sleep and never on an empty stomach.",
      lore: "Bog witches read the tides with it. Too strong a brew mixes up dreams and waking.",
      amts: ["1 flower", "1 cap", "a drop of juice"],
      steps: [
        "Pick the midnight bloom at the new moon and keep it out of the light.",
        "Cover it with warm rainwater in a clay bowl — no metal at all.",
        "Thinly slice a mirage mushroom cap and add it, stirring with your finger.",
        "Add a drop of bog eye juice — the infusion darkens and starts looking at you.",
        "Cover the bowl and leave it under the bed until the first dreams.",
      ] },
    depth: { name: "Breath of the Deep", time: "30 minutes", yield: "4 servings", cauldron: "pearl oyster shell",
      desc: "Lets you breathe underwater for half a day. Indispensable for gathering sea herbs at low tide.",
      lore: "Mermaids share the recipe only with those who gave back something the sea had lost.",
      amts: ["2 ribbons", "1 stem", "2 ladles"], labels: [null, null, "Seawater"],
      steps: [
        "Soak the abyssal kelp in seawater until it turns silky.",
        "Wrap it in a thorny bindweed stem so the potion doesn't separate.",
        "Heat it over steam from the same seawater — fresh water ruins everything.",
        "When the brew turns turquoise, pour it into the shell and cool it in the wind.",
      ] },
    phoenix: { name: "Balm of Rebirth", time: "3 days", yield: "1 drop", cauldron: "meteoric iron cauldron",
      desc: "A legendary remedy that closes even mortal wounds. Brewed extremely rarely.",
      lore: "The recipe is passed on only by word of mouth, from master to apprentice. Written copies are said not to exist.",
      amts: ["1 tear", "3 roots", "1 shard"],
      steps: [
        "For three days keep an even heat under the cauldron without a single lapse.",
        "At dawn on the first day, dissolve the salamander roots completely.",
        "At noon on the second day, lower the mana crystal shard to bind the forces.",
        "At sunset on the third day, add the phoenix tear — just one.",
        "The balm is ready when a drop rises from the bottom by itself and glows.",
        "Keep in a lead vial. Use only in the hour of direst need.",
      ] },
  };
  RECIPES.forEach((r) => {
    const e = RECIPES_EN[r.id];
    if (!e) return;
    const { amts, labels, ...rest } = e;
    Object.assign(r, rest);
    r.ingredients.forEach((ing, i) => {
      if (amts && amts[i]) ing.amt = amts[i];
      if (labels && labels[i]) ing.label = labels[i];
    });
  });

  const PLANS_EN = {
    apprentice: { name: "APPRENTICE", per: "/mo", courier: "Post owl",
      feats: ["3 seasonal herbs", "Owl delivery", "1 recipe scroll"] },
    herbalist:  { name: "HERBALIST", per: "/mo", courier: "Owl or gryphon",
      feats: ["7 rare herbs", "Owl OR gryphon", "3 recipes + world map", "Access to lunar harvests"] },
    archmage:   { name: "ARCHMAGE", per: "/mo", courier: "Gryphon express",
      feats: ["15 herbs, legendary included", "Gryphon express", "The whole grimoire", "First pick of the harvest"] },
  };
  PLANS.forEach((p) => Object.assign(p, PLANS_EN[p.id]));

  const SEASONS_EN = {
    winter: { label: "WINTER", herb: "Moon Frost" },
    spring: { label: "SPRING", herb: "Elven Crocus" },
    summer: { label: "SUMMER", herb: "Dragon Poppy" },
    autumn: { label: "AUTUMN", herb: "Moon Fern" },
  };
  SEASONS.forEach((s) => Object.assign(s, SEASONS_EN[s.id]));

  const ORDERS_EN = {
    "SOVA-4471-RU": { courierName: "POST OWL", trail: [
      ["Misty Lane", "warehouse · parcel packed", "—"],
      ["Gryphon Ridge", "transfer hub", "2 days"],
      ["Lake of Spells", "magic customs cleared", "1 day"],
      ["Full Moon Forest", "owl in the air, tailwind", "6 hours"],
      ["Your Tower", "awaiting delivery", "soon"],
    ] },
    "GRIF-0099-EX": { courierName: "GRYPHON EXPRESS", trail: [
      ["Dragon Isles", "warehouse · gryphon takeoff", "—"],
      ["Salt Cliffs", "gaining altitude", "4 hours"],
      ["Cloud Harbour", "nectar refuelling", "2 hours"],
      ["Your Tower", "final approach", "1 hour"],
    ] },
    "SOVA-2210-NW": { courierName: "NIGHT OWL", trail: [
      ["Northern Spire", "warehouse · dispatched", "—"],
      ["Icy Ford", "transfer", "delivered"],
      ["Whispering Pines", "sorting", "delivered"],
      ["Market Square", "last mile", "delivered"],
      ["Your Tower", "parcel handed over ✓", "delivered"],
    ] },
  };
  ORDERS.forEach((o) => {
    const e = ORDERS_EN[o.id];
    if (!e) return;
    o.courierName = e.courierName;
    o.trail.forEach((s, i) => { const t = e.trail[i]; if (t) { s.city = t[0]; s.note = t[1]; s.eta = t[2]; } });
  });
}
