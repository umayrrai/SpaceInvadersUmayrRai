class HighScoreScene extends Phaser.Scene {
  constructor() { super({ key: 'HighScoreScene' }); }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;

    // Starfield
    this.starLayers = [];
    [[60, 0.4, 1], [30, 0.9, 2]].forEach(([count, speed, size]) => {
      const layer = [];
      for (let i = 0; i < count; i++) {
        const g = this.add.graphics();
        g.fillStyle(0xffffff, 0.5); g.fillRect(0, 0, size, size);
        g.x = Phaser.Math.Between(0, W); g.y = Phaser.Math.Between(0, H);
        g.setDepth(-1);
        layer.push({ obj: g, speed });
      }
      this.starLayers.push(layer);
    });

    // Title
    this.add.text(W / 2, 60, 'HIGH  SCORES', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '22px', color: '#ffe066', stroke: '#885500', strokeThickness: 5
    }).setOrigin(0.5);

    // Headers
    this.add.text(W / 2 - 100, 120, 'RANK',  { fontFamily: '"Press Start 2P", monospace', fontSize: '9px', color: '#6688ff' }).setOrigin(0.5);
    this.add.text(W / 2,       120, 'NAME',  { fontFamily: '"Press Start 2P", monospace', fontSize: '9px', color: '#6688ff' }).setOrigin(0.5);
    this.add.text(W / 2 + 120, 120, 'SCORE', { fontFamily: '"Press Start 2P", monospace', fontSize: '9px', color: '#6688ff' }).setOrigin(0.5);

    // Score rows
    const scores = window.GAME_HIGH_SCORES;
    if (scores.length === 0) {
      this.add.text(W / 2, 300, 'NO SCORES YET!\nPlay a game first.', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '12px', color: '#aaaacc', align: 'center', lineSpacing: 12
      }).setOrigin(0.5);
    } else {
      scores.forEach((entry, i) => {
        const y   = 160 + i * 44;
        const col = i === 0 ? '#ffe066' : i === 1 ? '#dddddd' : i === 2 ? '#cc8844' : '#aaaacc';
        const rankT  = this.add.text(W / 2 - 100, y, `#${i + 1}`,                          { fontFamily: '"Press Start 2P", monospace', fontSize: '13px', color: col }).setOrigin(0.5).setAlpha(0);
        const nameT  = this.add.text(W / 2,       y, entry.name || 'AAA',                   { fontFamily: '"Press Start 2P", monospace', fontSize: '13px', color: col }).setOrigin(0.5).setAlpha(0);
        const scoreT = this.add.text(W / 2 + 120, y, String(entry.score).padStart(6, '0'), { fontFamily: '"Press Start 2P", monospace', fontSize: '13px', color: col }).setOrigin(0.5).setAlpha(0);
        this.tweens.add({ targets: [rankT, nameT, scoreT], alpha: 1, duration: 300, delay: i * 100 });
      });
    }

    // Clear button
    const clearBtn = this.add.text(W / 2, H - 130, '[ CLEAR SCORES ]', {
      fontFamily: '"Press Start 2P", monospace', fontSize: '9px', color: '#ff6666'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    clearBtn.on('pointerdown', () => {
      window.GAME_HIGH_SCORES = [];
      localStorage.removeItem('galaxyShooterHS');
      this.scene.restart();
    });

    // Back button
    const backBtn = this.add.text(W / 2, H - 80, '[ BACK TO TITLE ]', {
      fontFamily: '"Press Start 2P", monospace', fontSize: '12px', color: '#44ddff',
      backgroundColor: '#001133', padding: { x: 14, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerover', () => backBtn.setColor('#88eeff'));
    backBtn.on('pointerout',  () => backBtn.setColor('#44ddff'));
    backBtn.on('pointerdown', () => this.scene.start('TitleScene'));

    this.input.keyboard.once('keydown-ESC', () => this.scene.start('TitleScene'));
  }

  update() {
    this.starLayers.forEach(layer =>
      layer.forEach(s => { s.obj.y += s.speed; if (s.obj.y > this.scale.height) s.obj.y = -4; })
    );
  }
}