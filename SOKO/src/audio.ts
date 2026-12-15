import { Howl, Howler } from 'howler';

export type SfxName =
  | 'move'
  | 'push'
  | 'target'
  | 'undo'
  | 'click'
  | 'place'
  | 'eyedropper'
  | 'clear';

export class AudioManager {
  private bgm: Howl | null = null;
  private sfx: Partial<Record<SfxName, Howl>> = {};
  private muted = false;
  private unlocked = false;
  private initialized = false;

  public init(initialMuted: boolean): void {
    if (this.initialized) return;
    this.initialized = true;
    this.muted = initialMuted;
    Howler.mute(this.muted);

    this.bgm = new Howl({
      src: ['assets/audio/bgm_pop_warehouse.mp3'],
      loop: true,
      volume: 0.36,
      preload: true,
    });

    const sfxMap: Record<SfxName, [string, number]> = {
      move: ['assets/audio/sfx_move.wav', 0.42],
      push: ['assets/audio/sfx_push.wav', 0.55],
      target: ['assets/audio/sfx_target.wav', 0.62],
      undo: ['assets/audio/sfx_undo.wav', 0.48],
      click: ['assets/audio/sfx_click.wav', 0.45],
      place: ['assets/audio/sfx_place.wav', 0.35],
      eyedropper: ['assets/audio/sfx_eyedropper.wav', 0.5],
      clear: ['assets/audio/sfx_clear.wav', 0.68],
    };

    for (const [name, [src, volume]] of Object.entries(sfxMap) as [SfxName, [string, number]][]) {
      this.sfx[name] = new Howl({
        src: [src],
        volume,
        preload: true,
      });
    }
  }

  public unlockAndStartBgm(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    if (Howler.ctx && Howler.ctx.state === 'suspended') {
      Howler.ctx.resume().catch(() => {});
    }
    if (this.bgm && !this.bgm.playing()) {
      this.bgm.play();
    }
  }

  public play(name: SfxName): void {
    if (!this.unlocked) {
      this.unlockAndStartBgm();
    }
    if (this.muted) return;
    const sound = this.sfx[name];
    if (sound) {
      sound.play();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    Howler.mute(muted);
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlockAndStartBgm();
      this.play('click');
    }
    return this.muted;
  }
}
