// 借用库的精确类型垫片：howler 不自带声明，这里只声明项目实际调用的最小 API。
declare module 'howler' {
  export interface HowlOptions {
    src: string[];
    loop?: boolean;
    volume?: number;
    preload?: boolean;
    pool?: number;
    html5?: boolean;
  }
  export class Howl {
    constructor(options: HowlOptions);
    play(id?: number): number;
    playing(id?: number): boolean;
    volume(volume?: number, id?: number): number | this;
    rate(rate?: number, id?: number): number | this;
    stereo(pan?: number, id?: number): number | this;
    stop(id?: number): this;
    unload(): void;
  }
  export const Howler: {
    autoUnlock: boolean;
    ctx?: AudioContext;
    mute(muted: boolean): void;
    volume(volume?: number): number;
  };
}
