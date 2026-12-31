export class PoppyRenderer {
  constructor(canvas: HTMLCanvasElement, text: string, theme: string);
  cache: Record<string, number>;
  resize(width: number, height: number, dpr: number): void;
  draw(progress: number, elapsed: number, reduced: boolean): void;
}
