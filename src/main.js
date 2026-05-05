const config = {
  type: Phaser.AUTO,
  width: 700,
  height: 820,
  backgroundColor: '#000010',
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 0 }, debug: false }
  },
  scene: [TitleScene, GameScene, BossScene, GameOverScene, HighScoreScene]
};

window.GAME_HIGH_SCORES = JSON.parse(localStorage.getItem('galaxyShooterHS') || '[]');
 
const game = new Phaser.Game(config);