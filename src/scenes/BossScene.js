class BossScene extends Phaser.Scene {
  constructor() { super({ key: 'BossScene' }); }

  init(data) { this.score = data.score || 0; }

  create() {
    this.W = this.scale.width;
    this.H = this.scale.height;

    this.createStarfield();
    this.createHUD();

    // Player
    this.player = this.physics.add.image(this.W / 2, this.H - 80, 'player')
      .setScale(0.9).setCollideWorldBounds(true).setDepth(5);
    this.player.body.allowGravity = false;
    this.lives = 3;
    this.playerBullets = [];
    this.enemyBullets = [];
    this.isInvincible = false;
    this.playerActive = true;
    this.lastShotTime = 0;

    // Boss
    this.bossMaxHP = 30;
    this.bossHP = this.bossMaxHP;
    this.bossPhase = 1;
    this.boss = this.physics.add.image(this.W / 2, 120, 'boss').setScale(1.4).setDepth(5);
    this.boss.body.allowGravity = false;

    // HP bar
    this.hpBarBg = this.add.graphics().setDepth(22);
    this.hpBarBg.fillStyle(0x330000, 1);
    this.hpBarBg.fillRect(60, 54, this.W - 120, 10);
    this.hpBarFill = this.add.graphics().setDepth(23);
    this.add.text(this.W / 2, 50, 'BOSS', {
      fontFamily: '"Press Start 2P", monospace', fontSize: '8px', color: '#ff4444'
    }).setOrigin(0.5).setDepth(22);
    this.drawHPBar();

    // Boss entrance
    this.boss.y = -100;
    this.tweens.add({ targets: this.boss, y: 120, duration: 1200, ease: 'Back.easeOut', onComplete: () => this.startBossPhase1() });

    // Groups
    this.minionGroup = this.physics.add.group();
    this.playerBulletGroup = this.physics.add.group();
    this.enemyBulletGroup = this.physics.add.group();
    this.minions = [];

    // Input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      A: Phaser.Input.Keyboard.KeyCodes.A,
      D: Phaser.Input.Keyboard.KeyCodes.D,
      SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE
    });

    // Music
    if (this.cache.audio.exists('boss_music')) {
      this.sound.stopAll();
      this.sound.play('boss_music', { loop: true, volume: 0.4 });
    }

    this.phase2Warned = false;
  }

  safePlay(key, config = {}) {
    if (this.cache.audio.exists(key)) this.sound.play(key, config);
  }

  // Phase 1
  startBossPhase1() {
    this.bossPatrolTween = this.tweens.add({
      targets: this.boss, x: this.W - 80, duration: 2000,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      onYoyo: () => this.boss.x = 80
    });
    this.bossShootTimer = this.time.addEvent({ delay: 1400, loop: true, callback: this.bossFireAimed, callbackScope: this });
  }

  bossFireAimed() {
    if (!this.boss.active) return;
    const angle = Phaser.Math.Angle.Between(this.boss.x, this.boss.y, this.player.x, this.player.y);
    const b = this.enemyBulletGroup.create(this.boss.x, this.boss.y + 50, 'enemy_bullet').setScale(0.9).setDepth(4);
    b.body.allowGravity = false;
    b.setVelocity(Math.cos(angle) * 240, Math.sin(angle) * 240);
    this.enemyBullets.push(b);
  }

  // Phase 2
  enterPhase2() {
    if (this.phase2Warned) return;
    this.phase2Warned = true;
    this.bossPhase = 2;
    if (this.bossPatrolTween) this.bossPatrolTween.stop();
    if (this.bossShootTimer) this.bossShootTimer.remove();

    const warn = this.add.text(this.W / 2, this.H / 2, '⚠  PHASE 2  ⚠', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '22px', color: '#ff2200', stroke: '#440000', strokeThickness: 5
    }).setOrigin(0.5).setDepth(40);
    this.tweens.add({
      targets: warn, alpha: 0, duration: 300, yoyo: true, repeat: 4,
      onComplete: () => { warn.destroy(); this.startBossPhase2(); }
    });
    this.boss.setTint(0xff4422);
  }

  startBossPhase2() {
    this.bossErraticMove();
    this.bossShootTimer = this.time.addEvent({ delay: 900, loop: true, callback: this.bossFireSpread, callbackScope: this });
    this.minionTimer = this.time.addEvent({ delay: 3000, loop: true, callback: this.spawnMinion, callbackScope: this });
  }

  bossErraticMove() {
    if (!this.boss.active) return;
    this.tweens.add({
      targets: this.boss,
      x: Phaser.Math.Between(80, this.W - 80),
      y: Phaser.Math.Between(80, 240),
      duration: Phaser.Math.Between(400, 800),
      ease: 'Quad.easeInOut',
      onComplete: () => this.bossErraticMove()
    });
  }

  bossFireSpread() {
    if (!this.boss.active) return;
    const baseAngle = Phaser.Math.Angle.Between(this.boss.x, this.boss.y, this.player.x, this.player.y);
    [-30, -15, 0, 15, 30].forEach(offset => {
      const rad = baseAngle + Phaser.Math.DegToRad(offset);
      const b = this.enemyBulletGroup.create(this.boss.x, this.boss.y + 50, 'enemy_bullet').setScale(0.8).setDepth(4);
      b.body.allowGravity = false;
      b.setVelocity(Math.cos(rad) * 260, Math.sin(rad) * 260);
      this.enemyBullets.push(b);
    });
  }

  spawnMinion() {
    const m = this.minionGroup.create(Phaser.Math.Between(60, this.W - 60), -40, 'enemy_grunt').setScale(0.7).setDepth(3);
    m.body.allowGravity = false;
    m.hp = 1;
    m.enemyType = 'grunt';
    this.tweens.add({ targets: m, y: 200, duration: 700, ease: 'Back.easeOut' });
    this.minions.push(m);
    this.time.delayedCall(900, () => {
      if (!m.active) return;
      const b = this.enemyBulletGroup.create(m.x, m.y + 20, 'enemy_bullet').setScale(0.7).setDepth(4);
      b.body.allowGravity = false;
      b.setVelocityY(250);
      this.enemyBullets.push(b);
    });
  }

  // HUD
  createHUD() {
    const hudBg = this.add.graphics().setDepth(20);
    hudBg.fillStyle(0x000014, 0.85);
    hudBg.fillRect(0, 0, this.W, 46);
    const s = { fontFamily: '"Press Start 2P", monospace', fontSize: '11px', color: '#ffe066' };
    const l = { fontFamily: '"Press Start 2P", monospace', fontSize: '6px', color: '#6688ff' };
    this.add.text(14, 8, 'SCORE', l).setDepth(21);
    this.scoreText = this.add.text(14, 20, String(this.score).padStart(6, '0'), s).setDepth(21);
    this.add.text(this.W - 14, 8, 'LIVES', l).setOrigin(1, 0).setDepth(21);
    this.lifeIcons = [];
    for (let i = 0; i < 3; i++) {
      this.lifeIcons.push(this.add.image(this.W - 20 - i * 22, 30, 'life_icon').setScale(0.55).setDepth(21));
    }
  }

  updateHUD() {
    this.scoreText.setText(String(this.score).padStart(6, '0'));
    this.lifeIcons.forEach((icon, i) => icon.setVisible(i < this.lives));
  }

  drawHPBar() {
    this.hpBarFill.clear();
    const pct = this.bossHP / this.bossMaxHP;
    const color = pct > 0.5 ? 0x44ff44 : pct > 0.25 ? 0xffaa00 : 0xff2200;
    this.hpBarFill.fillStyle(color, 1);
    this.hpBarFill.fillRect(60, 54, (this.W - 120) * pct, 10);
  }

  // Collisions
  checkCollisions() {
    for (let i = this.playerBullets.length - 1; i >= 0; i--) {
      const b = this.playerBullets[i];
      if (!b || !b.active) { this.playerBullets.splice(i, 1); continue; }

      if (Phaser.Geom.Intersects.RectangleToRectangle(b.getBounds(), this.boss.getBounds())) {
        b.destroy(); this.playerBullets.splice(i, 1);
        this.bossHP--; this.score += 30;
        this.updateHUD(); this.drawHPBar();
        this.tweens.add({ targets: this.boss, alpha: 0.3, duration: 60, yoyo: true });
        if (this.bossHP <= this.bossMaxHP / 2 && this.bossPhase === 1) this.enterPhase2();
        if (this.bossHP <= 0) { this.bossDefeated(); return; }
      }

      for (let mi = this.minions.length - 1; mi >= 0; mi--) {
        const m = this.minions[mi];
        if (!m || !m.active) { this.minions.splice(mi, 1); continue; }
        if (Phaser.Geom.Intersects.RectangleToRectangle(b.getBounds(), m.getBounds())) {
          b.destroy(); this.playerBullets.splice(i, 1);
          this.score += 150; this.updateHUD();
          m.destroy(); this.minions.splice(mi, 1);
          break;
        }
      }
    }

    if (!this.isInvincible && this.playerActive) {
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        if (!b || !b.active) { this.enemyBullets.splice(i, 1); continue; }
        if (Phaser.Geom.Intersects.RectangleToRectangle(b.getBounds(), this.player.getBounds())) {
          b.destroy(); this.enemyBullets.splice(i, 1);
          this.playerHit(); break;
        }
      }
    }
  }

  playerHit() {
    this.lives--;
    this.updateHUD();
    this.safePlay('hit', { volume: 0.5 });
    this.isInvincible = true;
    this.tweens.add({ targets: this.player, alpha: 0.1, duration: 80, yoyo: true, repeat: 5, onComplete: () => this.player.setAlpha(1) });
    this.time.delayedCall(1800, () => { this.isInvincible = false; });
    const flash = this.add.graphics().setDepth(50);
    flash.fillStyle(0xff0000, 0.25); flash.fillRect(0, 0, this.W, this.H);
    this.time.delayedCall(120, () => flash.destroy());
    if (this.lives <= 0) this.gameOver();
  }

  // Boss defeated
  bossDefeated() {
    if (this.bossShootTimer) this.bossShootTimer.remove();
    if (this.minionTimer) this.minionTimer.remove();
    this.sound.stopAll();
    this.safePlay('levelup', { volume: 0.6 });
    this.score += 5000;
    this.updateHUD();

    let blastCount = 0;
    this.time.addEvent({
      delay: 160, repeat: 10,
      callback: () => {
        const ex = this.add.image(
          this.boss.x + Phaser.Math.Between(-50, 50),
          this.boss.y + Phaser.Math.Between(-40, 40),
          'explosion'
        ).setScale(0.6).setDepth(20);
        this.tweens.add({ targets: ex, scale: 2, alpha: 0, duration: 350, onComplete: () => ex.destroy() });
        blastCount++;
        if (blastCount >= 10) {
          this.boss.destroy();
          this.time.delayedCall(800, () => this.scene.start('GameOverScene', { score: this.score, won: true }));
        }
      }
    });
  }

  gameOver() {
    this.playerActive = false;
    this.sound.stopAll();
    this.time.delayedCall(800, () => this.scene.start('GameOverScene', { score: this.score, won: false }));
  }

  // Starfield
  createStarfield() {
    this.starLayers = [];
    [[70, 0.5, 1, 0.5], [35, 1.1, 2, 0.7], [12, 2.0, 3, 1.0]].forEach(([count, speed, size, alpha]) => {
      const layer = [];
      for (let i = 0; i < count; i++) {
        const g = this.add.graphics();
        g.fillStyle(0xffffff, alpha); g.fillRect(0, 0, size, size);
        g.x = Phaser.Math.Between(0, this.W); g.y = Phaser.Math.Between(0, this.H);
        g.setDepth(-10);
        layer.push({ obj: g, speed });
      }
      this.starLayers.push(layer);
    });
  }

  update(time, delta) {
    this.starLayers.forEach(layer =>
      layer.forEach(s => { s.obj.y += s.speed; if (s.obj.y > this.H) s.obj.y = -4; })
    );

    if (!this.playerActive) return;

    this.player.setVelocityX(0); this.player.setVelocityY(0);
    if (this.cursors.left.isDown || this.keys.A.isDown) this.player.setVelocityX(-320);
    if (this.cursors.right.isDown || this.keys.D.isDown) this.player.setVelocityX(320);

    if (this.keys.SPACE.isDown && time - this.lastShotTime > 200) {
      const b = this.playerBulletGroup.create(this.player.x, this.player.y - 30, 'bullet').setScale(0.8).setDepth(4);
      b.body.allowGravity = false;
      b.setVelocityY(-600);
      this.playerBullets.push(b);
      this.safePlay('shoot', { volume: 0.3 });
      this.lastShotTime = time;
    }

    this.checkCollisions();

    this.playerBullets = this.playerBullets.filter(b => b && b.active && b.y > -30);
    this.enemyBullets = this.enemyBullets.filter(b => b && b.active && b.y < this.H + 30 && b.x > -30 && b.x < this.W + 30);
  }
}