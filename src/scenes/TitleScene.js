class TitleScene extends Phaser.Scene {
  constructor() { super({ key: 'TitleScene' }); }

  preload() {
    this.load.image('player', 'assets/images/Ships/ship_0000.png');
    this.load.image('enemy_grunt', 'assets/images/Ships/ship_0001.png');
    this.load.image('enemy_elite', 'assets/images/Ships/ship_0004.png');
    this.load.image('boss', 'assets/images/Ships/ship_0007.png');
    this.load.image('bullet', 'assets/images/Tiles/tile_0000.png');
    this.load.image('enemy_bullet', 'assets/images/Tiles/tile_0001.png');
    this.load.image('explosion', 'assets/images/Tiles/tile_0016.png');
    this.load.image('life_icon', 'assets/images/Ships/ship_0000.png');
    this.load.image('powerup', 'assets/images/Tiles/tile_0006.png');
  }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;

    // Starfield
    this.starLayers = [];
    const starCounts = [60, 35, 15];
    const starSpeeds = [0.4, 0.9, 1.8];
    const starSizes = [1, 2, 3];
    starCounts.forEach((count, layerIdx) => {
      const stars = [];
      for (let i = 0; i < count; i++) {
        const g = this.add.graphics();
        g.fillStyle(0xffffff, 0.4 + layerIdx * 0.2);
        g.fillRect(0, 0, starSizes[layerIdx], starSizes[layerIdx]);
        g.x = Phaser.Math.Between(0, W);
        g.y = Phaser.Math.Between(0, H);
        stars.push({ obj: g, speed: starSpeeds[layerIdx] });
      }
      this.starLayers.push(stars);
    });

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x000010, 0x000010, 0x001030, 0x001030, 1);
    bg.fillRect(0, 0, W, H);
    bg.setDepth(-1);

    // Attract enemies
    this.attractEnemies = [];
    this.time.addEvent({ delay: 1800, loop: true, callback: this.spawnAttractEnemy, callbackScope: this });

    // Title
    this.add.text(W / 2, 180, 'GALAXY', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '52px', color: '#44ddff',
      stroke: '#0044aa', strokeThickness: 8,
      shadow: { x: 0, y: 0, color: '#44ddff', blur: 30, fill: true }
    }).setOrigin(0.5);

    this.add.text(W / 2, 250, 'STRIKER', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '52px', color: '#ffe066',
      stroke: '#aa6600', strokeThickness: 8,
      shadow: { x: 0, y: 0, color: '#ffe066', blur: 30, fill: true }
    }).setOrigin(0.5);

    // Press start
    this.pressStart = this.add.text(W / 2, 370, 'PRESS  SPACE  TO  START', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '14px', color: '#ffffff'
    }).setOrigin(0.5);
    this.tweens.add({ targets: this.pressStart, alpha: 0, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Controls
    this.add.text(W / 2, 430,
      '← / → or A / D  :  MOVE\nSPACE           :  SHOOT\nDestroy all enemies to advance!',
      { fontFamily: '"Press Start 2P", monospace', fontSize: '9px', color: '#aaaacc', lineSpacing: 10, align: 'center' }
    ).setOrigin(0.5);

    // High score
    const scores = window.GAME_HIGH_SCORES;
    const topScore = scores.length > 0 ? scores[0].score : 0;
    this.add.text(W / 2, 560, `HIGH SCORE: ${String(topScore).padStart(6, '0')}`, {
      fontFamily: '"Press Start 2P", monospace', fontSize: '11px', color: '#ffe066'
    }).setOrigin(0.5);

    const hsText = this.add.text(W / 2, 600, '[ VIEW HIGH SCORES — H ]', {
      fontFamily: '"Press Start 2P", monospace', fontSize: '9px', color: '#6688ff'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    hsText.on('pointerover', () => hsText.setColor('#aabbff'));
    hsText.on('pointerout', () => hsText.setColor('#6688ff'));
    hsText.on('pointerdown', () => this.scene.start('HighScoreScene'));

    // Demo player
    this.demoPlayer = this.add.image(W / 2, H - 100, 'player').setScale(0.8);
    this.tweens.add({ targets: this.demoPlayer, x: W / 2 + 120, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Demo bullets
    this.time.addEvent({
      delay: 500, loop: true,
      callback: () => {
        const b = this.add.image(this.demoPlayer.x, this.demoPlayer.y - 30, 'bullet').setScale(0.7);
        this.tweens.add({ targets: b, y: -20, duration: 800, onComplete: () => b.destroy() });
      }
    });

    // Input
    this.keys = this.input.keyboard.addKeys({
      start: Phaser.Input.Keyboard.KeyCodes.SPACE,
      hs: Phaser.Input.Keyboard.KeyCodes.H
    });

    // Music
    if (this.cache.audio.exists('music') && !this.sound.get('music')) {
      this.sound.play('music', { loop: true, volume: 0.4 });
    }

    // Title slide-in
    this.children.list.slice(2, 4).forEach((t, i) => {
      t.y -= 300;
      this.tweens.add({ targets: t, y: t.y + 300, duration: 700, delay: i * 150, ease: 'Back.easeOut' });
    });
  }

  spawnAttractEnemy() {
    const W = this.scale.width;
    const key = Math.random() < 0.7 ? 'enemy_grunt' : 'enemy_elite';
    const e = this.add.image(Phaser.Math.Between(60, W - 60), -30, key).setScale(0.7);
    this.attractEnemies.push(e);
    this.tweens.add({
      targets: e,
      y: this.scale.height + 40,
      x: e.x + Phaser.Math.Between(-120, 120),
      duration: Phaser.Math.Between(2000, 3500),
      ease: 'Sine.easeInOut',
      onComplete: () => {
        const idx = this.attractEnemies.indexOf(e);
        if (idx > -1) this.attractEnemies.splice(idx, 1);
        e.destroy();
      }
    });
  }

  update() {
    this.starLayers.forEach(layer => {
      layer.forEach(s => { s.obj.y += s.speed; if (s.obj.y > this.scale.height) s.obj.y = -4; });
    });
    if (Phaser.Input.Keyboard.JustDown(this.keys.start)) {
      this.sound.stopAll();
      this.scene.start('GameScene', { level: 1, score: 0 });
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.hs)) {
      this.scene.start('HighScoreScene');
    }
  }
}