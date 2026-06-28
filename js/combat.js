// ============================================================
// COMBAT ENGINE
// ============================================================
const CombatEngine = {

  startCombat(monsterId) {
    const monsterData = MONSTERS.find(m => m.id === monsterId);
    if (!monsterData) return;

    if (!GameState.combat.maxPlayerHp) GameEngine.updateMaxHp();
    if (GameState.combat.playerHp <= 0) GameState.combat.playerHp = GameState.combat.maxPlayerHp;

    const state = GameState.combat;
    state.active = true;
    state.currentMonsterId = monsterId;
    state.monsterHp = monsterData.maxHp;
    state.monsterMaxHp = monsterData.maxHp;
    state.playerAttackTimer = 2400;
    state.monsterAttackTimer = monsterData.attackSpeed;
    state.log = [];

    this._addLog(`You enter combat with a ${monsterData.name}!`, 'system');
    UI.renderCurrentPanel();
  },

  stopCombat() {
    GameState.combat.active = false;
    GameState.combat.currentMonsterId = null;
    UI.renderCurrentPanel();
  },

  tick(delta) {
    const state = GameState.combat;
    if (!state.active || !state.currentMonsterId) return;

    const monster = MONSTERS.find(m => m.id === state.currentMonsterId);
    if (!monster) return;

    // Player attack
    state.playerAttackTimer -= delta;
    if (state.playerAttackTimer <= 0) {
      this._playerAttack(monster);
      state.playerAttackTimer = 2400;
    }

    // Monster attack (only if still alive)
    if (state.monsterHp > 0) {
      state.monsterAttackTimer -= delta;
      if (state.monsterAttackTimer <= 0) {
        this._monsterAttack(monster);
        state.monsterAttackTimer = monster.attackSpeed;
      }
    }

    // Auto-eat
    if (state.autoEat && state.autoEatFood) {
      const threshold = state.maxPlayerHp * state.autoEatThreshold;
      if (state.playerHp < threshold && GameEngine.hasItem(state.autoEatFood, 1)) {
        this.eatFood(state.autoEatFood);
      }
    }

    // Monster death
    if (state.monsterHp <= 0) {
      this._onMonsterDeath(monster);
    }

    // Player death
    if (state.playerHp <= 0) {
      GameEngine.handlePlayerDeath();
    }
  },

  _playerAttack(monster) {
    const state = GameState.combat;
    const eq = GameEngine.getEquipmentStats();
    const atkLevel = GameEngine.getSkillLevel('attack');
    const strLevel = GameEngine.getSkillLevel('strength');

    const effectiveAtk = atkLevel + eq.attack;
    const hitChance = Math.min(0.95, 0.4 + effectiveAtk / (effectiveAtk + monster.defense + 1) * 0.55);

    if (Math.random() < hitChance) {
      const maxHit = Math.max(1, Math.floor((strLevel * 0.6 + eq.strength * 0.8) / 10) + 1);
      const dmg = Math.floor(Math.random() * maxHit) + 1;
      state.monsterHp = Math.max(0, state.monsterHp - dmg);
      this._addLog(`You hit <b>${monster.name}</b> for <span class="hit-player">${dmg}</span> damage.`, 'player-hit');
    } else {
      this._addLog(`You miss ${monster.name}.`, 'miss');
    }
  },

  _monsterAttack(monster) {
    const state = GameState.combat;
    const eq = GameEngine.getEquipmentStats();
    const defLevel = GameEngine.getSkillLevel('defence');

    const effectiveDef = defLevel + eq.defense;
    const hitChance = Math.min(0.9, 0.3 + monster.attack / (monster.attack + effectiveDef + 1) * 0.6);

    if (Math.random() < hitChance) {
      const dmg = Math.floor(Math.random() * monster.maxHit) + 1;
      state.playerHp = Math.max(0, state.playerHp - dmg);
      this._addLog(`${monster.name} hits you for <span class="hit-monster">${dmg}</span> damage.`, 'monster-hit');
    } else {
      this._addLog(`${monster.name} misses you.`, 'miss');
    }
  },

  _onMonsterDeath(monster) {
    const state = GameState.combat;

    // Grant XP
    const xpBase = monster.maxHp;
    GameEngine.giveXp('attack',    xpBase * 0.40);
    GameEngine.giveXp('strength',  xpBase * 0.40);
    GameEngine.giveXp('defence',   xpBase * 0.10);
    GameEngine.giveXp('hitpoints', xpBase * 0.133);

    // Drops
    const drops = [];
    for (const drop of monster.drops) {
      if (Math.random() < drop.chance) {
        const qty = Math.floor(Math.random() * (drop.max - drop.min + 1)) + drop.min;
        GameEngine.giveItem(drop.item, qty);
        drops.push(`${qty}x ${ITEMS[drop.item]?.name || drop.item}`);
        if (drop.item === 'gold_coin') GameState.stats.goldEarned += qty;
      }
    }

    GameState.stats.monstersKilled++;
    this._addLog(
      `<b>${monster.name}</b> dies! Loot: ${drops.length > 0 ? drops.join(', ') : 'nothing'}`,
      'kill'
    );

    // Restart combat with same monster
    state.monsterHp = monster.maxHp;
    state.monsterMaxHp = monster.maxHp;
    state.monsterAttackTimer = monster.attackSpeed;
    state.playerAttackTimer = 2400;
  },

  eatFood(itemId) {
    const item = ITEMS[itemId];
    if (!item?.heals) return;
    if (!GameEngine.hasItem(itemId, 1)) return;

    const state = GameState.combat;
    GameEngine.takeItem(itemId, 1);
    const healed = Math.min(item.heals, state.maxPlayerHp - state.playerHp);
    state.playerHp = Math.min(state.maxPlayerHp, state.playerHp + item.heals);
    this._addLog(`You eat a ${item.name} and heal ${healed} HP.`, 'heal');
  },

  _addLog(message, type) {
    const state = GameState.combat;
    state.log.unshift({ message, type, time: Date.now() });
    if (state.log.length > 60) state.log.pop();
  },
};
