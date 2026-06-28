// ============================================================
// UI MANAGER
// ============================================================
const UI = {
  currentPanel: 'overview',

  // ---- Init ----
  init() {
    document.querySelectorAll('[data-panel]').forEach(el => {
      el.addEventListener('click', () => this.switchPanel(el.dataset.panel));
    });
    document.getElementById('close-offline-modal')?.addEventListener('click', () => {
      document.getElementById('offline-modal')?.classList.add('hidden');
    });
  },

  // ---- Navigation ----
  switchPanel(panelId) {
    const validPanels = [
      'overview','woodcutting','mining','fishing',
      'cooking','smithing','thieving','combat','bank','equipment','shop','settings'
    ];
    if (!validPanels.includes(panelId)) return;

    this.currentPanel = panelId;

    document.querySelectorAll('[data-panel]').forEach(el => {
      el.classList.toggle('active', el.dataset.panel === panelId);
    });
    document.querySelectorAll('.panel').forEach(p => {
      p.classList.toggle('hidden', p.id !== `panel-${panelId}`);
    });

    this.render();
  },

  render() {
    this._updateHeader();
    this.renderCurrentPanel();
  },

  renderCurrentPanel() {
    switch (this.currentPanel) {
      case 'overview':    this._renderOverview();           break;
      case 'smithing':    this._renderSmithingPanel();      break;
      case 'combat':      this._renderCombatPanel();        break;
      case 'bank':        this._renderBank();               break;
      case 'equipment':   this._renderEquipment();          break;
      case 'shop':        this._renderShop();               break;
      case 'settings':    this._renderSettings();           break;
      default:
        if (SKILLS[this.currentPanel]) this._renderSkillPanel(this.currentPanel);
    }
  },

  // ---- Fast update (every tick) ----
  update() {
    this._updateHeader();

    const p = this.currentPanel;
    if (p === 'combat') {
      this._updateCombatBars();
    } else if (SKILLS[p] && p !== 'smithing') {
      this._updateProgressBars(p);
    } else if (p === 'smithing') {
      this._updateProgressBars('smithing');
    }
  },

  // ---- Header ----
  _updateHeader() {
    const totalLevel = GameEngine.getTotalLevel();
    const el = document.getElementById('total-level');
    if (el) el.textContent = totalLevel;

    const gold = GameState.bank.gold_coin || 0;
    const goldEl = document.getElementById('header-gold');
    if (goldEl) goldEl.textContent = gold >= 1e6 ? (gold/1e6).toFixed(1)+'M' : gold >= 1000 ? (gold/1000).toFixed(1)+'K' : gold.toLocaleString();

    const { playerHp, maxPlayerHp } = GameState.combat;
    const hpEl = document.getElementById('header-hp');
    if (hpEl) hpEl.textContent = `${Math.floor(playerHp)}/${maxPlayerHp}`;

    const hpBarEl = document.getElementById('header-hp-bar');
    if (hpBarEl && maxPlayerHp > 0) {
      hpBarEl.style.width = `${(playerHp / maxPlayerHp * 100).toFixed(1)}%`;
      hpBarEl.style.backgroundColor = playerHp / maxPlayerHp < 0.3 ? '#ef4444' : playerHp / maxPlayerHp < 0.6 ? '#f97316' : '#22c55e';
    }

    // Update sidebar skill levels
    for (const skillId of Object.keys(SKILLS)) {
      const el2 = document.getElementById(`nav-level-${skillId}`);
      if (el2) el2.textContent = GameEngine.getSkillLevel(skillId);
    }
  },

  // ---- Overview ----
  _renderOverview() {
    const panel = document.getElementById('panel-overview');
    if (!panel) return;

    const allSkills = [
      ...Object.values(SKILLS),
      { id: 'attack',    name: 'Attack',    icon: '⚔️' },
      { id: 'strength',  name: 'Strength',  icon: '💪' },
      { id: 'defence',   name: 'Defence',   icon: '🛡️' },
      { id: 'hitpoints', name: 'Hitpoints', icon: '❤️' },
    ];

    panel.innerHTML = `
      <div class="panel-header"><h2>🏰 Skills Overview</h2></div>
      <div class="skills-grid">
        ${allSkills.map(skill => this._skillCard(skill)).join('')}
      </div>
      <div class="overview-stats">
        <h3>Statistics</h3>
        <div class="stats-grid">
          <div class="stat-card"><div class="stat-val">${GameState.stats.monstersKilled.toLocaleString()}</div><div class="stat-label">Monsters Killed</div></div>
          <div class="stat-card"><div class="stat-val">${GameState.stats.itemsGathered.toLocaleString()}</div><div class="stat-label">Items Gathered</div></div>
          <div class="stat-card"><div class="stat-val">${GameState.stats.itemsCrafted.toLocaleString()}</div><div class="stat-label">Items Crafted</div></div>
          <div class="stat-card"><div class="stat-val">${(GameState.stats.totalXpGained).toLocaleString(undefined,{maximumFractionDigits:0})}</div><div class="stat-label">Total XP Gained</div></div>
          <div class="stat-card"><div class="stat-val">${GameState.stats.goldEarned.toLocaleString()}</div><div class="stat-label">Gold Earned</div></div>
          <div class="stat-card"><div class="stat-val">${GameEngine.getTotalLevel()}</div><div class="stat-label">Total Level</div></div>
        </div>
      </div>
    `;
  },

  _skillCard(skill) {
    const level = GameEngine.getSkillLevel(skill.id);
    const xp = GameState.skills[skill.id] || 0;
    const curXp = XP_TABLE[level - 1] || 0;
    const nextXp = level < 99 ? XP_TABLE[level] : XP_TABLE[98];
    const prog = level >= 99 ? 100 : ((xp - curXp) / (nextXp - curXp) * 100).toFixed(1);
    const clickable = SKILLS[skill.id] ? `onclick="UI.switchPanel('${skill.id}')" style="cursor:pointer"` : '';
    return `
      <div class="skill-card" ${clickable} title="${skill.name}">
        <div class="skill-card-icon">${skill.icon}</div>
        <div class="skill-card-body">
          <div class="skill-card-name">${skill.name}</div>
          <div class="skill-card-level">Level ${level}${level >= 99 ? ' <span class="max-badge">MAX</span>' : ''}</div>
          <div class="xp-bar-wrap"><div class="xp-bar-fill" style="width:${prog}%"></div></div>
        </div>
      </div>`;
  },

  // ---- Skill Panel (generic gathering / thieving / cooking) ----
  _renderSkillPanel(skillId) {
    const panel = document.getElementById(`panel-${skillId}`);
    if (!panel) return;
    const skill = SKILLS[skillId];

    const level = GameEngine.getSkillLevel(skillId);
    const xp = GameState.skills[skillId] || 0;
    const curXp = XP_TABLE[level - 1] || 0;
    const nextXp = level < 99 ? XP_TABLE[level] : XP_TABLE[98];
    const xpProg = level >= 99 ? 100 : ((xp - curXp) / (nextXp - curXp) * 100).toFixed(1);
    const xpToNext = level >= 99 ? 0 : Math.ceil(nextXp - xp);
    const activeAction = GameState.activeActions[skillId];

    panel.innerHTML = `
      <div class="panel-header">
        <div class="skill-title-row">
          <span class="skill-title-icon">${skill.icon}</span>
          <h2>${skill.name}</h2>
          <span class="skill-level-badge">Level ${level}</span>
        </div>
        <div class="xp-info-row">
          <div class="xp-bar-wrap wide"><div class="xp-bar-fill" id="xp-bar-${skillId}" style="width:${xpProg}%"></div></div>
          <span class="xp-text">${Math.floor(xp).toLocaleString()} XP${level < 99 ? ` · ${xpToNext.toLocaleString()} to next` : ' · MAX'}</span>
        </div>
      </div>

      ${activeAction ? `
        <div class="active-action-bar">
          <div class="active-action-info">
            <span class="active-dot"></span>
            <span>Currently: <b>${activeAction.name}</b></span>
          </div>
          <div class="action-bar-wrap">
            <div class="action-bar-fill" id="action-bar-${skillId}" style="width:0%"></div>
          </div>
          <button class="btn btn-stop" onclick="GameEngine.stopAction('${skillId}')">Stop</button>
        </div>
      ` : ''}

      <div class="actions-list">
        ${skill.actions.map(action => this._actionCard(skillId, action, activeAction)).join('')}
      </div>
    `;
  },

  _actionCard(skillId, action, activeAction) {
    const level = GameEngine.getSkillLevel(skillId);
    const locked = level < action.level;
    const isActive = activeAction?.id === action.id;

    let details = `<span>Lvl ${action.level}</span><span>${action.xp} XP</span><span>${(action.interval/1000).toFixed(1)}s</span>`;

    if (action.output && ITEMS[action.output]) {
      const qty = GameState.bank[action.output] || 0;
      details += `<span>${ITEMS[action.output].icon} ${qty.toLocaleString()}</span>`;
    }
    if (action.input && ITEMS[action.input]) {
      const qty = GameState.bank[action.input] || 0;
      details += `<span>${ITEMS[action.input].icon} ${qty.toLocaleString()} in bank</span>`;
    }
    if (action.gold) {
      const gold = GameState.bank.gold_coin || 0;
      details += `<span>🪙 ${action.gold[0]}-${action.gold[1]}</span><span>Fail: ${Math.round(action.failChance*100)}%</span>`;
    }

    return `
      <div class="action-card ${locked ? 'locked' : ''} ${isActive ? 'is-active' : ''}">
        <div class="action-icon">${action.output ? (ITEMS[action.output]?.icon || '?') : (action.input ? (ITEMS[action.input]?.icon || '?') : '🪙')}</div>
        <div class="action-body">
          <div class="action-name">${action.name}</div>
          <div class="action-details">${details}</div>
        </div>
        <div class="action-btn-wrap">
          ${locked
            ? `<div class="locked-req">Lvl ${action.level}</div>`
            : `<button class="btn ${isActive ? 'btn-active' : 'btn-primary'}"
                onclick="GameEngine.startAction('${skillId}', '${action.id}')"
                ${isActive ? 'disabled' : ''}>
                ${isActive ? '▶ Active' : 'Start'}
              </button>`
          }
        </div>
      </div>`;
  },

  // ---- Smithing Panel ----
  _renderSmithingPanel() {
    const panel = document.getElementById('panel-smithing');
    if (!panel) return;

    const skillId = 'smithing';
    const level = GameEngine.getSkillLevel(skillId);
    const xp = GameState.skills[skillId] || 0;
    const curXp = XP_TABLE[level - 1] || 0;
    const nextXp = level < 99 ? XP_TABLE[level] : XP_TABLE[98];
    const xpProg = level >= 99 ? 100 : ((xp - curXp) / (nextXp - curXp) * 100).toFixed(1);
    const xpToNext = level >= 99 ? 0 : Math.ceil(nextXp - xp);
    const activeAction = GameState.activeActions.smithing;

    const recipeCard = (recipe) => {
      const locked = level < recipe.level;
      const isActive = activeAction?.id === recipe.id;
      const inputHtml = Object.entries(recipe.inputs).map(([id, qty]) => {
        const have = GameState.bank[id] || 0;
        const ok = have >= qty;
        return `<span class="${ok ? 'has-mat' : 'no-mat'}">${ITEMS[id]?.icon || ''} ${qty}x ${ITEMS[id]?.name || id} <i>(${have})</i></span>`;
      }).join(' ');
      return `
        <div class="action-card ${locked ? 'locked' : ''} ${isActive ? 'is-active' : ''}">
          <div class="action-icon">${ITEMS[recipe.output]?.icon || '?'}</div>
          <div class="action-body">
            <div class="action-name">${recipe.name}</div>
            <div class="action-details">
              <span>Lvl ${recipe.level}</span><span>${recipe.xp} XP</span><span>${(recipe.interval/1000).toFixed(1)}s</span>
            </div>
            <div class="recipe-inputs">${inputHtml}</div>
          </div>
          <div class="action-btn-wrap">
            ${locked
              ? `<div class="locked-req">Lvl ${recipe.level}</div>`
              : `<button class="btn ${isActive ? 'btn-active' : 'btn-primary'}"
                  onclick="GameEngine.startAction('smithing','${recipe.id}')"
                  ${isActive ? 'disabled' : ''}>
                  ${isActive ? '▶ Active' : 'Start'}
                </button>`
            }
          </div>
        </div>`;
    };

    panel.innerHTML = `
      <div class="panel-header">
        <div class="skill-title-row">
          <span class="skill-title-icon">⚒️</span>
          <h2>Smithing</h2>
          <span class="skill-level-badge">Level ${level}</span>
        </div>
        <div class="xp-info-row">
          <div class="xp-bar-wrap wide"><div class="xp-bar-fill" id="xp-bar-smithing" style="width:${xpProg}%"></div></div>
          <span class="xp-text">${Math.floor(xp).toLocaleString()} XP${level < 99 ? ` · ${xpToNext.toLocaleString()} to next` : ' · MAX'}</span>
        </div>
      </div>

      ${activeAction ? `
        <div class="active-action-bar">
          <div class="active-action-info"><span class="active-dot"></span><span>Currently: <b>${activeAction.name}</b></span></div>
          <div class="action-bar-wrap"><div class="action-bar-fill" id="action-bar-smithing" style="width:0%"></div></div>
          <button class="btn btn-stop" onclick="GameEngine.stopAction('smithing')">Stop</button>
        </div>
      ` : ''}

      <div class="smithing-tabs" id="smithing-tabs">
        <button class="tab-btn active" onclick="UI._switchSmithingTab('smelting')">🔥 Smelting</button>
        <button class="tab-btn" onclick="UI._switchSmithingTab('smithing')">🔨 Smithing</button>
      </div>

      <div id="smithing-content-smelting" class="actions-list">
        ${SMELTING_RECIPES.map(recipeCard).join('')}
      </div>
      <div id="smithing-content-smithing" class="actions-list hidden">
        ${SMITHING_RECIPES.map(recipeCard).join('')}
      </div>
    `;
  },

  _switchSmithingTab(tab) {
    document.getElementById('smithing-content-smelting')?.classList.toggle('hidden', tab !== 'smelting');
    document.getElementById('smithing-content-smithing')?.classList.toggle('hidden', tab !== 'smithing');
    document.querySelectorAll('#smithing-tabs .tab-btn').forEach((btn, i) => {
      btn.classList.toggle('active', i === (tab === 'smelting' ? 0 : 1));
    });
  },

  // ---- Combat Panel ----
  _renderCombatPanel() {
    const panel = document.getElementById('panel-combat');
    if (!panel) return;

    const state = GameState.combat;
    const monster = state.currentMonsterId ? MONSTERS.find(m => m.id === state.currentMonsterId) : null;
    const eq = GameEngine.getEquipmentStats();
    const combatLevel = GameEngine.getCombatLevel();

    const foodItems = Object.entries(GameState.bank)
      .filter(([id, qty]) => qty > 0 && ITEMS[id]?.heals)
      .map(([id, qty]) => ({ id, qty, ...ITEMS[id] }));

    panel.innerHTML = `
      <div class="panel-header">
        <div class="skill-title-row">
          <span class="skill-title-icon">⚔️</span>
          <h2>Combat</h2>
          <span class="skill-level-badge">Combat Level ${combatLevel}</span>
        </div>
      </div>

      <div class="combat-layout">

        <!-- Left: combat stats + auto-eat -->
        <div class="combat-sidebar">
          <div class="combat-skills-block">
            <h3>Combat Skills</h3>
            ${['attack','strength','defence','hitpoints'].map(id => {
              const icons = { attack:'⚔️', strength:'💪', defence:'🛡️', hitpoints:'❤️' };
              const lvl = GameEngine.getSkillLevel(id);
              const xp2 = GameState.skills[id] || 0;
              const cur = XP_TABLE[lvl - 1] || 0;
              const nxt = lvl < 99 ? XP_TABLE[lvl] : XP_TABLE[98];
              const prog2 = lvl >= 99 ? 100 : ((xp2 - cur) / (nxt - cur) * 100).toFixed(1);
              return `
                <div class="combat-skill-row">
                  <span>${icons[id]} ${id.charAt(0).toUpperCase()+id.slice(1)}</span>
                  <span class="cs-level">Lv ${lvl}</span>
                  <div class="xp-bar-wrap"><div class="xp-bar-fill" style="width:${prog2}%"></div></div>
                </div>`;
            }).join('')}
          </div>

          <div class="equip-bonus-block">
            <h3>Equipment Bonuses</h3>
            <div class="equip-bonus-row">⚔️ Attack: <b>+${eq.attack}</b></div>
            <div class="equip-bonus-row">💪 Strength: <b>+${eq.strength}</b></div>
            <div class="equip-bonus-row">🛡️ Defence: <b>+${eq.defense}</b></div>
          </div>

          <div class="auto-eat-block">
            <h3>Auto-Eat</h3>
            <label class="toggle-label">
              <input type="checkbox" ${state.autoEat ? 'checked' : ''}
                onchange="GameState.combat.autoEat = this.checked"> Enable
            </label>
            <div class="ae-row">
              <label>Food:</label>
              <select onchange="GameState.combat.autoEatFood = this.value || null">
                <option value="">None</option>
                ${foodItems.map(f => `<option value="${f.id}" ${state.autoEatFood === f.id ? 'selected' : ''}>${f.name} (${f.qty}) +${f.heals}HP</option>`).join('')}
              </select>
            </div>
            <div class="ae-row">
              <label id="ae-thresh-label">Eat at: ${Math.round(state.autoEatThreshold*100)}% HP</label>
              <input type="range" min="10" max="90" value="${Math.round(state.autoEatThreshold*100)}"
                oninput="GameState.combat.autoEatThreshold=this.value/100; document.getElementById('ae-thresh-label').textContent='Eat at: '+this.value+'% HP'">
            </div>
          </div>

          ${foodItems.length > 0 ? `
            <div class="food-quick-eat">
              <h3>Quick Eat</h3>
              ${foodItems.slice(0,4).map(f => `
                <button class="btn btn-food" onclick="CombatEngine.eatFood('${f.id}')">
                  ${f.icon} ${f.name} (+${f.heals} HP) [${f.qty}]
                </button>`).join('')}
            </div>` : ''}
        </div>

        <!-- Center: arena -->
        <div class="combat-arena">
          ${state.active && monster ? `
            <div class="combatants">
              <div class="combatant-card player-card">
                <div class="comb-name">You</div>
                <div class="comb-icon">🧙</div>
                <div class="hp-bar-wrap">
                  <div class="hp-bar-track">
                    <div class="hp-bar-fill player-hp" id="player-hp-bar"
                      style="width:${(state.playerHp/state.maxPlayerHp*100).toFixed(1)}%"></div>
                  </div>
                  <span class="hp-text" id="player-hp-text">${Math.floor(state.playerHp)}/${state.maxPlayerHp}</span>
                </div>
                <div class="atk-timer-label">Attack timer</div>
                <div class="atk-timer-track">
                  <div class="atk-timer-fill" id="player-atk-timer" style="width:0%"></div>
                </div>
              </div>

              <div class="vs-divider">VS</div>

              <div class="combatant-card monster-card">
                <div class="comb-name">${monster.name}</div>
                <div class="comb-icon">${monster.icon}</div>
                <div class="hp-bar-wrap">
                  <div class="hp-bar-track">
                    <div class="hp-bar-fill monster-hp" id="monster-hp-bar"
                      style="width:${(state.monsterHp/state.monsterMaxHp*100).toFixed(1)}%"></div>
                  </div>
                  <span class="hp-text" id="monster-hp-text">${Math.floor(state.monsterHp)}/${state.monsterMaxHp}</span>
                </div>
                <div class="atk-timer-label">Attack timer</div>
                <div class="atk-timer-track">
                  <div class="atk-timer-fill monster-atk" id="monster-atk-timer" style="width:0%"></div>
                </div>
              </div>
            </div>

            <button class="btn btn-stop flee-btn" onclick="CombatEngine.stopCombat()">🏃 Flee</button>

            <div class="combat-log" id="combat-log">
              ${state.log.slice(0,15).map(e => `<div class="log-entry log-${e.type}">${e.message}</div>`).join('')}
            </div>
          ` : `
            <div class="no-combat-msg">
              <div class="no-combat-icon">⚔️</div>
              <p>Select a monster to fight.</p>
            </div>
          `}
        </div>

        <!-- Right: monster list -->
        <div class="monster-list">
          <h3>Monsters</h3>
          ${MONSTERS.map(m => {
            const isCurrent = state.active && state.currentMonsterId === m.id;
            const dropIcons = m.drops.slice(0,4).map(d => ITEMS[d.item]?.icon || '?').join(' ');
            return `
              <div class="monster-card ${isCurrent ? 'monster-active' : ''}">
                <div class="monster-icon-big">${m.icon}</div>
                <div class="monster-info">
                  <div class="monster-name">${m.name} <span class="monster-lvl">Lv ${m.combatLevel}</span></div>
                  <div class="monster-stats">❤️ ${m.maxHp} · ⚔️ Atk ${m.attack} · 🛡️ Def ${m.defense} · 💥 Max ${m.maxHit}</div>
                  <div class="monster-drops">Drops: ${dropIcons}</div>
                </div>
                <button class="btn ${isCurrent ? 'btn-active' : 'btn-primary'} btn-sm"
                  onclick="CombatEngine.startCombat('${m.id}')">
                  ${isCurrent ? '⚔️ Fighting' : 'Fight'}
                </button>
              </div>`;
          }).join('')}
        </div>
      </div>
    `;
  },

  _updateCombatBars() {
    const state = GameState.combat;
    if (!state.active || !state.currentMonsterId) return;

    const monster = MONSTERS.find(m => m.id === state.currentMonsterId);
    if (!monster) return;

    const playerHpBar = document.getElementById('player-hp-bar');
    const playerHpText = document.getElementById('player-hp-text');
    const monsterHpBar = document.getElementById('monster-hp-bar');
    const monsterHpText = document.getElementById('monster-hp-text');
    const playerAtkTimer = document.getElementById('player-atk-timer');
    const monsterAtkTimer = document.getElementById('monster-atk-timer');
    const combatLog = document.getElementById('combat-log');

    if (playerHpBar) playerHpBar.style.width = `${(state.playerHp / state.maxPlayerHp * 100).toFixed(1)}%`;
    if (playerHpText) playerHpText.textContent = `${Math.floor(state.playerHp)}/${state.maxPlayerHp}`;
    if (monsterHpBar) monsterHpBar.style.width = `${(Math.max(0,state.monsterHp) / state.monsterMaxHp * 100).toFixed(1)}%`;
    if (monsterHpText) monsterHpText.textContent = `${Math.floor(Math.max(0,state.monsterHp))}/${state.monsterMaxHp}`;

    if (playerAtkTimer) {
      const pProg = Math.max(0, Math.min(1, (2400 - state.playerAttackTimer) / 2400));
      playerAtkTimer.style.width = `${(pProg * 100).toFixed(1)}%`;
    }
    if (monsterAtkTimer) {
      const mProg = Math.max(0, Math.min(1, (monster.attackSpeed - state.monsterAttackTimer) / monster.attackSpeed));
      monsterAtkTimer.style.width = `${(mProg * 100).toFixed(1)}%`;
    }

    if (combatLog) {
      combatLog.innerHTML = state.log.slice(0,15)
        .map(e => `<div class="log-entry log-${e.type}">${e.message}</div>`)
        .join('');
    }
  },

  // ---- Bank ----
  _renderBank() {
    const panel = document.getElementById('panel-bank');
    if (!panel) return;

    const catOrder = ['currency','cooked_fish','raw_fish','bars','ores','logs','weapon','armor','misc'];
    const items = Object.entries(GameState.bank)
      .filter(([id, qty]) => qty > 0 && ITEMS[id])
      .sort((a, b) => {
        const ci = catOrder.indexOf(ITEMS[a[0]].category);
        const cj = catOrder.indexOf(ITEMS[b[0]].category);
        return ci !== cj ? ci - cj : ITEMS[a[0]].name.localeCompare(ITEMS[b[0]].name);
      });

    const fmtQty = q => q >= 1e6 ? (q/1e6).toFixed(1)+'M' : q >= 1000 ? (q/1000).toFixed(1)+'K' : q.toString();

    panel.innerHTML = `
      <div class="panel-header">
        <h2>🏦 Bank</h2>
        <p class="subtext">${items.length} item type${items.length !== 1 ? 's' : ''} · 🪙 ${(GameState.bank.gold_coin || 0).toLocaleString()} gold</p>
      </div>
      ${items.length === 0
        ? '<div class="empty-state"><p>Your bank is empty. Go gather some resources!</p></div>'
        : `<div class="bank-grid">
            ${items.map(([itemId, qty]) => {
              const item = ITEMS[itemId];
              return `
                <div class="bank-item" title="${item.name}\nQty: ${qty.toLocaleString()}${item.value ? '\nSell: '+item.value+' each' : ''}${item.heals ? '\nHeals: '+item.heals+' HP' : ''}">
                  <div class="bi-icon">${item.icon}</div>
                  <div class="bi-qty">${fmtQty(qty)}</div>
                  <div class="bi-name">${item.name}</div>
                  <div class="bi-actions">
                    ${item.equipSlot ? `<button class="btn btn-xs" onclick="GameEngine.equipItem('${itemId}')">Equip</button>` : ''}
                    ${item.heals ? `<button class="btn btn-xs btn-heal" onclick="CombatEngine.eatFood('${itemId}')">Eat</button>` : ''}
                    ${item.value ? `
                      <button class="btn btn-xs btn-sell" onclick="GameEngine.sellItem('${itemId}',1)" title="Sell 1 for ${item.value}g">Sell</button>
                      ${qty > 1 ? `<button class="btn btn-xs btn-sell" onclick="GameEngine.sellAll('${itemId}')" title="Sell all for ${(item.value*qty).toLocaleString()}g">All</button>` : ''}
                    ` : ''}
                  </div>
                </div>`;
            }).join('')}
          </div>`
      }
    `;
  },

  // ---- Equipment ----
  _renderEquipment() {
    const panel = document.getElementById('panel-equipment');
    if (!panel) return;

    const eq = GameEngine.getEquipmentStats();
    const slots = [
      { key: 'helmet', label: 'Helmet',     icon: '⛑️' },
      { key: 'amulet', label: 'Amulet',     icon: '📿' },
      { key: 'weapon', label: 'Weapon',     icon: '⚔️' },
      { key: 'chest',  label: 'Platebody',  icon: '🛡️' },
      { key: 'legs',   label: 'Platelegs',  icon: '🦺' },
    ];

    panel.innerHTML = `
      <div class="panel-header"><h2>🗡️ Equipment</h2></div>
      <div class="equipment-layout">
        <div class="equip-slots">
          ${slots.map(({ key, label, icon }) => {
            const itemId = GameState.equipment[key];
            const item = itemId ? ITEMS[itemId] : null;
            return `
              <div class="equip-slot-card">
                <div class="equip-slot-label">${icon} ${label}</div>
                <div class="equip-slot-item ${item ? '' : 'empty'}">
                  ${item ? `
                    <span class="equip-item-icon">${item.icon}</span>
                    <span class="equip-item-name">${item.name}</span>
                    <button class="btn btn-xs btn-unequip" onclick="GameEngine.unequipItem('${key}')">Remove</button>
                  ` : '<span class="empty-text">Empty</span>'}
                </div>
              </div>`;
          }).join('')}
        </div>

        <div class="equip-stats">
          <h3>Total Bonuses</h3>
          <div class="equip-stat-row"><span>⚔️ Attack Bonus</span><span class="bonus-val">+${eq.attack}</span></div>
          <div class="equip-stat-row"><span>💪 Strength Bonus</span><span class="bonus-val">+${eq.strength}</span></div>
          <div class="equip-stat-row"><span>🛡️ Defence Bonus</span><span class="bonus-val">+${eq.defense}</span></div>
          <div class="equip-stat-row"><span>❤️ HP (from Hitpoints)</span><span class="bonus-val">${GameState.combat.maxPlayerHp}</span></div>

          <h3 style="margin-top:1.5rem">Max Hit Estimate</h3>
          <div class="max-hit-display">
            ${Math.max(1, Math.floor((GameEngine.getSkillLevel('strength') * 0.6 + eq.strength * 0.8) / 10) + 1)}
          </div>
        </div>
      </div>
    `;
  },

  // ---- Shop ----
  _renderShop() {
    const panel = document.getElementById('panel-shop');
    if (!panel) return;

    const gold = GameState.bank.gold_coin || 0;
    panel.innerHTML = `
      <div class="panel-header">
        <h2>🛒 Shop</h2>
        <p class="subtext">Your gold: 🪙 ${gold.toLocaleString()}</p>
      </div>
      <div class="shop-grid">
        ${SHOP_ITEMS.map(si => {
          const canAfford = gold >= si.cost;
          const item = ITEMS[si.gives];
          return `
            <div class="shop-card ${canAfford ? '' : 'cant-afford'}">
              <div class="shop-item-icon">${item?.icon || '?'}</div>
              <div class="shop-item-name">${si.name}</div>
              <div class="shop-item-desc">${si.description}</div>
              <div class="shop-item-cost">🪙 ${si.cost.toLocaleString()}</div>
              <button class="btn ${canAfford ? 'btn-primary' : 'btn-disabled'}"
                ${canAfford ? `onclick="GameEngine.buyItem('${si.id}')"` : 'disabled'}>
                ${canAfford ? 'Buy' : 'Need ' + si.cost.toLocaleString() + ' gold'}
              </button>
            </div>`;
        }).join('')}
      </div>
    `;
  },

  // ---- Settings ----
  _renderSettings() {
    const panel = document.getElementById('panel-settings');
    if (!panel) return;

    const saveTime = new Date(GameState.lastSave);
    panel.innerHTML = `
      <div class="panel-header"><h2>⚙️ Settings</h2></div>
      <div class="settings-list">
        <div class="settings-card">
          <h3>💾 Save Game</h3>
          <p>Auto-saves every 30 seconds. Last save: ${saveTime.toLocaleTimeString()}</p>
          <button class="btn btn-primary" onclick="GameEngine.save(); UI.notify('Game saved!','info')">Save Now</button>
        </div>
        <div class="settings-card">
          <h3>📤 Export Save</h3>
          <p>Copy your save data to clipboard as a backup string.</p>
          <button class="btn btn-secondary" onclick="GameEngine.exportSave()">Export to Clipboard</button>
        </div>
        <div class="settings-card">
          <h3>📥 Import Save</h3>
          <p>Paste a previously exported save string to restore progress.</p>
          <textarea id="import-input" placeholder="Paste save string here..." rows="3"></textarea>
          <button class="btn btn-secondary" onclick="GameEngine.importSave(document.getElementById('import-input').value)">Import Save</button>
        </div>
        <div class="settings-card danger">
          <h3>🗑️ Reset Game</h3>
          <p>Permanently delete all progress and start a fresh game.</p>
          <button class="btn btn-danger" onclick="GameEngine.reset()">Reset All Progress</button>
        </div>
      </div>
    `;
  },

  // ---- Progress bar updates ----
  _updateProgressBars(skillId) {
    const actionBar = document.getElementById(`action-bar-${skillId}`);
    if (actionBar) {
      actionBar.style.width = `${((GameState.actionProgress[skillId] || 0) * 100).toFixed(1)}%`;
    }

    const level = GameEngine.getSkillLevel(skillId);
    const xp = GameState.skills[skillId] || 0;
    const curXp = XP_TABLE[level - 1] || 0;
    const nextXp = level < 99 ? XP_TABLE[level] : XP_TABLE[98];
    const xpProg = level >= 99 ? 100 : ((xp - curXp) / (nextXp - curXp) * 100).toFixed(1);
    const xpBar = document.getElementById(`xp-bar-${skillId}`);
    if (xpBar) xpBar.style.width = `${xpProg}%`;
  },

  // ---- Notifications ----
  notify(message, type = 'info') {
    const container = document.getElementById('notifications');
    if (!container) return;

    const el = document.createElement('div');
    el.className = `notification notif-${type}`;
    el.textContent = message;
    container.appendChild(el);

    requestAnimationFrame(() => el.classList.add('notif-show'));
    setTimeout(() => el.classList.add('notif-hide'), 3000);
    setTimeout(() => el.remove(), 3500);
  },

  // ---- Offline modal ----
  showOfflineModal(timeStr, results) {
    const modal = document.getElementById('offline-modal');
    if (!modal) return;
    document.getElementById('offline-time').textContent = timeStr;
    document.getElementById('offline-results').innerHTML = results.map(r => `<li>${r}</li>`).join('');
    modal.classList.remove('hidden');
  },
};
