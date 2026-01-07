import { Sprite } from "./Sprite";
import { SoundManager } from "./SoundManager";

export interface GameState {
  score: number;
  lives: number;
  isGameOver: boolean;
  finalScore: number;
}

export type StateCallback = (state: GameState) => void;

interface AssetManifestItem {
  name: string;
  src: string;
}

class Player {
  x: number;
  y: number;
  speed: number;
  sprite: Sprite;
  width: number;
  height: number;

  constructor(
    asset: HTMLImageElement | HTMLCanvasElement,
    canvasWidth: number,
    canvasHeight: number
  ) {
    this.x = canvasWidth / 2;
    this.y = canvasHeight - 100;
    this.speed = 6.5; // Optimized speed
    this.sprite = new Sprite({
      image: asset,
      width:
        asset instanceof HTMLImageElement ? asset.naturalWidth : asset.width,
      height:
        asset instanceof HTMLImageElement ? asset.naturalHeight : asset.height,
    });
    this.width = 16;
    this.height = 16;
  }

  update(
    keys: Record<string, boolean>,
    canvasWidth: number,
    canvasHeight: number
  ) {
    let dx = 0;
    let dy = 0;

    if (keys["ArrowLeft"]) dx -= 1;
    if (keys["ArrowRight"]) dx += 1;
    if (keys["ArrowUp"]) dy -= 1;
    if (keys["ArrowDown"]) dy += 1;

    // Normalize diagonal movement
    if (dx !== 0 || dy !== 0) {
      const length = Math.sqrt(dx * dx + dy * dy);
      dx /= length;
      dy /= length;
    }

    this.x += dx * this.speed;
    this.y += dy * this.speed;

    // Boundaries
    this.x = Math.max(30, Math.min(canvasWidth - 30, this.x));
    this.y = Math.max(30, Math.min(canvasHeight - 30, this.y));
  }

  draw(ctx: CanvasRenderingContext2D, keys: Record<string, boolean>) {
    let rotation = 0;
    if (keys["ArrowLeft"]) rotation = -0.1;
    if (keys["ArrowRight"]) rotation = 0.1;

    ctx.save();
    // Subtler glow for better performance and look
    ctx.shadowBlur = 10;
    ctx.shadowColor = "rgba(0, 240, 255, 0.4)";
    this.sprite.draw(ctx, this.x, this.y, rotation, 0.3);
    ctx.restore();
  }
}

class Bullet {
  x: number;
  y: number;
  speed: number;
  active: boolean;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.speed = 15; // Increased speed for snappier shooting
    this.active = true;
  }

  update() {
    this.y -= this.speed;
    if (this.y < 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "#00FFFF";
    // Reduced shadow blur for performance
    ctx.shadowBlur = 4;
    ctx.shadowColor = "#00FFFF";
    ctx.fillRect(this.x - 2, this.y, 4, 15);
    ctx.shadowBlur = 0;
  }
}

class Enemy {
  x: number;
  y: number;
  speed: number;
  active: boolean;
  sprite: Sprite;

  constructor(
    asset: HTMLImageElement | HTMLCanvasElement,
    canvasWidth: number,
    _canvasHeight: number,
    xOverride?: number
  ) {
    this.x = xOverride ?? Math.random() * (canvasWidth - 50) + 25;
    this.y = -50;
    this.speed = Math.random() * 3 + 3; // Increased speed range (3-6)
    this.active = true;

    const w =
      asset instanceof HTMLImageElement ? asset.naturalWidth : asset.width;
    const h =
      asset instanceof HTMLImageElement ? asset.naturalHeight : asset.height;

    const typeIndex = Math.floor(Math.random() * 3);
    const frameW = w / 3;

    this.sprite = new Sprite({
      image: asset,
      width: frameW,
      height: h,
      columns: 3,
      isLooping: false,
    });
    this.sprite.frameIndex = typeIndex;
  }

  update(canvasHeight: number) {
    this.y += this.speed;
    if (this.y > canvasHeight + 50) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    // Removed expensive glow from enemies to fix "red outline" and performance
    this.sprite.draw(ctx, this.x, this.y, 0, 0.3);
  }
}

class Particle {
  x: number;
  y: number;
  active: boolean;
  sprite: Sprite;

  constructor(
    x: number,
    y: number,
    asset: HTMLImageElement | HTMLCanvasElement
  ) {
    this.x = x;
    this.y = y;
    this.active = true;

    const w =
      asset instanceof HTMLImageElement ? asset.naturalWidth : asset.width;
    const h =
      asset instanceof HTMLImageElement ? asset.naturalHeight : asset.height;

    this.sprite = new Sprite({
      image: asset,
      width: w / 5,
      height: h,
      columns: 5,
      animationSpeed: 5,
      isLooping: false,
    });
  }

  update() {
    this.sprite.update();
    if (this.sprite.finished) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    this.sprite.draw(ctx, this.x, this.y, 0, 0.5);
    ctx.restore();
  }
}

export class GameEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  onStateChange: StateCallback;
  soundManager: SoundManager;

  // Game State
  score: number = 0;
  lives: number = 3;
  isGameOver: boolean = false;
  isPlaying: boolean = false;

  // Input
  keys: Record<string, boolean> = {};
  lastShotTime: number = 0;
  fireRate: number = 120; // Faster fire rate (was 150)

  // Assets
  assets: Record<string, HTMLImageElement | HTMLCanvasElement> = {};
  bgPattern: CanvasPattern | null = null; // Cache for background pattern

  // Entities
  player: Player | null = null;
  bullets: Bullet[] = [];
  enemies: Enemy[] = [];
  particles: Particle[] = [];

  lastEnemySpawn: number = 0;
  bgOffsetY: number = 0;
  animationId: number = 0;

  constructor(canvas: HTMLCanvasElement, onStateChange: StateCallback) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.onStateChange = onStateChange;
    this.soundManager = new SoundManager();

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  async init() {
    const manifest: AssetManifestItem[] = [
      { name: "player", src: "/assets/player.png" },
      { name: "enemies", src: "/assets/enemies.png" },
      { name: "background", src: "/assets/background.png" },
      { name: "explosion", src: "/assets/explosion.png" },
    ];

    try {
      await Promise.all(manifest.map((item) => this.loadAsset(item)));
      this.bindInput();
      this.drawInitial();
    } catch (e) {
      console.error("Failed to load assets", e);
    }
  }

  loadAsset(item: AssetManifestItem): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = item.src;
      img.onload = () => {
        // Post-process sprites to make black transparent
        if (item.name === "player" || item.name === "enemies") {
          this.assets[item.name] = this.removeBlackBackground(img);
        } else {
          this.assets[item.name] = img;
        }

        // Cache background pattern once loaded
        if (item.name === "background") {
          const ptrn = this.ctx.createPattern(img, "repeat");
          if (ptrn) this.bgPattern = ptrn;
        }

        resolve();
      };
      img.onerror = reject;
    });
  }

  removeBlackBackground(image: HTMLImageElement): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const threshold = 20;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // If pixel is close to black, make it transparent
      if (r < threshold && g < threshold && b < threshold) {
        data[i + 3] = 0;
      }
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }

  bindInput() {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
  }

  unbindInput() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
  }

  handleKeyDown(e: KeyboardEvent) {
    this.keys[e.code] = true;
    if (!this.isPlaying && !this.isGameOver && e.code === "Enter") {
      this.start();
    }
    if (this.isGameOver && e.code === "Enter") {
      this.start();
    }
    // Shooting is now handled in loop for rapid fire when holding space
  }

  handleKeyUp(e: KeyboardEvent) {
    this.keys[e.code] = false;
  }

  start() {
    this.score = 0;
    this.lives = 3;
    this.isGameOver = false;
    this.isPlaying = true;
    this.enemies = [];
    this.bullets = [];
    this.particles = [];
    this.player = new Player(
      this.assets["player"],
      this.canvas.width,
      this.canvas.height
    );

    this.emitState();
    this.soundManager.resume();
    this.loop(0);
  }

  stop() {
    this.isPlaying = false;
    cancelAnimationFrame(this.animationId);
  }

  fireBullet() {
    if (this.player) {
      this.bullets.push(new Bullet(this.player.x, this.player.y - 40));
      this.soundManager.playShoot();
    }
  }

  emitState() {
    this.onStateChange({
      score: this.score,
      lives: this.lives,
      isGameOver: this.isGameOver,
      finalScore: this.score,
    });
  }

  loop = (timestamp: number) => {
    if (!this.isPlaying) return;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Update Player & Input
    if (this.player) {
      this.player.update(this.keys, this.canvas.width, this.canvas.height);

      // Continuous Fire logic
      if (this.keys["Space"] && timestamp - this.lastShotTime > this.fireRate) {
        this.fireBullet();
        this.lastShotTime = timestamp;
      }
    }

    // Bullets
    this.bullets = this.bullets.filter((b) => b.active);
    this.bullets.forEach((b) => b.update());

    // Enemy Spawning with Overlap Check
    if (timestamp - this.lastEnemySpawn > 800) {
      // Spawning slightly faster too (1000 -> 800)
      let spawnX = Math.random() * (this.canvas.width - 50) + 25;
      let validSpawn = true;

      // Simple check against recent enemies to prevent complete overlap
      for (const enemy of this.enemies) {
        if (enemy.y < 100 && Math.abs(enemy.x - spawnX) < 50) {
          validSpawn = false;
          break;
        }
      }

      if (validSpawn) {
        this.enemies.push(
          new Enemy(
            this.assets["enemies"],
            this.canvas.width,
            this.canvas.height,
            spawnX
          )
        );
        this.lastEnemySpawn = timestamp;
      }
    }

    this.enemies = this.enemies.filter((e) => e.active);
    this.enemies.forEach((e) => e.update(this.canvas.height));

    this.particles = this.particles.filter((p) => p.active);
    this.particles.forEach((p) => p.update());

    this.checkCollisions();

    // Draw
    this.draw();

    if (!this.isGameOver) {
      this.animationId = requestAnimationFrame(this.loop);
    }
  };

  checkCollisions() {
    if (!this.player) return;

    this.enemies.forEach((enemy) => {
      if (!enemy.active) return;

      // Bullet vs Enemy
      this.bullets.forEach((bullet) => {
        if (!bullet.active) return;
        const dx = bullet.x - enemy.x;
        const dy = bullet.y - enemy.y;
        if (Math.sqrt(dx * dx + dy * dy) < 40) {
          // Slight increase in hit box
          bullet.active = false;
          enemy.active = false;
          this.score += 100;
          this.emitState();
          this.particles.push(
            new Particle(enemy.x, enemy.y, this.assets["explosion"])
          );
          this.soundManager.playExplosion();
        }
      });

      // Player vs Enemy
      const pdx = this.player!.x - enemy.x;
      const pdy = this.player!.y - enemy.y;
      if (this.isPlaying && Math.sqrt(pdx * pdx + pdy * pdy) < 40) {
        enemy.active = false;
        this.lives--;
        this.emitState();
        this.particles.push(
          new Particle(this.player!.x, this.player!.y, this.assets["explosion"])
        );
        this.soundManager.playExplosion();
        if (this.lives <= 0) {
          this.gameOver();
        }
      }
    });
  }

  gameOver() {
    this.isPlaying = false;
    this.isGameOver = true;
    this.soundManager.playGameOver();
    this.emitState();
  }

  draw() {
    // Background (using cached pattern)
    // Faster background scroll relative to game speed feeling
    this.bgOffsetY += 1.5;

    if (this.bgPattern && this.assets["background"]) {
      const bgHeight = (this.assets["background"] as any).height;
      this.ctx.fillStyle = this.bgPattern;
      this.ctx.save();
      this.ctx.translate(0, this.bgOffsetY % bgHeight);
      this.ctx.fillRect(
        0,
        -bgHeight,
        this.canvas.width,
        this.canvas.height + bgHeight
      );
      this.ctx.restore();
    } else {
      this.ctx.fillStyle = "#050510";
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    if (this.player && !this.isGameOver) this.player.draw(this.ctx, this.keys);
    this.bullets.forEach((b) => b.draw(this.ctx));
    this.enemies.forEach((e) => e.draw(this.ctx));
    this.particles.forEach((p) => p.draw(this.ctx));
  }

  drawInitial() {
    this.draw();
  }

  cleanup() {
    this.stop();
    this.unbindInput();
  }
}
