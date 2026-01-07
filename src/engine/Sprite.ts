export interface SpriteConfig {
  image: CanvasImageSource;
  width: number;
  height: number;
  columns?: number;
  rows?: number;
  isLooping?: boolean;
  animationSpeed?: number;
}

export class Sprite {
  image: CanvasImageSource;
  width: number;
  height: number;
  columns: number;
  rows: number;
  isLooping: boolean;
  animationSpeed: number;
  frameIndex: number;
  tickCount: number;
  finished: boolean;

  constructor({
    image,
    width,
    height,
    columns = 1,
    rows = 1,
    isLooping = true,
    animationSpeed = 10,
  }: SpriteConfig) {
    this.image = image;
    this.width = width;
    this.height = height;
    this.columns = columns;
    this.rows = rows;
    this.isLooping = isLooping;
    this.animationSpeed = animationSpeed;

    this.frameIndex = 0;
    this.tickCount = 0;
    this.finished = false;
  }

  update() {
    if (this.columns > 1 || this.rows > 1) {
      this.tickCount++;
      if (this.tickCount > this.animationSpeed) {
        this.tickCount = 0;
        if (this.frameIndex < this.columns * this.rows - 1) {
          this.frameIndex++;
        } else if (this.isLooping) {
          this.frameIndex = 0;
        } else {
          this.finished = true;
        }
      }
    }
  }

  draw(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rotation: number = 0,
    scale: number = 1
  ) {
    const col = this.frameIndex % this.columns;
    const row = Math.floor(this.frameIndex / this.columns);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);

    ctx.drawImage(
      this.image,
      col * this.width,
      row * this.height,
      this.width,
      this.height,
      -this.width / 2,
      -this.height / 2,
      this.width,
      this.height
    );

    ctx.restore();
  }
}
