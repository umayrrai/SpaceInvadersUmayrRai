class GameOverScene extends Phaser.Scene {
  constructor() { super({ key: 'GameOverScene' }); }

  init(data) {
    this.finalScore = data.score || 0;
    this.won = data.won || false;
  }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;

    // Starfield
    this.starLayers = [];
    [[60, 0.4, 1], [30, 0.9, 2], [10, 1.8, 3]].forEach(([count, speed, size]) => {
      const layer = [];
      for (let i = 0; i < count; i++) {
        const g = this.add.graphics();
        g.fillStyle(0xffffff, 0.6); g.fillRect(0, 0, size, size);
        g.x = Phaser.Math.Between(0, W); g.y = Phaser.Math.Between(0, H);
        g.setDepth(-1);
        layer.push({ obj: g, speed });
      }
      this.starLayers.push(layer);
    });

    // Title
    const titleText = this.won ? 'VICTORY!' : 'GAME  OVER';
    const titleColor = this.won ? '#ffe066' : '#ff4444';
    this.add.text(W / 2, 160, titleText, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '36px', color: titleColor,
      stroke: '#000033', strokeThickness: 7,
      shadow: { x: 0, y: 0, color: titleColor, blur: 30, fill: true }
    }).setOrigin(0.5).setDepth(10);

    // Score
    this.add.text(W / 2, 260, `SCORE: ${String(this.finalScore).padStart(6, '0')}`, {
      fontFamily: '"Press Start 2P", monospace', fontSize: '18px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(10);

    // High score check
    const scores = window.GAME_HIGH_SCORES;
    const isNewHS = scores.length < 5 || this.finalScore > scores[scores.length - 1]?.score;
    if (isNewHS) {
      this.add.text(W / 2, 310, '★  NEW HIGH SCORE!  ★', {
        fontFamily: '"Press Start 2P", monospace', fontSize: '12px', color: '#ffe066'
      }).setOrigin(0.5).setDepth(10);
      this.saveScore('AAA', this.finalScore);
    }

    // Buttons
    const btnStyle = {
      fontFamily: '"Press Start 2P", monospace', fontSize: '13px', color: '#44ddff',
      backgroundColor: '#001133', padding: { x: 16, y: 10 }
    };

    const btnPlay = this.add.text(W / 2, 420, '[ PLAY AGAIN ]', btnStyle).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true });
    btnPlay.on('pointerover', () => btnPlay.setColor('#88eeff'));
    btnPlay.on('pointerout', () => btnPlay.setColor('#44ddff'));
    btnPlay.on('pointerdown', () => { this.sound.stopAll(); this.scene.start('GameScene', { level: 1, score: 0 }); });

    const btnTitle = this.add.text(W / 2, 490, '[ TITLE SCREEN ]', btnStyle).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true });
    btnTitle.on('pointerover', () => btnTitle.setColor('#88eeff'));
    btnTitle.on('pointerout', () => btnTitle.setColor('#44ddff'));
    btnTitle.on('pointerdown', () => { this.sound.stopAll(); this.scene.start('TitleScene'); });

    const btnHS = this.add.text(W / 2, 560, '[ HIGH SCORES ]', { ...btnStyle, color: '#ffe066' }).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true });
    btnHS.on('pointerover', () => btnHS.setColor('#ffee99'));
    btnHS.on('pointerout', () => btnHS.setColor('#ffe066'));
    btnHS.on('pointerdown', () => this.scene.start('HighScoreScene'));

    // Keyboard shortcuts
    this.input.keyboard.once('keydown-SPACE', () => { this.sound.stopAll(); this.scene.start('GameScene', { level: 1, score: 0 }); });
    this.input.keyboard.once('keydown-T', () => { this.sound.stopAll(); this.scene.start('TitleScene'); });
  }

  saveScore(name, score) {
    const scores = window.GAME_HIGH_SCORES;
    scores.push({ name, score });
    scores.sort((a, b) => b.score - a.score);
    if (scores.length > 10) scores.length = 10;
    window.GAME_HIGH_SCORES = scores;
    localStorage.setItem('galaxyShooterHS', JSON.stringify(scores));
  }

  update() {
    this.starLayers.forEach(layer =>
      layer.forEach(s => { s.obj.y += s.speed; if (s.obj.y > this.scale.height) s.obj.y = -4; })
    );
  }
}