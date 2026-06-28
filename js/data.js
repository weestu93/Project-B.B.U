// ============================================================
// XP TABLE  (RuneScape-style formula)
// ============================================================
const XP_TABLE = (() => {
  const table = [0];
  for (let level = 2; level <= 99; level++) {
    let xp = 0;
    for (let i = 1; i < level; i++) {
      xp += Math.floor(i + 300 * Math.pow(2, i / 7));
    }
    table.push(Math.floor(xp / 4));
  }
  return table;
})();

function getLevelFromXp(xp) {
  for (let i = XP_TABLE.length - 1; i >= 0; i--) {
    if (xp >= XP_TABLE[i]) return i + 1;
  }
  return 1;
}

// ============================================================
// ITEMS
// ============================================================
const ITEMS = {
  // Currency
  gold_coin:        { id: 'gold_coin',        name: 'Gold Coins',         icon: '🪙',  category: 'currency',     stackable: true, value: 0 },

  // Logs
  log:              { id: 'log',              name: 'Logs',               icon: '🪵',  category: 'logs',         stackable: true, value: 5 },
  oak_log:          { id: 'oak_log',          name: 'Oak Logs',           icon: '🪵',  category: 'logs',         stackable: true, value: 15 },
  willow_log:       { id: 'willow_log',       name: 'Willow Logs',        icon: '🪵',  category: 'logs',         stackable: true, value: 25 },
  teak_log:         { id: 'teak_log',         name: 'Teak Logs',          icon: '🪵',  category: 'logs',         stackable: true, value: 35 },
  maple_log:        { id: 'maple_log',        name: 'Maple Logs',         icon: '🪵',  category: 'logs',         stackable: true, value: 60 },
  mahogany_log:     { id: 'mahogany_log',     name: 'Mahogany Logs',      icon: '🪵',  category: 'logs',         stackable: true, value: 100 },
  yew_log:          { id: 'yew_log',          name: 'Yew Logs',           icon: '🪵',  category: 'logs',         stackable: true, value: 150 },
  magic_log:        { id: 'magic_log',        name: 'Magic Logs',         icon: '🪵',  category: 'logs',         stackable: true, value: 250 },

  // Ores
  copper_ore:       { id: 'copper_ore',       name: 'Copper Ore',         icon: '🟤',  category: 'ores',         stackable: true, value: 5 },
  tin_ore:          { id: 'tin_ore',          name: 'Tin Ore',            icon: '⬜',  category: 'ores',         stackable: true, value: 5 },
  iron_ore:         { id: 'iron_ore',         name: 'Iron Ore',           icon: '🟫',  category: 'ores',         stackable: true, value: 15 },
  coal:             { id: 'coal',             name: 'Coal',               icon: '⚫',  category: 'ores',         stackable: true, value: 30 },
  gold_ore:         { id: 'gold_ore',         name: 'Gold Ore',           icon: '🟡',  category: 'ores',         stackable: true, value: 100 },
  mithril_ore:      { id: 'mithril_ore',      name: 'Mithril Ore',        icon: '🔵',  category: 'ores',         stackable: true, value: 80 },
  adamantite_ore:   { id: 'adamantite_ore',   name: 'Adamantite Ore',     icon: '🟢',  category: 'ores',         stackable: true, value: 150 },
  runite_ore:       { id: 'runite_ore',       name: 'Runite Ore',         icon: '🔴',  category: 'ores',         stackable: true, value: 400 },

  // Bars
  bronze_bar:       { id: 'bronze_bar',       name: 'Bronze Bar',         icon: '🔶',  category: 'bars',         stackable: true, value: 15 },
  iron_bar:         { id: 'iron_bar',         name: 'Iron Bar',           icon: '⬜',  category: 'bars',         stackable: true, value: 30 },
  steel_bar:        { id: 'steel_bar',        name: 'Steel Bar',          icon: '🩶',  category: 'bars',         stackable: true, value: 60 },
  gold_bar:         { id: 'gold_bar',         name: 'Gold Bar',           icon: '🟡',  category: 'bars',         stackable: true, value: 200 },
  mithril_bar:      { id: 'mithril_bar',      name: 'Mithril Bar',        icon: '🔵',  category: 'bars',         stackable: true, value: 180 },
  adamantite_bar:   { id: 'adamantite_bar',   name: 'Adamantite Bar',     icon: '🟢',  category: 'bars',         stackable: true, value: 350 },
  runite_bar:       { id: 'runite_bar',       name: 'Runite Bar',         icon: '🔴',  category: 'bars',         stackable: true, value: 900 },

  // Raw Fish
  raw_shrimp:       { id: 'raw_shrimp',       name: 'Raw Shrimp',         icon: '🦐',  category: 'raw_fish',     stackable: true, value: 5 },
  raw_sardine:      { id: 'raw_sardine',      name: 'Raw Sardine',        icon: '🐟',  category: 'raw_fish',     stackable: true, value: 10 },
  raw_herring:      { id: 'raw_herring',      name: 'Raw Herring',        icon: '🐟',  category: 'raw_fish',     stackable: true, value: 15 },
  raw_tuna:         { id: 'raw_tuna',         name: 'Raw Tuna',           icon: '🐟',  category: 'raw_fish',     stackable: true, value: 25 },
  raw_lobster:      { id: 'raw_lobster',      name: 'Raw Lobster',        icon: '🦞',  category: 'raw_fish',     stackable: true, value: 35 },
  raw_swordfish:    { id: 'raw_swordfish',    name: 'Raw Swordfish',      icon: '🐡',  category: 'raw_fish',     stackable: true, value: 50 },
  raw_shark:        { id: 'raw_shark',        name: 'Raw Shark',          icon: '🦈',  category: 'raw_fish',     stackable: true, value: 100 },

  // Cooked Fish
  shrimp:           { id: 'shrimp',           name: 'Shrimp',             icon: '🍤',  category: 'cooked_fish',  stackable: true, value: 10,  heals: 3 },
  sardine:          { id: 'sardine',          name: 'Sardine',            icon: '🍣',  category: 'cooked_fish',  stackable: true, value: 20,  heals: 4 },
  herring:          { id: 'herring',          name: 'Herring',            icon: '🍣',  category: 'cooked_fish',  stackable: true, value: 30,  heals: 5 },
  tuna:             { id: 'tuna',             name: 'Tuna',               icon: '🍣',  category: 'cooked_fish',  stackable: true, value: 50,  heals: 10 },
  lobster:          { id: 'lobster',          name: 'Lobster',            icon: '🦞',  category: 'cooked_fish',  stackable: true, value: 80,  heals: 12 },
  swordfish:        { id: 'swordfish',        name: 'Swordfish',          icon: '🍱',  category: 'cooked_fish',  stackable: true, value: 110, heals: 14 },
  shark:            { id: 'shark',            name: 'Shark',              icon: '🍱',  category: 'cooked_fish',  stackable: true, value: 250, heals: 20 },

  // Misc
  bones:            { id: 'bones',            name: 'Bones',              icon: '🦴',  category: 'misc',         stackable: true, value: 1 },
  big_bones:        { id: 'big_bones',        name: 'Big Bones',          icon: '🦴',  category: 'misc',         stackable: true, value: 5 },
  dragon_bones:     { id: 'dragon_bones',     name: 'Dragon Bones',       icon: '🦴',  category: 'misc',         stackable: true, value: 50 },

  // Weapons
  bronze_sword:     { id: 'bronze_sword',     name: 'Bronze Sword',       icon: '🗡️',  category: 'weapon',       equipSlot: 'weapon',  attack: 4,  strength: 5,  defense: 0,  value: 100 },
  iron_sword:       { id: 'iron_sword',       name: 'Iron Sword',         icon: '🗡️',  category: 'weapon',       equipSlot: 'weapon',  attack: 8,  strength: 10, defense: 0,  value: 250 },
  steel_sword:      { id: 'steel_sword',      name: 'Steel Sword',        icon: '🗡️',  category: 'weapon',       equipSlot: 'weapon',  attack: 14, strength: 18, defense: 0,  value: 600 },
  mithril_sword:    { id: 'mithril_sword',    name: 'Mithril Sword',      icon: '⚔️',  category: 'weapon',       equipSlot: 'weapon',  attack: 22, strength: 28, defense: 0,  value: 1500 },
  adamantite_sword: { id: 'adamantite_sword', name: 'Adamantite Sword',   icon: '⚔️',  category: 'weapon',       equipSlot: 'weapon',  attack: 32, strength: 40, defense: 0,  value: 4000 },
  runite_sword:     { id: 'runite_sword',     name: 'Runite Sword',       icon: '⚔️',  category: 'weapon',       equipSlot: 'weapon',  attack: 45, strength: 55, defense: 0,  value: 10000 },
  dragon_sword:     { id: 'dragon_sword',     name: 'Dragon Sword',       icon: '🔥',  category: 'weapon',       equipSlot: 'weapon',  attack: 60, strength: 72, defense: 0,  value: 50000 },

  // Helmets
  bronze_helm:      { id: 'bronze_helm',      name: 'Bronze Helm',        icon: '⛑️',  category: 'armor',        equipSlot: 'helmet',  attack: 0, strength: 0, defense: 3,  value: 80 },
  iron_helm:        { id: 'iron_helm',        name: 'Iron Helm',          icon: '⛑️',  category: 'armor',        equipSlot: 'helmet',  attack: 0, strength: 0, defense: 6,  value: 200 },
  steel_helm:       { id: 'steel_helm',       name: 'Steel Helm',         icon: '⛑️',  category: 'armor',        equipSlot: 'helmet',  attack: 0, strength: 0, defense: 10, value: 450 },
  mithril_helm:     { id: 'mithril_helm',     name: 'Mithril Helm',       icon: '⛑️',  category: 'armor',        equipSlot: 'helmet',  attack: 0, strength: 0, defense: 16, value: 1200 },
  adamantite_helm:  { id: 'adamantite_helm',  name: 'Adamantite Helm',    icon: '⛑️',  category: 'armor',        equipSlot: 'helmet',  attack: 0, strength: 0, defense: 24, value: 3000 },
  runite_helm:      { id: 'runite_helm',      name: 'Runite Helm',        icon: '⛑️',  category: 'armor',        equipSlot: 'helmet',  attack: 0, strength: 0, defense: 35, value: 8000 },

  // Chestplates
  bronze_chest:     { id: 'bronze_chest',     name: 'Bronze Platebody',   icon: '🛡️',  category: 'armor',        equipSlot: 'chest',   attack: 0, strength: 0, defense: 8,  value: 200 },
  iron_chest:       { id: 'iron_chest',       name: 'Iron Platebody',     icon: '🛡️',  category: 'armor',        equipSlot: 'chest',   attack: 0, strength: 0, defense: 15, value: 500 },
  steel_chest:      { id: 'steel_chest',      name: 'Steel Platebody',    icon: '🛡️',  category: 'armor',        equipSlot: 'chest',   attack: 0, strength: 0, defense: 25, value: 1200 },
  mithril_chest:    { id: 'mithril_chest',    name: 'Mithril Platebody',  icon: '🛡️',  category: 'armor',        equipSlot: 'chest',   attack: 0, strength: 0, defense: 40, value: 3000 },
  adamantite_chest: { id: 'adamantite_chest', name: 'Adamantite Platebody', icon: '🛡️', category: 'armor',       equipSlot: 'chest',   attack: 0, strength: 0, defense: 60, value: 7500 },
  runite_chest:     { id: 'runite_chest',     name: 'Runite Platebody',   icon: '🛡️',  category: 'armor',        equipSlot: 'chest',   attack: 0, strength: 0, defense: 85, value: 20000 },

  // Legs
  bronze_legs:      { id: 'bronze_legs',      name: 'Bronze Platelegs',   icon: '🦺',  category: 'armor',        equipSlot: 'legs',    attack: 0, strength: 0, defense: 5,  value: 150 },
  iron_legs:        { id: 'iron_legs',        name: 'Iron Platelegs',     icon: '🦺',  category: 'armor',        equipSlot: 'legs',    attack: 0, strength: 0, defense: 10, value: 350 },
  steel_legs:       { id: 'steel_legs',       name: 'Steel Platelegs',    icon: '🦺',  category: 'armor',        equipSlot: 'legs',    attack: 0, strength: 0, defense: 17, value: 900 },
  mithril_legs:     { id: 'mithril_legs',     name: 'Mithril Platelegs',  icon: '🦺',  category: 'armor',        equipSlot: 'legs',    attack: 0, strength: 0, defense: 27, value: 2200 },
  adamantite_legs:  { id: 'adamantite_legs',  name: 'Adamantite Platelegs', icon: '🦺', category: 'armor',       equipSlot: 'legs',    attack: 0, strength: 0, defense: 40, value: 5500 },
  runite_legs:      { id: 'runite_legs',      name: 'Runite Platelegs',   icon: '🦺',  category: 'armor',        equipSlot: 'legs',    attack: 0, strength: 0, defense: 57, value: 15000 },

  // Amulets
  amulet_accuracy:  { id: 'amulet_accuracy',  name: 'Amulet of Accuracy', icon: '📿',  category: 'armor',        equipSlot: 'amulet',  attack: 4,  strength: 0,  defense: 0,  value: 500 },
  amulet_strength:  { id: 'amulet_strength',  name: 'Amulet of Strength', icon: '📿',  category: 'armor',        equipSlot: 'amulet',  attack: 0,  strength: 10, defense: 0,  value: 2000 },
  amulet_defence:   { id: 'amulet_defence',   name: 'Amulet of Defence',  icon: '📿',  category: 'armor',        equipSlot: 'amulet',  attack: 0,  strength: 0,  defense: 7,  value: 1000 },
  amulet_power:     { id: 'amulet_power',     name: 'Amulet of Power',    icon: '📿',  category: 'armor',        equipSlot: 'amulet',  attack: 6,  strength: 6,  defense: 6,  value: 5000 },
  amulet_fury:      { id: 'amulet_fury',      name: 'Amulet of Fury',     icon: '💎',  category: 'armor',        equipSlot: 'amulet',  attack: 15, strength: 15, defense: 15, value: 50000 },
};

// ============================================================
// SMELTING RECIPES
// ============================================================
const SMELTING_RECIPES = [
  { id: 'smelt_bronze',     name: 'Bronze Bar',     level: 1,  xp: 6.2,  interval: 2800, inputs: { copper_ore: 1, tin_ore: 1 },            output: 'bronze_bar' },
  { id: 'smelt_iron',       name: 'Iron Bar',       level: 15, xp: 12.5, interval: 2800, inputs: { iron_ore: 1 },                           output: 'iron_bar',  failChance: 0.5 },
  { id: 'smelt_steel',      name: 'Steel Bar',      level: 30, xp: 17.5, interval: 2800, inputs: { iron_ore: 1, coal: 2 },                  output: 'steel_bar' },
  { id: 'smelt_gold',       name: 'Gold Bar',       level: 40, xp: 22.5, interval: 2800, inputs: { gold_ore: 1 },                           output: 'gold_bar' },
  { id: 'smelt_mithril',    name: 'Mithril Bar',    level: 50, xp: 30,   interval: 2800, inputs: { mithril_ore: 1, coal: 4 },               output: 'mithril_bar' },
  { id: 'smelt_adamantite', name: 'Adamantite Bar', level: 70, xp: 37.5, interval: 2800, inputs: { adamantite_ore: 1, coal: 6 },            output: 'adamantite_bar' },
  { id: 'smelt_runite',     name: 'Runite Bar',     level: 85, xp: 50,   interval: 2800, inputs: { runite_ore: 1, coal: 8 },                output: 'runite_bar' },
];

// ============================================================
// SMITHING RECIPES
// ============================================================
const SMITHING_RECIPES = [
  // Bronze
  { id: 'smith_bronze_sword', name: 'Bronze Sword',         level: 4,  xp: 12.5, interval: 2800, inputs: { bronze_bar: 1 }, output: 'bronze_sword' },
  { id: 'smith_bronze_helm',  name: 'Bronze Helm',          level: 3,  xp: 12.5, interval: 2800, inputs: { bronze_bar: 1 }, output: 'bronze_helm' },
  { id: 'smith_bronze_chest', name: 'Bronze Platebody',     level: 6,  xp: 37.5, interval: 2800, inputs: { bronze_bar: 3 }, output: 'bronze_chest' },
  { id: 'smith_bronze_legs',  name: 'Bronze Platelegs',     level: 5,  xp: 25,   interval: 2800, inputs: { bronze_bar: 2 }, output: 'bronze_legs' },
  // Iron
  { id: 'smith_iron_sword',   name: 'Iron Sword',           level: 19, xp: 25,   interval: 2800, inputs: { iron_bar: 1 },   output: 'iron_sword' },
  { id: 'smith_iron_helm',    name: 'Iron Helm',            level: 18, xp: 25,   interval: 2800, inputs: { iron_bar: 1 },   output: 'iron_helm' },
  { id: 'smith_iron_chest',   name: 'Iron Platebody',       level: 21, xp: 75,   interval: 2800, inputs: { iron_bar: 3 },   output: 'iron_chest' },
  { id: 'smith_iron_legs',    name: 'Iron Platelegs',       level: 20, xp: 50,   interval: 2800, inputs: { iron_bar: 2 },   output: 'iron_legs' },
  // Steel
  { id: 'smith_steel_sword',  name: 'Steel Sword',          level: 34, xp: 37.5, interval: 2800, inputs: { steel_bar: 1 },  output: 'steel_sword' },
  { id: 'smith_steel_helm',   name: 'Steel Helm',           level: 33, xp: 37.5, interval: 2800, inputs: { steel_bar: 1 },  output: 'steel_helm' },
  { id: 'smith_steel_chest',  name: 'Steel Platebody',      level: 36, xp: 112.5,interval: 2800, inputs: { steel_bar: 3 },  output: 'steel_chest' },
  { id: 'smith_steel_legs',   name: 'Steel Platelegs',      level: 35, xp: 75,   interval: 2800, inputs: { steel_bar: 2 },  output: 'steel_legs' },
  // Mithril
  { id: 'smith_mithril_sword',name: 'Mithril Sword',        level: 54, xp: 50,   interval: 2800, inputs: { mithril_bar: 1 },output: 'mithril_sword' },
  { id: 'smith_mithril_helm', name: 'Mithril Helm',         level: 53, xp: 50,   interval: 2800, inputs: { mithril_bar: 1 },output: 'mithril_helm' },
  { id: 'smith_mithril_chest',name: 'Mithril Platebody',    level: 56, xp: 150,  interval: 2800, inputs: { mithril_bar: 3 },output: 'mithril_chest' },
  { id: 'smith_mithril_legs', name: 'Mithril Platelegs',    level: 55, xp: 100,  interval: 2800, inputs: { mithril_bar: 2 },output: 'mithril_legs' },
  // Adamantite
  { id: 'smith_addy_sword',   name: 'Adamantite Sword',     level: 74, xp: 62.5, interval: 2800, inputs: { adamantite_bar: 1 }, output: 'adamantite_sword' },
  { id: 'smith_addy_helm',    name: 'Adamantite Helm',      level: 73, xp: 62.5, interval: 2800, inputs: { adamantite_bar: 1 }, output: 'adamantite_helm' },
  { id: 'smith_addy_chest',   name: 'Adamantite Platebody', level: 76, xp: 187.5,interval: 2800, inputs: { adamantite_bar: 3 }, output: 'adamantite_chest' },
  { id: 'smith_addy_legs',    name: 'Adamantite Platelegs', level: 75, xp: 125,  interval: 2800, inputs: { adamantite_bar: 2 }, output: 'adamantite_legs' },
  // Runite
  { id: 'smith_runite_sword', name: 'Runite Sword',         level: 89, xp: 75,   interval: 2800, inputs: { runite_bar: 1 }, output: 'runite_sword' },
  { id: 'smith_runite_helm',  name: 'Runite Helm',          level: 88, xp: 75,   interval: 2800, inputs: { runite_bar: 1 }, output: 'runite_helm' },
  { id: 'smith_runite_chest', name: 'Runite Platebody',     level: 91, xp: 225,  interval: 2800, inputs: { runite_bar: 3 }, output: 'runite_chest' },
  { id: 'smith_runite_legs',  name: 'Runite Platelegs',     level: 90, xp: 150,  interval: 2800, inputs: { runite_bar: 2 }, output: 'runite_legs' },
];

// ============================================================
// SKILL DEFINITIONS
// ============================================================
const SKILLS = {
  woodcutting: {
    id: 'woodcutting', name: 'Woodcutting', icon: '🪓', color: '#4a7c59',
    actions: [
      { id: 'chop_log',       name: 'Normal Tree', level: 1,  xp: 25,   interval: 3000,  output: 'log',         outputQty: 1 },
      { id: 'chop_oak',       name: 'Oak Tree',    level: 15, xp: 37.5, interval: 4000,  output: 'oak_log',     outputQty: 1 },
      { id: 'chop_willow',    name: 'Willow Tree', level: 30, xp: 67.5, interval: 5000,  output: 'willow_log',  outputQty: 1 },
      { id: 'chop_teak',      name: 'Teak Tree',   level: 35, xp: 85,   interval: 5500,  output: 'teak_log',    outputQty: 1 },
      { id: 'chop_maple',     name: 'Maple Tree',  level: 45, xp: 100,  interval: 6000,  output: 'maple_log',   outputQty: 1 },
      { id: 'chop_mahogany',  name: 'Mahogany',    level: 50, xp: 125,  interval: 7000,  output: 'mahogany_log',outputQty: 1 },
      { id: 'chop_yew',       name: 'Yew Tree',    level: 60, xp: 175,  interval: 9000,  output: 'yew_log',     outputQty: 1 },
      { id: 'chop_magic',     name: 'Magic Tree',  level: 75, xp: 250,  interval: 13000, output: 'magic_log',   outputQty: 1 },
    ]
  },
  mining: {
    id: 'mining', name: 'Mining', icon: '⛏️', color: '#7a6244',
    actions: [
      { id: 'mine_copper',    name: 'Copper Rock',    level: 1,  xp: 17.5, interval: 3000,  output: 'copper_ore',     outputQty: 1 },
      { id: 'mine_tin',       name: 'Tin Rock',       level: 1,  xp: 17.5, interval: 3000,  output: 'tin_ore',        outputQty: 1 },
      { id: 'mine_iron',      name: 'Iron Rock',      level: 15, xp: 35,   interval: 4000,  output: 'iron_ore',       outputQty: 1 },
      { id: 'mine_coal',      name: 'Coal Rock',      level: 30, xp: 50,   interval: 5000,  output: 'coal',           outputQty: 1 },
      { id: 'mine_gold',      name: 'Gold Rock',      level: 40, xp: 65,   interval: 6000,  output: 'gold_ore',       outputQty: 1 },
      { id: 'mine_mithril',   name: 'Mithril Rock',   level: 55, xp: 80,   interval: 7000,  output: 'mithril_ore',    outputQty: 1 },
      { id: 'mine_adamantite',name: 'Adamantite Rock',level: 70, xp: 95,   interval: 9000,  output: 'adamantite_ore', outputQty: 1 },
      { id: 'mine_runite',    name: 'Runite Rock',    level: 85, xp: 125,  interval: 14000, output: 'runite_ore',     outputQty: 1 },
    ]
  },
  fishing: {
    id: 'fishing', name: 'Fishing', icon: '🎣', color: '#2a6fa8',
    actions: [
      { id: 'fish_shrimp',    name: 'Shrimp',     level: 1,  xp: 10,  interval: 3000, output: 'raw_shrimp',    outputQty: 1 },
      { id: 'fish_sardine',   name: 'Sardine',    level: 5,  xp: 20,  interval: 3500, output: 'raw_sardine',   outputQty: 1 },
      { id: 'fish_herring',   name: 'Herring',    level: 10, xp: 30,  interval: 4000, output: 'raw_herring',   outputQty: 1 },
      { id: 'fish_tuna',      name: 'Tuna',       level: 35, xp: 80,  interval: 5000, output: 'raw_tuna',      outputQty: 1 },
      { id: 'fish_lobster',   name: 'Lobster',    level: 40, xp: 90,  interval: 5500, output: 'raw_lobster',   outputQty: 1 },
      { id: 'fish_swordfish', name: 'Swordfish',  level: 50, xp: 100, interval: 6000, output: 'raw_swordfish', outputQty: 1 },
      { id: 'fish_shark',     name: 'Shark',      level: 76, xp: 110, interval: 7000, output: 'raw_shark',     outputQty: 1 },
    ]
  },
  cooking: {
    id: 'cooking', name: 'Cooking', icon: '🍳', color: '#c0620f',
    actions: [
      { id: 'cook_shrimp',    name: 'Cook Shrimp',    level: 1,  xp: 30,  interval: 2500, input: 'raw_shrimp',    output: 'shrimp',    burnChance: 0.30 },
      { id: 'cook_sardine',   name: 'Cook Sardine',   level: 1,  xp: 40,  interval: 2500, input: 'raw_sardine',   output: 'sardine',   burnChance: 0.25 },
      { id: 'cook_herring',   name: 'Cook Herring',   level: 5,  xp: 50,  interval: 2500, input: 'raw_herring',   output: 'herring',   burnChance: 0.20 },
      { id: 'cook_tuna',      name: 'Cook Tuna',      level: 30, xp: 100, interval: 2500, input: 'raw_tuna',      output: 'tuna',      burnChance: 0.15 },
      { id: 'cook_lobster',   name: 'Cook Lobster',   level: 40, xp: 120, interval: 2500, input: 'raw_lobster',   output: 'lobster',   burnChance: 0.10 },
      { id: 'cook_swordfish', name: 'Cook Swordfish', level: 45, xp: 140, interval: 2500, input: 'raw_swordfish', output: 'swordfish', burnChance: 0.08 },
      { id: 'cook_shark',     name: 'Cook Shark',     level: 80, xp: 210, interval: 2500, input: 'raw_shark',     output: 'shark',     burnChance: 0.05 },
    ]
  },
  smithing: {
    id: 'smithing', name: 'Smithing', icon: '⚒️', color: '#8b6914',
    smeltingRecipes: SMELTING_RECIPES,
    smithingRecipes: SMITHING_RECIPES,
  },
  thieving: {
    id: 'thieving', name: 'Thieving', icon: '🗝️', color: '#5c2d91',
    actions: [
      { id: 'steal_man',     name: 'Man',     level: 1,  xp: 8,   interval: 3000, gold: [1,   5],   failChance: 0.30 },
      { id: 'steal_woman',   name: 'Woman',   level: 5,  xp: 16,  interval: 3000, gold: [2,   8],   failChance: 0.25 },
      { id: 'steal_farmer',  name: 'Farmer',  level: 10, xp: 33,  interval: 3000, gold: [5,   15],  failChance: 0.20 },
      { id: 'steal_guard',   name: 'Guard',   level: 25, xp: 79,  interval: 3000, gold: [15,  35],  failChance: 0.35 },
      { id: 'steal_knight',  name: 'Knight',  level: 40, xp: 137, interval: 3000, gold: [30,  80],  failChance: 0.40 },
      { id: 'steal_paladin', name: 'Paladin', level: 70, xp: 275, interval: 3000, gold: [80,  200], failChance: 0.45 },
      { id: 'steal_hero',    name: 'Hero',    level: 80, xp: 350, interval: 3000, gold: [200, 500], failChance: 0.50 },
    ]
  },
};

// ============================================================
// MONSTERS
// ============================================================
const MONSTERS = [
  {
    id: 'goblin', name: 'Goblin', icon: '👹',
    maxHp: 25, attack: 5, strength: 5, defense: 1,
    attackSpeed: 3000, maxHit: 3, combatLevel: 5,
    drops: [
      { item: 'gold_coin', min: 1,  max: 10,  chance: 1.0 },
      { item: 'bones',     min: 1,  max: 1,   chance: 1.0 },
      { item: 'bronze_sword', min: 1, max: 1, chance: 0.05 },
    ]
  },
  {
    id: 'imp', name: 'Imp', icon: '😈',
    maxHp: 30, attack: 10, strength: 10, defense: 3,
    attackSpeed: 2500, maxHit: 5, combatLevel: 10,
    drops: [
      { item: 'gold_coin', min: 5,  max: 25,  chance: 1.0 },
      { item: 'bones',     min: 1,  max: 1,   chance: 1.0 },
    ]
  },
  {
    id: 'cow', name: 'Cow', icon: '🐄',
    maxHp: 50, attack: 8, strength: 8, defense: 5,
    attackSpeed: 3500, maxHit: 3, combatLevel: 8,
    drops: [
      { item: 'gold_coin', min: 2,  max: 12,  chance: 0.5 },
      { item: 'big_bones', min: 1,  max: 1,   chance: 1.0 },
    ]
  },
  {
    id: 'spider', name: 'Giant Spider', icon: '🕷️',
    maxHp: 70, attack: 22, strength: 22, defense: 15,
    attackSpeed: 2500, maxHit: 8, combatLevel: 25,
    drops: [
      { item: 'gold_coin', min: 10, max: 50,  chance: 1.0 },
      { item: 'bones',     min: 1,  max: 1,   chance: 1.0 },
    ]
  },
  {
    id: 'guard', name: 'Guard', icon: '💂',
    maxHp: 100, attack: 40, strength: 40, defense: 30,
    attackSpeed: 3000, maxHit: 15, combatLevel: 40,
    drops: [
      { item: 'gold_coin', min: 30,  max: 120, chance: 1.0 },
      { item: 'bones',     min: 1,   max: 1,   chance: 1.0 },
      { item: 'iron_sword',min: 1,   max: 1,   chance: 0.05 },
      { item: 'iron_helm', min: 1,   max: 1,   chance: 0.03 },
    ]
  },
  {
    id: 'hobgoblin', name: 'Hobgoblin', icon: '👺',
    maxHp: 140, attack: 55, strength: 55, defense: 40,
    attackSpeed: 3000, maxHit: 22, combatLevel: 55,
    drops: [
      { item: 'gold_coin',  min: 50,  max: 200, chance: 1.0 },
      { item: 'bones',      min: 1,   max: 1,   chance: 1.0 },
      { item: 'steel_sword',min: 1,   max: 1,   chance: 0.04 },
      { item: 'steel_helm', min: 1,   max: 1,   chance: 0.03 },
    ]
  },
  {
    id: 'lesser_demon', name: 'Lesser Demon', icon: '😤',
    maxHp: 250, attack: 80, strength: 80, defense: 60,
    attackSpeed: 3000, maxHit: 35, combatLevel: 75,
    drops: [
      { item: 'gold_coin',    min: 100, max: 500,  chance: 1.0 },
      { item: 'bones',        min: 1,   max: 1,    chance: 1.0 },
      { item: 'mithril_sword',min: 1,   max: 1,    chance: 0.04 },
      { item: 'mithril_helm', min: 1,   max: 1,    chance: 0.03 },
    ]
  },
  {
    id: 'greater_demon', name: 'Greater Demon', icon: '👿',
    maxHp: 400, attack: 110, strength: 110, defense: 85,
    attackSpeed: 3000, maxHit: 55, combatLevel: 90,
    drops: [
      { item: 'gold_coin',       min: 300,  max: 1200, chance: 1.0 },
      { item: 'bones',           min: 1,    max: 1,    chance: 1.0 },
      { item: 'adamantite_sword',min: 1,    max: 1,    chance: 0.03 },
      { item: 'adamantite_helm', min: 1,    max: 1,    chance: 0.025 },
      { item: 'amulet_power',    min: 1,    max: 1,    chance: 0.01 },
    ]
  },
  {
    id: 'dragon', name: 'Dragon', icon: '🐉',
    maxHp: 700, attack: 150, strength: 150, defense: 120,
    attackSpeed: 3500, maxHit: 80, combatLevel: 105,
    drops: [
      { item: 'gold_coin',    min: 1000, max: 5000, chance: 1.0 },
      { item: 'dragon_bones', min: 1,    max: 1,    chance: 1.0 },
      { item: 'runite_sword', min: 1,    max: 1,    chance: 0.02 },
      { item: 'runite_helm',  min: 1,    max: 1,    chance: 0.015 },
      { item: 'runite_chest', min: 1,    max: 1,    chance: 0.01 },
      { item: 'dragon_sword', min: 1,    max: 1,    chance: 0.005 },
      { item: 'amulet_fury',  min: 1,    max: 1,    chance: 0.002 },
    ]
  },
];

// ============================================================
// SHOP ITEMS
// ============================================================
const SHOP_ITEMS = [
  { id: 'buy_amulet_accuracy', name: 'Amulet of Accuracy', gives: 'amulet_accuracy', cost: 500,   description: '+4 Attack bonus' },
  { id: 'buy_amulet_strength', name: 'Amulet of Strength', gives: 'amulet_strength', cost: 2000,  description: '+10 Strength bonus' },
  { id: 'buy_amulet_defence',  name: 'Amulet of Defence',  gives: 'amulet_defence',  cost: 1000,  description: '+7 Defence bonus' },
  { id: 'buy_amulet_power',    name: 'Amulet of Power',    gives: 'amulet_power',    cost: 5000,  description: '+6 to all combat' },
];
