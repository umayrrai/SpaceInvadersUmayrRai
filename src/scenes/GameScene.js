class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  init(data) {
    this.currentLevel = data.level || 1;
    this.score = data.score || 0;
  }

  create() {
    this.W = this.scale.width;
    this.H = this.scale.height;
    this.createStarfield();
    this.createGroups();
    this.createPlayer();
    this.createHUD();
    this.createInput();
    this.init_game();
  }

  safePlay(key, config = {}) {
    if (this.cache.audio.exists(key)) this.sound.play(key, config);
  }

  // Init
  init_game() {
    this.lives = 3;
    this.isInvincible = false;
    this.playerActive = true;
    this.enemies = [];
    this.playerBullets = [];
    this.enemyBullets = [];

    if (this.enemyShootTimer) this.enemyShootTimer.remove();
    if (this.waveCheckTimer) this.waveCheckTimer.remove();

    this.player.setPosition(this.W / 2, this.H - 120);
    this.player.setActive(true).setVisible(true);

    this.gruntGroup.clear(true, true);
    this.eliteGroup.clear(true, true);
    this.playerBulletGroup.clear(true, true);
    this.enemyBulletGroup.clear(true, true);

    this.updateHUD();
    this.gameReady = false;
    this.showLevelBanner(() => this.spawnWave());
  }

  // Starfield
  createStarfield() {
    this.starLayers = [];
    const configs = [
      { count: 70, speed: 0.5, size: 1, alpha: 0.5 },
      { count: 35, speed: 1.1, size: 2, alpha: 0.7 },
      { count: 12, speed: 2.0, size: 3, alpha: 1.0 },
    ];
    configs.forEach(cfg => {
      const layer = [];
      for (let i = 0; i < cfg.count; i++) {
        const g = this.add.graphics();
        g.fillStyle(0xffffff, cfg.alpha);
        g.fillRect(0, 0, cfg.size, cfg.size);
        g.x = Phaser.Math.Between(0, this.W);
        g.y = Phaser.Math.Between(0, this.H);
        g.setDepth(-10);
        layer.push({ obj: g, speed: cfg.speed });
      }
      this.starLayers.push(layer);
    });
  }

  scrollStarfield() {
    this.starLayers.forEach(layer => {
      layer.forEach(s => { s.obj.y += s.speed; if (s.obj.y > this.H) s.obj.y = -4; });
    });
  }

  // Groups
  createGroups() {
    this.gruntGroup = this.physics.add.group();
    this.eliteGroup = this.physics.add.group();
    this.playerBulletGroup = this.physics.add.group();
    this.enemyBulletGroup = this.physics.add.group();
  }

  // Player
  createPlayer() {
    this.player = this.physics.add.image(this.W / 2, this.H - 120, 'player')
      .setScale(0.9).setCollideWorldBounds(true).setDepth(5);
    this.player.body.allowGravity = false;
  }

  movePlayer() {
    const speed = 320;
    this.player.setVelocityX(0);
    if (this.cursors.left.isDown || this.keys.A.isDown) this.player.setVelocityX(-speed);
    else if (this.cursors.right.isDown || this.keys.D.isDown) this.player.setVelocityX(speed);
    this.player.setVelocityY(0);
  }

  // Input
  createInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      A: Phaser.Input.Keyboard.KeyCodes.A,
      D: Phaser.Input.Keyboard.KeyCodes.D,
      SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE
    });
    this.lastShotTime = 0;
    this.shootCooldown = 220;
  }

  handleShoot() {
    if (!this.playerActive || !this.gameReady) return;
    const now = this.time.now;
    if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE) || this.keys.SPACE.isDown) {
      if (now - this.lastShotTime > this.shootCooldown) {
        this.firePlayerBullet();
        this.lastShotTime = now;
      }
    }
  }

  firePlayerBullet() {
    const b = this.playerBulletGroup.create(this.player.x, this.player.y - 30, 'bullet')
      .setScale(0.8).setDepth(4);
    b.body.allowGravity = false;
    b.setVelocityY(-600);
    this.playerBullets.push(b);
    this.safePlay('shoot', { volume: 0.3 });
  }

  // HUD
  createHUD() {
    const style = { fontFamily: '"Press Start 2P", monospace', fontSize: '11px', color: '#ffe066' };
    const labelStyle = { fontFamily: '"Press Start 2P", monospace', fontSize: '6px', color: '#6688ff' };

    const hudBg = this.add.graphics().setDepth(20);
    hudBg.fillStyle(0x000014, 0.85);
    hudBg.fillRect(0, 0, this.W, 46);
    hudBg.lineStyle(1, 0x1133ff, 0.5);
    hudBg.strokeRect(0, 0, this.W, 46);

    this.add.text(14, 8, 'SCORE', labelStyle).setDepth(21);
    this.scoreText = this.add.text(14, 20, '000000', style).setDepth(21);

    this.add.text(this.W / 2, 8, 'LEVEL', labelStyle).setOrigin(0.5, 0).setDepth(21);
    this.levelText = this.add.text(this.W / 2, 20, `0${this.currentLevel}`, style).setOrigin(0.5, 0).setDepth(21);

    this.add.text(this.W - 14, 8, 'LIVES', labelStyle).setOrigin(1, 0).setDepth(21);
    this.lifeIcons = [];
    for (let i = 0; i < 3; i++) {
      this.lifeIcons.push(this.add.image(this.W - 20 - i * 22, 30, 'life_icon').setScale(0.55).setDepth(21));
    }
  }

  updateHUD() {
    this.scoreText.setText(String(this.score).padStart(6, '0'));
    this.levelText.setText(`0${this.currentLevel}`);
    this.lifeIcons.forEach((icon, i) => icon.setVisible(i < this.lives));
  }

  // Wave spawning
  showLevelBanner(callback) {
    const banner = this.add.text(this.W / 2, this.H / 2, `LEVEL  ${this.currentLevel}`, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '28px', color: '#44ddff',
      stroke: '#002244', strokeThickness: 6
    }).setOrigin(0.5).setDepth(30);

    this.time.delayedCall(1800, () => {
      this.tweens.add({
        targets: banner, alpha: 0, duration: 400,
        onComplete: () => { banner.destroy(); callback(); this.gameReady = true; }
      });
    });
  }

  spawnWave() {
    const gruntCols = Math.min(4 + this.currentLevel, 8);
    const gruntRows = Math.min(2 + this.currentLevel, 4);
    const eliteCount = Math.min(1 + this.currentLevel, 4);
    const startX = 80;
    const colGap = (this.W - 160) / (gruntCols - 1 || 1);

    // Grunts
    for (let row = 0; row < gruntRows; row++) {
      for (let col = 0; col < gruntCols; col++) {
        const x = startX + col * colGap;
        const y = 80 + row * 48 + 50;
        const g = this.gruntGroup.create(x, -60, 'enemy_grunt').setScale(0.75).setDepth(3);
        g.body.allowGravity = false;
        g.enemyType = 'grunt';
        g.hp = 1;
        this.tweens.add({ targets: g, y, duration: 600, delay: (col + row * gruntCols) * 80, ease: 'Back.easeOut' });
        this.enemies.push(g);
      }
    }

    // Elites
    for (let i = 0; i < eliteCount; i++) {
      const x = 120 + i * ((this.W - 240) / Math.max(eliteCount - 1, 1));
      const e = this.eliteGroup.create(x, -80, 'enemy_elite').setScale(0.85).setDepth(3);
      e.body.allowGravity = false;
      e.enemyType = 'elite';
      e.hp = 3;
      this.tweens.add({ targets: e, y: 70, duration: 700, delay: 400 + i * 200, ease: 'Back.easeOut' });
      this.enemies.push(e);
    }

    // Sweep
    this.sweepDir = 1;
    this.sweepX = 0;
    this.sweepSpeed = 40 + this.currentLevel * 8;

    // Enemy shoot timer
    const shootInterval = Math.max(1800 - this.currentLevel * 200, 700);
    this.enemyShootTimer = this.time.addEvent({ delay: shootInterval, loop: true, callback: this.enemyShoot, callbackScope: this });

    // Elite dive timer
    this.time.addEvent({ delay: 3000, loop: true, callback: this.triggerEliteDive, callbackScope: this });
  }

  // Formation sweep
  updateFormationSweep(delta) {
    const activeEnemies = this.enemies.filter(e => e.active);
    if (activeEnemies.length === 0) return;

    const step = this.sweepSpeed * (delta / 1000);
    let minX = Infinity, maxX = -Infinity;
    activeEnemies.forEach(e => { minX = Math.min(minX, e.x); maxX = Math.max(maxX, e.x); });

    if (maxX + step > this.W - 40) {
      this.sweepDir = -1;
      activeEnemies.forEach(e => { if (!e.isDiving) e.y += 14; });
    } else if (minX - step < 40) {
      this.sweepDir = 1;
      activeEnemies.forEach(e => { if (!e.isDiving) e.y += 14; });
    }
    activeEnemies.forEach(e => { if (!e.isDiving) e.x += step * this.sweepDir; });
  }

  // Elite dive path
  triggerEliteDive() {
    const elites = this.enemies.filter(e => e.active && e.enemyType === 'elite' && !e.isDiving);
    if (elites.length === 0) return;
    const elite = Phaser.Utils.Array.GetRandom(elites);
    elite.isDiving = true;
    const startX = elite.x;
    const startY = elite.y;
    this.tweens.add({
      targets: elite,
      x: this.player.x + Phaser.Math.Between(-80, 80),
      y: this.H - 120,
      duration: 1400,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.tweens.add({
          targets: elite, x: startX, y: startY, duration: 1200, ease: 'Sine.easeInOut',
          onComplete: () => { if (elite.active) elite.isDiving = false; }
        });
      }
    });
  }

  // Enemy shooting
  enemyShoot() {
    const activeEnemies = this.enemies.filter(e => e.active);
    if (activeEnemies.length === 0) return;
    const shooter = Phaser.Utils.Array.GetRandom(activeEnemies);
    const b = this.enemyBulletGroup.create(shooter.x, shooter.y + 20, 'enemy_bullet').setScale(0.7).setDepth(4);
    b.body.allowGravity = false;

    if (shooter.enemyType === 'elite') {
      [-15, 0, 15].forEach(angle => {
        const spread = this.enemyBulletGroup.create(shooter.x, shooter.y + 20, 'enemy_bullet').setScale(0.7).setDepth(4);
        spread.body.allowGravity = false;
        const rad = Phaser.Math.DegToRad(90 + angle);
        spread.setVelocity(Math.cos(rad) * 220, Math.sin(rad) * 220);
        this.enemyBullets.push(spread);
      });
      b.destroy();
    } else {
      b.setVelocityY(260 + this.currentLevel * 20);
      this.enemyBullets.push(b);
    }
  }

  // Collisions
  checkCollisions() {
    for (let bi = this.playerBullets.length - 1; bi >= 0; bi--) {
      const bullet = this.playerBullets[bi];
      if (!bullet || !bullet.active) { this.playerBullets.splice(bi, 1); continue; }
      for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
        const enemy = this.enemies[ei];
        if (!enemy || !enemy.active) { this.enemies.splice(ei, 1); continue; }
        if (Phaser.Geom.Intersects.RectangleToRectangle(bullet.getBounds(), enemy.getBounds())) {
          bullet.destroy();
          this.playerBullets.splice(bi, 1);
          enemy.hp--;
          if (enemy.hp <= 0) {
            const pts = enemy.enemyType === 'elite' ? 300 : 100;
            this.score += pts;
            this.updateHUD();
            this.showFloatingScore(enemy.x, enemy.y, pts);
            this.explodeEnemy(enemy);
            this.enemies.splice(ei, 1);
          } else {
            this.tweens.add({ targets: enemy, alpha: 0.2, duration: 80, yoyo: true, repeat: 1 });
          }
          break;
        }
      }
    }

    if (!this.isInvincible && this.playerActive) {
      for (let bi = this.enemyBullets.length - 1; bi >= 0; bi--) {
        const bullet = this.enemyBullets[bi];
        if (!bullet || !bullet.active) { this.enemyBullets.splice(bi, 1); continue; }
        if (Phaser.Geom.Intersects.RectangleToRectangle(bullet.getBounds(), this.player.getBounds())) {
          bullet.destroy();
          this.enemyBullets.splice(bi, 1);
          this.playerHit();
          break;
        }
      }
    }

    if (!this.isInvincible && this.playerActive) {
      for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
        const enemy = this.enemies[ei];
        if (!enemy || !enemy.active) continue;
        if (enemy.y > this.H - 100) {
          this.playerHit();
          this.explodeEnemy(enemy);
          this.enemies.splice(ei, 1);
        }
      }
    }
  }

  // Player hit
  playerHit() {
    this.lives--;
    this.updateHUD();
    this.safePlay('hit', { volume: 0.5 });
    this.tweens.add({ targets: this.player, alpha: 0.1, duration: 80, yoyo: true, repeat: 5, onComplete: () => this.player.setAlpha(1) });
    this.isInvincible = true;
    this.time.delayedCall(1800, () => { this.isInvincible = false; });
    const flash = this.add.graphics().setDepth(50);
    flash.fillStyle(0xff0000, 0.25);
    flash.fillRect(0, 0, this.W, this.H);
    this.time.delayedCall(120, () => flash.destroy());
    if (this.lives <= 0) this.gameOver();
  }

  // Explosion
  explodeEnemy(enemy) {
    const flash = this.add.image(enemy.x, enemy.y, 'explosion').setScale(0.5).setDepth(10);
    this.tweens.add({ targets: flash, scaleX: 1.5, scaleY: 1.5, alpha: 0, duration: 300, onComplete: () => flash.destroy() });
    this.safePlay('explode', { volume: 0.4 });
    enemy.destroy();
  }

  showFloatingScore(x, y, pts) {
    const t = this.add.text(x, y, `+${pts}`, {
      fontFamily: '"Press Start 2P", monospace', fontSize: '10px',
      color: pts >= 300 ? '#ffe066' : '#88ffcc'
    }).setOrigin(0.5).setDepth(15);
    this.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 800, onComplete: () => t.destroy() });
  }

  // Wave clear
  checkWaveClear() {
    if (!this.gameReady) return;
    const activeEnemies = this.enemies.filter(e => e.active);
    if (activeEnemies.length > 0) return;

    if (this.enemyShootTimer) this.enemyShootTimer.remove();
    this.gameReady = false;

    this.playerBulletGroup.clear(true, true);
    this.enemyBulletGroup.clear(true, true);
    this.playerBullets = [];
    this.enemyBullets = [];

    this.score += 500 * this.currentLevel;
    this.updateHUD();

    const clearText = this.add.text(this.W / 2, this.H / 2, 'WAVE  CLEAR!', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '26px', color: '#ffe066',
      stroke: '#aa6600', strokeThickness: 5
    }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: clearText, scaleX: 1.15, scaleY: 1.15, yoyo: true, duration: 300, repeat: 2 });

    this.time.delayedCall(2200, () => {
      clearText.destroy();
      if (this.currentLevel >= 3) {
        this.scene.start('BossScene', { score: this.score });
      } else {
        this.currentLevel++;
        this.levelText.setText(`0${this.currentLevel}`);
        this.enemies = [];
        this.showLevelBanner(() => this.spawnWave());
      }
    });
  }

  // Game over
  gameOver() {
    this.playerActive = false;
    this.player.setVisible(false);
    if (this.enemyShootTimer) this.enemyShootTimer.remove();
    this.safePlay('explode', { volume: 0.6 });
    const ex = this.add.image(this.player.x, this.player.y, 'explosion').setScale(0.3).setDepth(20);
    this.tweens.add({
      targets: ex, scale: 3, alpha: 0, duration: 800,
      onComplete: () => { ex.destroy(); this.time.delayedCall(600, () => this.scene.start('GameOverScene', { score: this.score })); }
    });
  }

  // Bullet cleanup
  cleanupBullets() {
    for (let i = this.playerBullets.length - 1; i >= 0; i--) {
      const b = this.playerBullets[i];
      if (b && b.active && b.y < -20) { b.destroy(); this.playerBullets.splice(i, 1); }
    }
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      if (b && b.active && (b.y > this.H + 20 || b.x < -20 || b.x > this.W + 20)) { b.destroy(); this.enemyBullets.splice(i, 1); }
    }
  }

  update(time, delta) {
    if (!this.playerActive) return;
    this.scrollStarfield();
    this.movePlayer();
    this.handleShoot();
    this.updateFormationSweep(delta);
    this.checkCollisions();
    this.cleanupBullets();
    this.checkWaveClear();
  }
}