// ============================================================
// GAME STATE
// ============================================================
const GameState = {
  version: 2,

  skills: {
    woodcutting: 0,
    mining: 0,
    fishing: 0,
    cooking: 0,
    smithing: 0,
    thieving: 0,
    // Combat sub-skills
    attack: 0,
    strength: 0,
    defence: 0,
    hitpoints: 1154,  // start at level 10
  },

  bank: {},

  equipment: {
    weapon: null,
    helmet: null,
    chest: null,
    legs: null,
    amulet: null,
  },

  activeActions: {
    woodcutting: null,
    mining: null,
    fishing: null,
    cooking: null,
    smithing: null,
    thieving: null,
  },

  actionProgress: {
    woodcutting: 0,
    mining: 0,
    fishing: 0,
    cooking: 0,
    smithing: 0,
    thieving: 0,
  },

  actionTimers: {
    woodcutting: 0,
    mining: 0,
    fishing: 0,
    cooking: 0,
    smithing: 0,
    thieving: 0,
  },

  combat: {
    active: false,
    currentMonsterId: null,
    playerHp: 0,
    maxPlayerHp: 0,
    monsterHp: 0,
    monsterMaxHp: 0,
    playerAttackTimer: 2400,
    monsterAttackTimer: 0,
    autoEat: true,
    autoEatFood: null,
    autoEatThreshold: 0.5,
    log: [],
  },

  stats: {
    monstersKilled: 0,
    totalXpGained: 0,
    itemsCrafted: 0,
    itemsGathered: 0,
    goldEarned: 0,
  },

  lastSave: Date.now(),
  lastTick: Date.now(),
};

// ============================================================
// GAME ENGINE
// ============================================================
const GameEngine = {
  TICK_RATE: 100,
  _tickInterval: null,
  SKILL_IDS: ['woodcutting', 'mining', 'fishing', 'cooking', 'smithing', 'thieving'],

  init() {
    this.load();
    this._tickInterval = setInterval(() => this.tick(), this.TICK_RATE);

    const elapsed = Date.now() - GameState.lastTick;
    if (elapsed > 5000) {
      this.processOfflineProgress(elapsed);
    }
    GameState.lastTick = Date.now();

    UI.init();
    UI.render();
  },

  tick() {
    const now = Date.now();
    const delta = now - GameState.lastTick;
    GameState.lastTick = now;

    for (const skillId of this.SKILL_IDS) {
      if (GameState.activeActions[skillId]) {
        this._tickSkill(skillId, delta);
      }
    }

    if (GameState.combat.active) {
      CombatEngine.tick(delta);
    }

    if (now - GameState.lastSave > 30000) {
      this.save();
    }

    UI.update(delta);
  },

  _tickSkill(skillId, delta) {
    const action = GameState.activeActions[skillId];
    if (!action) return;

    const totalInterval = action.interval || 3000;
    GameState.actionTimers[skillId] -= delta;
    GameState.actionProgress[skillId] = Math.max(0, Math.min(1,
      1 - (GameState.actionTimers[skillId] / totalInterval)
    ));

    if (GameState.actionTimers[skillId] <= 0) {
      this._completeAction(skillId, action);
      GameState.actionTimers[skillId] = totalInterval;
      GameState.actionProgress[skillId] = 0;
    }
  },

  _completeAction(skillId, action) {
    const level = this.getSkillLevel(skillId);
    if (level < action.level) {
      this.stopAction(skillId);
      UI.notify(`Level ${action.level} ${skillId} required!`, 'error');
      return;
    }

    if (skillId === 'woodcutting' || skillId === 'mining' || skillId === 'fishing') {
      this.giveItem(action.output, action.outputQty || 1);
      this.giveXp(skillId, action.xp);
      GameState.stats.itemsGathered += action.outputQty || 1;

    } else if (skillId === 'cooking') {
      if (!this.hasItem(action.input, 1)) {
        this.stopAction(skillId);
        UI.notify(`Out of ${ITEMS[action.input]?.name || action.input}!`, 'warning');
        return;
      }
      this.takeItem(action.input, 1);
      const adjustedBurn = Math.max(0, action.burnChance - (level - action.level) * 0.01);
      if (Math.random() < adjustedBurn) {
        UI.notify(`You accidentally burn the ${ITEMS[action.output]?.name}.`, 'warning');
      } else {
        this.giveItem(action.output, 1);
        GameState.stats.itemsCrafted++;
      }
      this.giveXp(skillId, action.xp);

    } else if (skillId === 'smithing') {
      for (const [itemId, qty] of Object.entries(action.inputs)) {
        if (!this.hasItem(itemId, qty)) {
          this.stopAction(skillId);
          UI.notify(`Not enough ${ITEMS[itemId]?.name || itemId}!`, 'warning');
          return;
        }
      }
      for (const [itemId, qty] of Object.entries(action.inputs)) {
        this.takeItem(itemId, qty);
      }
      if (action.failChance) {
        const adjusted = Math.max(0, action.failChance - (level - action.level) * 0.02);
        if (Math.random() < adjusted) {
          UI.notify('You fail to smelt the iron ore.', 'warning');
          this.giveXp(skillId, action.xp * 0.25);
          return;
        }
      }
      this.giveItem(action.output, 1);
      this.giveXp(skillId, action.xp);
      GameState.stats.itemsCrafted++;

    } else if (skillId === 'thieving') {
      const adjusted = Math.max(0.05, action.failChance - (level - action.level) * 0.005);
      if (Math.random() < adjusted) {
        const dmg = Math.floor(Math.random() * 5) + 1;
        GameState.combat.playerHp = Math.max(0, GameState.combat.playerHp - dmg);
        UI.notify(`Caught stealing! You take ${dmg} damage.`, 'error');
        if (GameState.combat.playerHp <= 0) {
          this.handlePlayerDeath();
          return;
        }
      } else {
        const gold = Math.floor(Math.random() * (action.gold[1] - action.gold[0] + 1)) + action.gold[0];
        this.giveItem('gold_coin', gold);
        this.giveXp(skillId, action.xp);
        GameState.stats.goldEarned += gold;
      }
    }
  },

  // ---- Offline progress ----
  processOfflineProgress(elapsedMs) {
    const offlineMs = Math.min(elapsedMs, 8 * 3600 * 1000);
    if (offlineMs < 5000) return;

    const results = [];
    for (const skillId of this.SKILL_IDS) {
      const action = GameState.activeActions[skillId];
      if (!action) continue;
      const completions = Math.floor(offlineMs / (action.interval || 3000));
      if (completions === 0) continue;

      let done = 0;
      for (let i = 0; i < completions; i++) {
        if (this.getSkillLevel(skillId) < action.level) break;

        if (skillId === 'woodcutting' || skillId === 'mining' || skillId === 'fishing') {
          this.giveItem(action.output, action.outputQty || 1);
          this.giveXp(skillId, action.xp);
          GameState.stats.itemsGathered += (action.outputQty || 1);
          done++;
        } else if (skillId === 'cooking') {
          if (!this.hasItem(action.input, 1)) break;
          this.takeItem(action.input, 1);
          const burn = Math.max(0, action.burnChance - (this.getSkillLevel(skillId) - action.level) * 0.01);
          if (Math.random() >= burn) { this.giveItem(action.output, 1); GameState.stats.itemsCrafted++; }
          this.giveXp(skillId, action.xp);
          done++;
        } else if (skillId === 'smithing') {
          let ok = true;
          for (const [id, q] of Object.entries(action.inputs)) { if (!this.hasItem(id, q)) { ok = false; break; } }
          if (!ok) break;
          for (const [id, q] of Object.entries(action.inputs)) this.takeItem(id, q);
          this.giveItem(action.output, 1);
          this.giveXp(skillId, action.xp);
          GameState.stats.itemsCrafted++;
          done++;
        } else if (skillId === 'thieving') {
          const adj = Math.max(0.05, action.failChance - (this.getSkillLevel(skillId) - action.level) * 0.005);
          if (Math.random() >= adj) {
            const g = Math.floor(Math.random() * (action.gold[1] - action.gold[0] + 1)) + action.gold[0];
            this.giveItem('gold_coin', g);
            this.giveXp(skillId, action.xp);
            GameState.stats.goldEarned += g;
            done++;
          }
        }
      }
      if (done > 0) results.push(`${SKILLS[skillId].icon} ${SKILLS[skillId].name}: ${done} actions`);
    }

    if (results.length > 0) {
      const mins = Math.floor(offlineMs / 60000);
      const hrs = Math.floor(mins / 60);
      const timeStr = hrs > 0 ? `${hrs}h ${mins % 60}m` : `${mins}m`;
      setTimeout(() => UI.showOfflineModal(timeStr, results), 500);
    }
  },

  // ---- Action control ----
  startAction(skillId, actionId) {
    let action;
    if (skillId === 'smithing') {
      action = [...SMELTING_RECIPES, ...SMITHING_RECIPES].find(r => r.id === actionId);
    } else {
      action = SKILLS[skillId]?.actions.find(a => a.id === actionId);
    }
    if (!action) return;

    const level = this.getSkillLevel(skillId);
    if (level < action.level) {
      UI.notify(`You need level ${action.level} ${SKILLS[skillId].name} to do this.`, 'error');
      return;
    }

    GameState.activeActions[skillId] = action;
    GameState.actionTimers[skillId] = action.interval || 3000;
    GameState.actionProgress[skillId] = 0;
    UI.renderCurrentPanel();
    UI.notify(`Started: ${action.name}`, 'info');
  },

  stopAction(skillId) {
    GameState.activeActions[skillId] = null;
    GameState.actionTimers[skillId] = 0;
    GameState.actionProgress[skillId] = 0;
    UI.renderCurrentPanel();
  },

  // ---- Skill helpers ----
  getSkillLevel(skillId) {
    return getLevelFromXp(GameState.skills[skillId] || 0);
  },

  giveXp(skillId, amount) {
    const oldLevel = this.getSkillLevel(skillId);
    GameState.skills[skillId] = (GameState.skills[skillId] || 0) + amount;
    GameState.stats.totalXpGained += amount;
    const newLevel = this.getSkillLevel(skillId);
    if (newLevel > oldLevel) {
      const skillName = SKILLS[skillId]?.name || skillId.charAt(0).toUpperCase() + skillId.slice(1);
      UI.notify(`Level Up! ${skillName} is now level ${newLevel}!`, 'levelup');
      if (skillId === 'hitpoints') this.updateMaxHp();
    }
  },

  // ---- Item helpers ----
  giveItem(itemId, qty) {
    GameState.bank[itemId] = (GameState.bank[itemId] || 0) + qty;
  },

  takeItem(itemId, qty) {
    GameState.bank[itemId] = Math.max(0, (GameState.bank[itemId] || 0) - qty);
    if (GameState.bank[itemId] === 0) delete GameState.bank[itemId];
  },

  hasItem(itemId, qty) {
    return (GameState.bank[itemId] || 0) >= qty;
  },

  // ---- Equipment ----
  equipItem(itemId) {
    const item = ITEMS[itemId];
    if (!item || !item.equipSlot) return;
    if (!this.hasItem(itemId, 1)) return;

    const slot = item.equipSlot;
    if (GameState.equipment[slot]) {
      this.giveItem(GameState.equipment[slot], 1);
    }
    this.takeItem(itemId, 1);
    GameState.equipment[slot] = itemId;

    this.updateMaxHp();
    UI.notify(`Equipped: ${item.name}`, 'info');
    UI.render();
  },

  unequipItem(slot) {
    const itemId = GameState.equipment[slot];
    if (!itemId) return;
    this.giveItem(itemId, 1);
    GameState.equipment[slot] = null;
    this.updateMaxHp();
    UI.notify(`Unequipped: ${ITEMS[itemId].name}`, 'info');
    UI.render();
  },

  getEquipmentStats() {
    let attack = 0, strength = 0, defense = 0;
    for (const itemId of Object.values(GameState.equipment)) {
      if (itemId && ITEMS[itemId]) {
        attack   += ITEMS[itemId].attack   || 0;
        strength += ITEMS[itemId].strength || 0;
        defense  += ITEMS[itemId].defense  || 0;
      }
    }
    return { attack, strength, defense };
  },

  updateMaxHp() {
    const hpLevel = this.getSkillLevel('hitpoints');
    const max = hpLevel * 10;
    GameState.combat.maxPlayerHp = max;
    if (!GameState.combat.playerHp || GameState.combat.playerHp > max) {
      GameState.combat.playerHp = max;
    }
  },

  getCombatLevel() {
    const atk = this.getSkillLevel('attack');
    const str = this.getSkillLevel('strength');
    const def = this.getSkillLevel('defence');
    const hp  = this.getSkillLevel('hitpoints');
    return Math.floor(0.25 * (def + hp + Math.floor(str * 1.3) + Math.floor(atk * 1.3)));
  },

  // ---- Shop ----
  buyItem(shopId) {
    const shopItem = SHOP_ITEMS.find(s => s.id === shopId);
    if (!shopItem) return;
    if (!this.hasItem('gold_coin', shopItem.cost)) {
      UI.notify(`Not enough gold! Need ${shopItem.cost.toLocaleString()} coins.`, 'error');
      return;
    }
    this.takeItem('gold_coin', shopItem.cost);
    this.giveItem(shopItem.gives, 1);
    UI.notify(`Purchased: ${shopItem.name}`, 'info');
    UI.renderCurrentPanel();
  },

  sellItem(itemId, qty) {
    const item = ITEMS[itemId];
    if (!item?.value || !this.hasItem(itemId, qty)) return;
    this.takeItem(itemId, qty);
    const earned = item.value * qty;
    this.giveItem('gold_coin', earned);
    GameState.stats.goldEarned += earned;
    UI.notify(`Sold ${qty}x ${item.name} for ${earned.toLocaleString()} gold.`, 'info');
    UI.renderCurrentPanel();
  },

  sellAll(itemId) {
    const qty = GameState.bank[itemId] || 0;
    if (qty > 0) this.sellItem(itemId, qty);
  },

  // ---- Death ----
  handlePlayerDeath() {
    GameState.combat.active = false;
    GameState.combat.currentMonsterId = null;
    GameState.combat.playerHp = GameState.combat.maxPlayerHp;
    for (const skillId of this.SKILL_IDS) GameState.activeActions[skillId] = null;
    UI.notify('You have died and respawned at full health.', 'error');
    UI.renderCurrentPanel();
  },

  // ---- Persistence ----
  save() {
    GameState.lastSave = Date.now();
    try {
      localStorage.setItem('idleRPG_v2', JSON.stringify(GameState));
    } catch(e) {
      console.warn('Save failed:', e);
    }
  },

  load() {
    try {
      const raw = localStorage.getItem('idleRPG_v2');
      if (raw) {
        const saved = JSON.parse(raw);
        this._deepMerge(GameState, saved);
      }
    } catch(e) {
      console.warn('Load failed:', e);
    }
    if (!GameState.combat.maxPlayerHp) this.updateMaxHp();
    if (!GameState.combat.playerHp)    GameState.combat.playerHp = GameState.combat.maxPlayerHp;
  },

  _deepMerge(target, source) {
    for (const key of Object.keys(source)) {
      if (source[key] !== null && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        if (target[key] === null || typeof target[key] !== 'object') target[key] = {};
        this._deepMerge(target[key], source[key]);
      } else {
        target[key] = source[key];
      }
    }
  },

  reset() {
    if (!confirm('Reset all progress? This cannot be undone!')) return;
    localStorage.removeItem('idleRPG_v2');
    location.reload();
  },

  exportSave() {
    try {
      const b64 = btoa(JSON.stringify(GameState));
      navigator.clipboard.writeText(b64).then(() => {
        UI.notify('Save exported to clipboard!', 'info');
      }).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = b64;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        UI.notify('Save exported to clipboard!', 'info');
      });
    } catch(e) {
      UI.notify('Export failed.', 'error');
    }
  },

  importSave(str) {
    try {
      JSON.parse(atob(str.trim()));
      localStorage.setItem('idleRPG_v2', atob(str.trim()));
      location.reload();
    } catch(e) {
      UI.notify('Invalid save string!', 'error');
    }
  },

  getTotalLevel() {
    return Object.keys(GameState.skills).reduce((sum, id) => sum + this.getSkillLevel(id), 0);
  },
};
