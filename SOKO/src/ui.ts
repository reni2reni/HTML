import { CameraMode, EDIT_PART_ORDER, GridPos, PART_NAMES, PartType, StageData } from './types';
import { drawStageThumbnail } from './stages';

export interface UICallbacks {
  onStartGame: () => void;
  onOpenStageSelect: () => void;
  onOpenEditMode: (stageToEdit?: StageData) => void;
  onUndo: () => void;
  onRestart: () => void;
  onToggleCamera: () => void;
  onResetCamera: () => void;
  onToggleMute: () => void;
  onOpenMenu: () => void;
  onCloseMenu: () => void;
  onReturnToTitle: () => void;
  onSelectStage: (stage: StageData) => void;
  onRequestDeleteStage: (stage: StageData) => void;
  onConfirmDeleteStage: (stageId: string) => void;
  onNextStage: () => void;
  // Edit mode callbacks
  onSelectPart: (part: PartType) => void;
  onTestPlay: () => void;
  onReturnToEdit: () => void;
  onOpenSaveModal: () => void;
  onSaveStage: (name: string, overwriteExisting: boolean) => void;
  onNewBlankRoom: () => void;
  onOpenEditStageSelect: () => void;
  onSelectStageToEdit: (stage: StageData) => void;
  onOpenTextImportModal: () => void;
  onImportTextStage: (rawText: string) => { ok: boolean; reason?: string };
  onGetCurrentExportText: () => string;
}

export type ModalKind = 'none' | 'menu' | 'clear' | 'stages' | 'edit-stages' | 'save' | 'import' | 'confirm-delete';

const STAGES_PER_PAGE = 10;

export class UIManager {
  private readonly root: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly cb: UICallbacks;

  private toastTimer: number | null = null;
  private stageSelectPage = 0;
  private editStageSelectPage = 0;
  private modalKind: ModalKind = 'none';
  private gpFocusedEl: HTMLElement | null = null;

  // Persistent HUD sections
  private titleEl!: HTMLElement;
  private gameHudEl!: HTMLElement;
  private editHudEl!: HTMLElement;
  private modalLayerEl!: HTMLElement;

  // Dynamic HUD references
  private stageTitleEl!: HTMLElement;
  private movesStatEl!: HTMLElement;
  private boxesStatEl!: HTMLElement;
  private cameraBtnEl!: HTMLButtonElement;
  private muteBtnEl!: HTMLButtonElement;
  private titleMuteBtnEl!: HTMLButtonElement;
  private testBannerEl!: HTMLElement;
  private editStageTitleEl!: HTMLElement;
  private editStatsEl!: HTMLElement;
  private editCursorEl!: HTMLElement;
  private paletteButtons: Map<PartType, HTMLButtonElement> = new Map();

  constructor(root: HTMLElement, toastEl: HTMLElement, cb: UICallbacks) {
    this.root = root;
    this.toastEl = toastEl;
    this.cb = cb;
    this.buildBaseDom();
  }

  private buildBaseDom(): void {
    this.root.innerHTML = '';

    // 1. Title Screen
    this.titleEl = document.createElement('div');
    this.titleEl.id = 'title-screen';
    this.titleEl.innerHTML = `
      <div class="title-header">
        <div class="title-badge">3D パステル倉庫パズル</div>
        <h1 class="title-logo">ロボット倉庫パズル</h1>
        <p class="title-sub">荷物を押して指定の場所へ運ぼう！自作ステージも作れるよ</p>
      </div>
      <div class="title-actions">
        <button class="pop-btn btn-coral btn-lg" id="btn-title-start">ゲームスタート</button>
        <div class="title-row-btns">
          <button class="pop-btn btn-sky" id="btn-title-stages">ステージ選択</button>
          <button class="pop-btn btn-lavender" id="btn-title-edit">エディットモード</button>
        </div>
        <button class="pop-btn btn-cream btn-sm" id="btn-title-mute" style="width:auto;min-width:140px;">音声：オン</button>
      </div>
    `;
    this.root.appendChild(this.titleEl);

    this.titleEl.querySelector('#btn-title-start')!.addEventListener('click', () => this.cb.onStartGame());
    this.titleEl.querySelector('#btn-title-stages')!.addEventListener('click', () => this.cb.onOpenStageSelect());
    this.titleEl.querySelector('#btn-title-edit')!.addEventListener('click', () => this.cb.onOpenEditMode());
    this.titleMuteBtnEl = this.titleEl.querySelector('#btn-title-mute') as HTMLButtonElement;
    this.titleMuteBtnEl.addEventListener('click', () => this.cb.onToggleMute());

    // 2. Game HUD
    this.gameHudEl = document.createElement('div');
    this.gameHudEl.id = 'game-hud';
    this.gameHudEl.className = 'hidden';
    this.gameHudEl.innerHTML = `
      <div class="hud-top">
        <div class="hud-pill">
          <span class="hud-stage-title" id="hud-stage-title">ステージ 1</span>
          <span class="hud-stat" id="hud-moves">手数：0</span>
          <span class="hud-stat" id="hud-boxes">荷物：0 / 0</span>
        </div>
        <div class="hud-controls-row">
          <button class="pop-btn btn-yellow btn-sm" id="btn-hud-undo" title="ひとつ戻る (Z / B)">ひとつ戻る</button>
          <button class="pop-btn btn-cream btn-sm" id="btn-hud-restart" title="やり直し (R / Y)">やり直し</button>
          <button class="pop-btn btn-sky btn-sm" id="btn-hud-cam" title="カメラ切替 (L / LB)">見下ろし</button>
          <button class="pop-btn btn-cream btn-sm" id="btn-hud-mute">音声オン</button>
          <button class="pop-btn btn-lavender btn-sm" id="btn-hud-menu" title="メニュー (M / A / Start)">メニュー</button>
        </div>
      </div>
      <div class="test-banner hidden" id="hud-test-banner">
        <span>テストプレイ中</span>
        <button class="pop-btn btn-coral btn-sm" id="btn-return-edit">エディットに戻る (X)</button>
      </div>
      <div class="hud-bottom-hint">移動：矢印/WASD/左スティック ・ 視点：ドラッグ/右スティック ・ 拡大：ホイール/LT・RT ・ 戻る：Z/B ・ カメラ：L/LB ・ メニュー：M/A</div>
    `;
    this.root.appendChild(this.gameHudEl);

    this.stageTitleEl = this.gameHudEl.querySelector('#hud-stage-title')!;
    this.movesStatEl = this.gameHudEl.querySelector('#hud-moves')!;
    this.boxesStatEl = this.gameHudEl.querySelector('#hud-boxes')!;
    this.cameraBtnEl = this.gameHudEl.querySelector('#btn-hud-cam') as HTMLButtonElement;
    this.muteBtnEl = this.gameHudEl.querySelector('#btn-hud-mute') as HTMLButtonElement;
    this.testBannerEl = this.gameHudEl.querySelector('#hud-test-banner')!;

    this.gameHudEl.querySelector('#btn-hud-undo')!.addEventListener('click', () => this.cb.onUndo());
    this.gameHudEl.querySelector('#btn-hud-restart')!.addEventListener('click', () => this.cb.onRestart());
    this.cameraBtnEl.addEventListener('click', () => this.cb.onToggleCamera());
    this.muteBtnEl.addEventListener('click', () => this.cb.onToggleMute());
    this.gameHudEl.querySelector('#btn-hud-menu')!.addEventListener('click', () => this.cb.onOpenMenu());
    this.gameHudEl.querySelector('#btn-return-edit')!.addEventListener('click', () => this.cb.onReturnToEdit());

    // 3. Edit Mode HUD
    this.editHudEl = document.createElement('div');
    this.editHudEl.id = 'edit-hud';
    this.editHudEl.className = 'hidden';
    this.editHudEl.innerHTML = `
      <div class="hud-top">
        <div class="hud-pill">
          <span class="hud-stage-title" id="edit-stage-title">編集中：新規ステージ</span>
          <span class="hud-stat" id="edit-stats">荷物：0 / 置き場：0</span>
          <span class="hud-stat" id="edit-cursor">位置：--</span>
        </div>
        <div class="hud-controls-row">
          <button class="pop-btn btn-sky btn-sm" id="btn-edit-stages" title="編集するステージを選択">ステージ選択</button>
          <button class="pop-btn btn-mint btn-sm" id="btn-edit-test" title="テストプレイ (X)">テスト</button>
          <button class="pop-btn btn-coral btn-sm" id="btn-edit-save" title="ステージ保存 (Y)">保存</button>
          <button class="pop-btn btn-yellow btn-sm" id="btn-edit-import" title="テキストからステージ読込・書出">テキスト読込</button>
          <button class="pop-btn btn-cream btn-sm" id="btn-edit-new" title="新規の25×20ステージを作成">新規作成</button>
          <button class="pop-btn btn-cream btn-sm" id="btn-edit-cam-reset" title="視点リセット (Select)">視点リセット</button>
          <button class="pop-btn btn-lavender btn-sm" id="btn-edit-menu" title="メニュー (M / Start)">メニュー</button>
        </div>
      </div>
      <div class="edit-bottom-wrap">
        <div class="hud-bottom-hint">配置：左ドラッグ/A ・ スポイト：右クリック/B ・ パーツ：1〜6/LB・RB ・ 拡大：ホイール/LT・RT ・ 回転：右ドラッグ ・ 移動：中ドラッグ/右スティック(R3切替)</div>
        <div class="palette-bar" id="edit-palette"></div>
      </div>
    `;
    this.root.appendChild(this.editHudEl);

    this.editStageTitleEl = this.editHudEl.querySelector('#edit-stage-title')!;
    this.editStatsEl = this.editHudEl.querySelector('#edit-stats')!;
    this.editCursorEl = this.editHudEl.querySelector('#edit-cursor')!;

    this.editHudEl.querySelector('#btn-edit-stages')!.addEventListener('click', () => this.cb.onOpenEditStageSelect());
    this.editHudEl.querySelector('#btn-edit-test')!.addEventListener('click', () => this.cb.onTestPlay());
    this.editHudEl.querySelector('#btn-edit-save')!.addEventListener('click', () => this.cb.onOpenSaveModal());
    this.editHudEl.querySelector('#btn-edit-import')!.addEventListener('click', () => this.cb.onOpenTextImportModal());
    this.editHudEl.querySelector('#btn-edit-cam-reset')!.addEventListener('click', () => this.cb.onResetCamera());
    this.editHudEl.querySelector('#btn-edit-new')!.addEventListener('click', () => this.cb.onNewBlankRoom());
    this.editHudEl.querySelector('#btn-edit-menu')!.addEventListener('click', () => this.cb.onOpenMenu());

    const paletteEl = this.editHudEl.querySelector('#edit-palette')!;
    const swatchClassByPart: Record<PartType, string> = {
      [PartType.Floor]: 'swatch-floor',
      [PartType.Wall]: 'swatch-wall',
      [PartType.Box]: 'swatch-box',
      [PartType.Target]: 'swatch-target',
      [PartType.Player]: 'swatch-robot',
      [PartType.BoxOnTarget]: 'swatch-box-on-target',
      [PartType.PlayerOnTarget]: 'swatch-robot',
    };
    for (const part of EDIT_PART_ORDER) {
      const btn = document.createElement('button');
      btn.className = 'palette-item';
      btn.dataset.part = String(part);
      btn.innerHTML = `<span class="swatch ${swatchClassByPart[part]}"></span><span>${PART_NAMES[part]}</span>`;
      btn.addEventListener('click', () => this.cb.onSelectPart(part));
      paletteEl.appendChild(btn);
      this.paletteButtons.set(part, btn);
    }

    // 4. Modal Layer
    this.modalLayerEl = document.createElement('div');
    this.modalLayerEl.id = 'modal-layer';
    this.root.appendChild(this.modalLayerEl);
  }

  public showTitle(): void {
    this.titleEl.classList.remove('hidden');
    this.gameHudEl.classList.add('hidden');
    this.editHudEl.classList.add('hidden');
    this.closeModal();
  }

  public showGameHud(isTestPlay: boolean): void {
    this.titleEl.classList.add('hidden');
    this.gameHudEl.classList.remove('hidden');
    this.editHudEl.classList.add('hidden');
    this.testBannerEl.classList.toggle('hidden', !isTestPlay);
  }

  public showEditHud(): void {
    this.titleEl.classList.add('hidden');
    this.gameHudEl.classList.add('hidden');
    this.editHudEl.classList.remove('hidden');
  }

  public updateGameHud(stageName: string, moves: number, onTarget: number, totalBoxes: number, camMode: CameraMode): void {
    this.stageTitleEl.textContent = stageName;
    this.movesStatEl.textContent = `手数：${moves}`;
    this.boxesStatEl.textContent = `荷物：${onTarget} / ${totalBoxes}`;
    this.boxesStatEl.classList.toggle('goal-ok', totalBoxes > 0 && onTarget === totalBoxes);
    this.cameraBtnEl.textContent = camMode === 'topdown' ? '見下ろし' : '三人称';
  }

  public updateMuteButton(muted: boolean): void {
    this.muteBtnEl.textContent = muted ? '音声オフ' : '音声オン';
    this.titleMuteBtnEl.textContent = muted ? '音声：オフ' : '音声：オン';
  }

  public updateEditPalette(selected: PartType): void {
    for (const [part, btn] of this.paletteButtons.entries()) {
      btn.classList.toggle('active', part === selected);
    }
  }

  public updateEditStageLabel(stageName: string | null): void {
    this.editStageTitleEl.textContent = stageName ? `編集中：${stageName}` : '編集中：新規ステージ';
  }

  public updateEditStats(robotCount: number, boxCount: number, targetCount: number): void {
    this.editStatsEl.textContent = `ロボ：${robotCount} / 荷物：${boxCount} / 置き場：${targetCount}`;
    this.editStatsEl.classList.toggle('goal-ok', robotCount === 1 && boxCount >= 1 && targetCount >= boxCount);
  }

  public updateEditCursor(cell: GridPos | null): void {
    this.editCursorEl.textContent = cell ? `位置：${cell.x + 1}, ${cell.y + 1}` : '位置：--';
  }

  public showToast(msg: string, durationMs = 2000): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('show');
      this.toastTimer = null;
    }, durationMs);
  }

  public closeModal(): void {
    this.clearGamepadFocus();
    this.modalLayerEl.innerHTML = '';
    this.modalKind = 'none';
  }

  public isModalOpen(): boolean {
    return this.modalLayerEl.children.length > 0;
  }

  public getModalKind(): ModalKind {
    return this.modalKind;
  }

  // ==================== GAMEPAD UI FOCUS NAVIGATION ====================

  private getActiveFocusContainer(): HTMLElement | null {
    if (this.isModalOpen()) return this.modalLayerEl;
    if (!this.titleEl.classList.contains('hidden')) return this.titleEl;
    return null;
  }

  private getFocusableElements(): HTMLElement[] {
    const container = this.getActiveFocusContainer();
    if (!container) return [];
    const nodes = Array.from(
      container.querySelectorAll<HTMLElement>(
        'button:not(:disabled), .stage-card'
      )
    );
    return nodes.filter((el) => {
      if (el.offsetParent === null) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }

  private setGamepadFocusEl(el: HTMLElement | null): void {
    if (this.gpFocusedEl && this.gpFocusedEl !== el) {
      this.gpFocusedEl.classList.remove('gp-focus');
    }
    this.gpFocusedEl = el;
    if (el) {
      el.classList.add('gp-focus');
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  public clearGamepadFocus(): void {
    if (this.gpFocusedEl) {
      this.gpFocusedEl.classList.remove('gp-focus');
      this.gpFocusedEl = null;
    }
  }

  public initGamepadFocus(): void {
    const list = this.getFocusableElements();
    if (list.length === 0) {
      this.clearGamepadFocus();
      return;
    }
    if (this.gpFocusedEl && list.includes(this.gpFocusedEl)) {
      this.setGamepadFocusEl(this.gpFocusedEl);
      return;
    }
    this.setGamepadFocusEl(list[0]);
  }

  public moveGamepadFocus(dx: number, dy: number): boolean {
    const list = this.getFocusableElements();
    if (list.length === 0) return false;

    if (!this.gpFocusedEl || !list.includes(this.gpFocusedEl)) {
      this.setGamepadFocusEl(list[0]);
      return true;
    }

    const cur = this.gpFocusedEl;
    const curRect = cur.getBoundingClientRect();
    const cx = curRect.left + curRect.width * 0.5;
    const cy = curRect.top + curRect.height * 0.5;

    let best: HTMLElement | null = null;
    let bestScore = Infinity;

    for (const el of list) {
      if (el === cur) continue;
      const r = el.getBoundingClientRect();
      const tx = r.left + r.width * 0.5;
      const ty = r.top + r.height * 0.5;
      const vx = tx - cx;
      const vy = ty - cy;

      if (dx > 0 && vx <= 4) continue;
      if (dx < 0 && vx >= -4) continue;
      if (dy > 0 && vy <= 4) continue;
      if (dy < 0 && vy >= -4) continue;

      const primary = dx !== 0 ? Math.abs(vx) : Math.abs(vy);
      const secondary = dx !== 0 ? Math.abs(vy) : Math.abs(vx);
      const score = primary + secondary * 2.6;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    if (!best) {
      const idx = list.indexOf(cur);
      const step = dx !== 0 ? dx : dy;
      best = list[(idx + step + list.length) % list.length];
    }

    this.setGamepadFocusEl(best);
    return true;
  }

  public activateGamepadFocus(): boolean {
    const list = this.getFocusableElements();
    if (list.length === 0) return false;
    if (!this.gpFocusedEl || !list.includes(this.gpFocusedEl)) {
      this.setGamepadFocusEl(list[0]);
    }
    const target = this.gpFocusedEl;
    if (!target) return false;
    if (target.classList.contains('locked')) {
      this.showToast('前のステージをクリアすると解放されます！', 1600);
      return true;
    }
    target.click();
    return true;
  }

  public pageStageSelect(delta: number): boolean {
    if (this.modalKind !== 'stages' && this.modalKind !== 'edit-stages') return false;
    const btn = this.modalLayerEl.querySelector<HTMLButtonElement>(
      delta < 0 ? '#pg-prev' : '#pg-next'
    );
    if (btn && !btn.disabled) {
      btn.click();
      this.initGamepadFocus();
      return true;
    }
    return false;
  }

  public openInGameMenu(inEditMode: boolean): void {
    this.clearGamepadFocus();
    this.modalKind = 'menu';
    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 class="modal-title">${inEditMode ? 'エディットメニュー' : 'メニュー'}</h2>
          <div class="modal-btn-stack">
            <button class="pop-btn btn-mint" id="m-resume">${inEditMode ? 'エディットに戻る' : 'ゲームに戻る'}</button>
            ${
              inEditMode
                ? `
                  <button class="pop-btn btn-sky" id="m-edit-stages">編集するステージを選択</button>
                  <button class="pop-btn btn-coral" id="m-edit-test">テストプレイ</button>
                  <button class="pop-btn btn-yellow" id="m-edit-save">ステージ保存</button>
                  <button class="pop-btn btn-yellow" id="m-edit-import">テキスト読込 / 書出</button>
                  <button class="pop-btn btn-cream" id="m-edit-new">新規作成（25×20）</button>
                  <button class="pop-btn btn-cream" id="m-cam-reset">視点をリセット</button>
                `
                : `
                  <button class="pop-btn btn-yellow" id="m-restart">このステージをやり直す</button>
                  <button class="pop-btn btn-sky" id="m-cam-reset">視点をリセット</button>
                  <button class="pop-btn btn-lavender" id="m-edit">エディットモードへ</button>
                `
            }
            <button class="pop-btn btn-sky" id="m-stages">${inEditMode ? 'プレイ用ステージ選択' : 'ステージ選択'}</button>
            <button class="pop-btn btn-cream" id="m-title">タイトルへ戻る</button>
          </div>
          <div class="controls-box">
            ${
              inEditMode
                ? `
                  <strong>エディット操作ガイド</strong><br/>
                  ・カーソル＆配置：左ドラッグ / 左スティック・十字キー＋A長押し<br/>
                  ・スポイト：右クリック / コントローラー B<br/>
                  ・パーツ切替：1〜6キー / コントローラー LB・RB<br/>
                  ・拡大縮小：マウスホイール / LT・RT<br/>
                  ・視点回転：右ドラッグ / 右スティック（R3で移動⇔回転切替）<br/>
                  ・視点スライド：中ドラッグ・Shift+右ドラッグ・Space+左ドラッグ / 右スティック<br/>
                  ・テストプレイ：X ・ 保存：Y ・ 視点リセット：Select ・ メニュー：Start
                `
                : `
                  <strong>プレイ操作ガイド</strong><br/>
                  ・移動：矢印キー / WASD / 十字キー・左スティック<br/>
                  ・ひとつ戻る：Z / Backspace / コントローラー B<br/>
                  ・やり直し：R / コントローラー Y<br/>
                  ・カメラ切替（見下ろし⇔三人称）：L / コントローラー LB<br/>
                  ・視点回転＆拡大：マウスドラッグ・ホイール / 右スティック・LT・RT<br/>
                  ・メニュー開閉：M / Esc / コントローラー A・Start
                `
            }
          </div>
        </div>
      </div>
    `;
    this.modalLayerEl.querySelector('#m-resume')!.addEventListener('click', () => this.cb.onCloseMenu());
    this.modalLayerEl.querySelector('#m-restart')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onRestart();
    });
    this.modalLayerEl.querySelector('#m-cam-reset')?.addEventListener('click', () => {
      this.cb.onResetCamera();
      this.cb.onCloseMenu();
    });
    this.modalLayerEl.querySelector('#m-edit-stages')?.addEventListener('click', () => {
      this.cb.onOpenEditStageSelect();
    });
    this.modalLayerEl.querySelector('#m-edit-test')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onTestPlay();
    });
    this.modalLayerEl.querySelector('#m-edit-save')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onOpenSaveModal();
    });
    this.modalLayerEl.querySelector('#m-edit-import')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onOpenTextImportModal();
    });
    this.modalLayerEl.querySelector('#m-edit-new')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onNewBlankRoom();
    });
    this.modalLayerEl.querySelector('#m-stages')!.addEventListener('click', () => this.cb.onOpenStageSelect());
    this.modalLayerEl.querySelector('#m-edit')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onOpenEditMode();
    });
    this.modalLayerEl.querySelector('#m-title')!.addEventListener('click', () => {
      this.closeModal();
      this.cb.onReturnToTitle();
    });
  }

  public openStageClearModal(
    stageName: string,
    moves: number,
    isTestPlay: boolean,
    nextStageName: string | null,
    newlyUnlockedNext: boolean,
    autoAdvanceSeconds?: number
  ): void {
    this.clearGamepadFocus();
    this.modalKind = 'clear';
    const hasNextStage = !isTestPlay && nextStageName !== null;
    const safeStageName = stageName
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const safeNextName = (nextStageName || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const unlockHtml =
      !isTestPlay && newlyUnlockedNext && nextStageName
        ? `<div class="unlock-notice">🔓 「${safeNextName}」が解放されました！</div>`
        : '';

    const autoNextHtml =
      hasNextStage && typeof autoAdvanceSeconds === 'number' && autoAdvanceSeconds > 0
        ? `<p class="auto-next-note" id="c-auto-note">まもなく次のステージへ自動で進みます（あと ${Math.ceil(autoAdvanceSeconds)} 秒）</p>`
        : !isTestPlay && !hasNextStage
          ? `<div class="unlock-notice">🏆 全ステージクリアおめでとう！</div>`
          : '';

    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 class="modal-title">🎉 ${isTestPlay ? 'テストクリア！' : 'ステージクリア！'}</h2>
          <p class="modal-desc">
            <strong>${safeStageName}</strong> をクリアしました！<br/>
            クリア手数：<strong>${moves} 手</strong>
          </p>
          ${unlockHtml}
          ${autoNextHtml}
          <div class="modal-btn-stack">
            ${
              isTestPlay
                ? `
                  <button class="pop-btn btn-coral" id="c-save">このステージを保存する</button>
                  <button class="pop-btn btn-lavender" id="c-back-edit">エディットに戻る</button>
                `
                : `
                  ${hasNextStage ? '<button class="pop-btn btn-coral" id="c-next">今すぐ次のステージへ</button>' : ''}
                  <button class="pop-btn btn-sky" id="c-stages">ステージ選択</button>
                  <button class="pop-btn btn-cream" id="c-replay">もう一度あそぶ</button>
                `
            }
          </div>
        </div>
      </div>
    `;

    this.modalLayerEl.querySelector('#c-next')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onNextStage();
    });
    this.modalLayerEl.querySelector('#c-stages')?.addEventListener('click', () => this.cb.onOpenStageSelect());
    this.modalLayerEl.querySelector('#c-replay')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onRestart();
    });
    this.modalLayerEl.querySelector('#c-save')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onReturnToEdit();
      this.cb.onOpenSaveModal();
    });
    this.modalLayerEl.querySelector('#c-back-edit')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onReturnToEdit();
    });
  }

  public updateClearAutoAdvanceCountdown(remainingSeconds: number): void {
    if (this.modalKind !== 'clear') return;
    const noteEl = this.modalLayerEl.querySelector('#c-auto-note');
    if (noteEl) {
      const sec = Math.max(1, Math.ceil(remainingSeconds));
      noteEl.textContent = `まもなく次のステージへ自動で進みます（あと ${sec} 秒）`;
    }
  }

  public openStageSelectModal(
    builtInStages: StageData[],
    customStages: StageData[],
    unlockedBuiltInCount: number,
    clearedIds: Set<string>,
    page?: number
  ): void {
    this.clearGamepadFocus();
    this.modalKind = 'stages';
    const allStages: { stage: StageData; unlocked: boolean; cleared: boolean }[] = [
      ...builtInStages.map((stage, i) => ({
        stage,
        unlocked: i < unlockedBuiltInCount,
        cleared: clearedIds.has(stage.id),
      })),
      ...customStages.map((stage) => ({
        stage,
        unlocked: true,
        cleared: clearedIds.has(stage.id),
      })),
    ];

    const totalPages = Math.max(1, Math.ceil(allStages.length / STAGES_PER_PAGE));
    if (typeof page === 'number') {
      this.stageSelectPage = Math.max(0, Math.min(totalPages - 1, page));
    } else {
      this.stageSelectPage = Math.max(0, Math.min(totalPages - 1, this.stageSelectPage));
    }

    const start = this.stageSelectPage * STAGES_PER_PAGE;
    const slice = allStages.slice(start, start + STAGES_PER_PAGE);

    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card wide">
          <h2 class="modal-title">ステージ選択</h2>
          <p class="modal-desc">ステージをクリアすると次のステージが自動で解放されます</p>
          <div class="stage-grid" id="stage-grid"></div>
          <div class="pagination-bar">
            <button class="pop-btn btn-cream btn-sm" id="pg-prev" ${this.stageSelectPage <= 0 ? 'disabled' : ''}>◀ 前のページ (LB)</button>
            <span class="page-indicator">${this.stageSelectPage + 1} / ${totalPages} ページ（全 ${allStages.length} ステージ）</span>
            <button class="pop-btn btn-cream btn-sm" id="pg-next" ${this.stageSelectPage >= totalPages - 1 ? 'disabled' : ''}>次のページ (RB) ▶</button>
          </div>
          <div class="modal-btn-row">
            <button class="pop-btn btn-lavender btn-sm" id="pg-new-edit">新しくステージを作る</button>
            <button class="pop-btn btn-cream btn-sm" id="pg-close">とじる (B)</button>
          </div>
        </div>
      </div>
    `;

    const gridEl = this.modalLayerEl.querySelector('#stage-grid')!;
    if (allStages.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'stage-empty-state';
      emptyEl.innerHTML = `
        <strong>ステージがありません</strong>
        <span>エディットモードで新しく作成するか、テキストから読み込んで追加できます。</span>
        <div class="modal-btn-row" style="margin-top:4px;">
          <button class="pop-btn btn-lavender btn-sm" id="empty-new-edit">エディットで作成</button>
          <button class="pop-btn btn-yellow btn-sm" id="empty-text-import">テキストから読込</button>
        </div>
      `;
      emptyEl.querySelector('#empty-new-edit')!.addEventListener('click', () => {
        this.closeModal();
        this.cb.onOpenEditMode();
      });
      emptyEl.querySelector('#empty-text-import')!.addEventListener('click', () => {
        this.closeModal();
        this.cb.onOpenEditMode();
        this.cb.onOpenTextImportModal();
      });
      gridEl.appendChild(emptyEl);
    }

    for (const item of slice) {
      const card = document.createElement('div');
      card.className = `stage-card${item.unlocked ? '' : ' locked'}`;
      card.setAttribute('data-stage-id', item.stage.id);
      card.setAttribute('data-locked', item.unlocked ? 'false' : 'true');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-disabled', item.unlocked ? 'false' : 'true');
      card.tabIndex = item.unlocked ? 0 : -1;

      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'stage-thumb-wrap';
      const thumbCanvas = document.createElement('canvas');
      drawStageThumbnail(thumbCanvas, item.stage.grid);
      thumbWrap.appendChild(thumbCanvas);

      if (!item.unlocked) {
        const lockOv = document.createElement('div');
        lockOv.className = 'stage-lock-overlay';
        lockOv.innerHTML = '<span class="stage-lock-icon">🔒</span><span>ロック中</span>';
        thumbWrap.appendChild(lockOv);
      }
      card.appendChild(thumbWrap);

      const nameEl = document.createElement('div');
      nameEl.className = 'stage-card-name';
      nameEl.textContent = item.stage.name;
      card.appendChild(nameEl);

      const metaEl = document.createElement('div');
      metaEl.className = 'stage-card-meta';
      if (item.cleared) {
        metaEl.innerHTML += '<span class="badge badge-clear">クリア済</span>';
      } else if (item.unlocked) {
        metaEl.innerHTML += '<span class="badge badge-new">あそべる</span>';
      } else {
        metaEl.innerHTML += '<span class="badge badge-lock">🔒 ロック中</span>';
      }
      if (item.stage.isBuiltIn) {
        metaEl.innerHTML += '<span class="badge badge-sample">サンプル</span>';
      } else {
        metaEl.innerHTML += '<span class="badge badge-custom">自作</span>';
      }
      card.appendChild(metaEl);

      if (item.unlocked) {
        card.addEventListener('click', () => {
          this.closeModal();
          this.cb.onSelectStage(item.stage);
        });
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.closeModal();
            this.cb.onSelectStage(item.stage);
          }
        });

        const actions = document.createElement('div');
        actions.className = 'stage-card-actions';
        const editBtn = document.createElement('button');
        editBtn.className = 'mini-action-btn';
        editBtn.textContent = '編集';
        editBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.closeModal();
          this.cb.onOpenEditMode(item.stage);
        });
        actions.appendChild(editBtn);

        const delBtn = document.createElement('button');
        delBtn.className = 'mini-action-btn danger';
        delBtn.textContent = '削除';
        delBtn.setAttribute('data-delete-stage', item.stage.id);
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.cb.onRequestDeleteStage(item.stage);
        });
        actions.appendChild(delBtn);
        card.appendChild(actions);
      } else {
        card.addEventListener('click', () => {
          this.showToast('前のステージをクリアすると解放されます！', 1800);
        });
        const hintEl = document.createElement('div');
        hintEl.className = 'stage-locked-hint';
        hintEl.textContent = '前ステージクリアで解放';
        card.appendChild(hintEl);
      }

      gridEl.appendChild(card);
    }

    this.modalLayerEl.querySelector('#pg-prev')!.addEventListener('click', () => {
      if (this.stageSelectPage > 0) {
        this.openStageSelectModal(builtInStages, customStages, unlockedBuiltInCount, clearedIds, this.stageSelectPage - 1);
      }
    });
    this.modalLayerEl.querySelector('#pg-next')!.addEventListener('click', () => {
      if (this.stageSelectPage < totalPages - 1) {
        this.openStageSelectModal(builtInStages, customStages, unlockedBuiltInCount, clearedIds, this.stageSelectPage + 1);
      }
    });
    this.modalLayerEl.querySelector('#pg-new-edit')!.addEventListener('click', () => {
      this.closeModal();
      this.cb.onOpenEditMode();
    });
    this.modalLayerEl.querySelector('#pg-close')!.addEventListener('click', () => this.cb.onCloseMenu());
  }

  public openEditStageSelectModal(
    builtInStages: StageData[],
    customStages: StageData[],
    currentEditingStageId: string | null,
    page?: number
  ): void {
    this.clearGamepadFocus();
    this.modalKind = 'edit-stages';
    const allStages: StageData[] = [...builtInStages, ...customStages];

    const totalPages = Math.max(1, Math.ceil(allStages.length / STAGES_PER_PAGE));
    if (typeof page === 'number') {
      this.editStageSelectPage = Math.max(0, Math.min(totalPages - 1, page));
    } else {
      this.editStageSelectPage = Math.max(0, Math.min(totalPages - 1, this.editStageSelectPage));
    }

    const start = this.editStageSelectPage * STAGES_PER_PAGE;
    const slice = allStages.slice(start, start + STAGES_PER_PAGE);

    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card wide">
          <h2 class="modal-title">編集するステージを選択</h2>
          <p class="modal-desc">変更したいステージを選ぶとエディット画面に読み込みます（サンプル・自作どちらも編集できます）</p>
          <div class="stage-grid" id="edit-stage-grid"></div>
          <div class="pagination-bar">
            <button class="pop-btn btn-cream btn-sm" id="pg-prev" ${this.editStageSelectPage <= 0 ? 'disabled' : ''}>◀ 前のページ (LB)</button>
            <span class="page-indicator">${this.editStageSelectPage + 1} / ${totalPages} ページ（全 ${allStages.length} ステージ）</span>
            <button class="pop-btn btn-cream btn-sm" id="pg-next" ${this.editStageSelectPage >= totalPages - 1 ? 'disabled' : ''}>次のページ (RB) ▶</button>
          </div>
          <div class="modal-btn-row">
            <button class="pop-btn btn-lavender btn-sm" id="epg-new">新規作成（25×20）</button>
            <button class="pop-btn btn-cream btn-sm" id="epg-close">とじる (B)</button>
          </div>
        </div>
      </div>
    `;

    const gridEl = this.modalLayerEl.querySelector('#edit-stage-grid')!;
    if (allStages.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'stage-empty-state';
      emptyEl.innerHTML = `
        <strong>編集できるステージがありません</strong>
        <span>「新規作成」から新しいステージを作るか、テキストから読み込めます。</span>
      `;
      gridEl.appendChild(emptyEl);
    }

    for (const stage of slice) {
      const isCurrent = currentEditingStageId !== null && stage.id === currentEditingStageId;
      const card = document.createElement('div');
      card.className = `stage-card${isCurrent ? ' editing-current' : ''}`;
      card.setAttribute('role', 'button');
      card.setAttribute('data-edit-stage-id', stage.id);

      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'stage-thumb-wrap';
      const thumbCanvas = document.createElement('canvas');
      drawStageThumbnail(thumbCanvas, stage.grid);
      thumbWrap.appendChild(thumbCanvas);
      card.appendChild(thumbWrap);

      const nameEl = document.createElement('div');
      nameEl.className = 'stage-card-name';
      nameEl.textContent = stage.name;
      card.appendChild(nameEl);

      const metaEl = document.createElement('div');
      metaEl.className = 'stage-card-meta';
      if (isCurrent) {
        metaEl.innerHTML += '<span class="badge badge-editing">編集中</span>';
      }
      if (stage.isBuiltIn) {
        metaEl.innerHTML += '<span class="badge badge-sample">サンプル</span>';
      } else {
        metaEl.innerHTML += '<span class="badge badge-custom">自作</span>';
      }
      card.appendChild(metaEl);

      card.addEventListener('click', () => {
        this.closeModal();
        this.cb.onSelectStageToEdit(stage);
      });

      gridEl.appendChild(card);
    }

    this.modalLayerEl.querySelector('#pg-prev')!.addEventListener('click', () => {
      if (this.editStageSelectPage > 0) {
        this.openEditStageSelectModal(builtInStages, customStages, currentEditingStageId, this.editStageSelectPage - 1);
      }
    });
    this.modalLayerEl.querySelector('#pg-next')!.addEventListener('click', () => {
      if (this.editStageSelectPage < totalPages - 1) {
        this.openEditStageSelectModal(builtInStages, customStages, currentEditingStageId, this.editStageSelectPage + 1);
      }
    });
    this.modalLayerEl.querySelector('#epg-new')!.addEventListener('click', () => {
      this.closeModal();
      this.cb.onNewBlankRoom();
    });
    this.modalLayerEl.querySelector('#epg-close')!.addEventListener('click', () => this.cb.onCloseMenu());
  }

  public openConfirmDeleteModal(stage: StageData): void {
    this.clearGamepadFocus();
    this.modalKind = 'confirm-delete';
    const safeName = stage.name
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 class="modal-title">ステージを削除</h2>
          <p class="modal-desc">
            「<strong>${safeName}</strong>」を削除しますか？<br/>
            <small>この操作は元に戻せません。</small>
          </p>
          <div class="modal-btn-stack">
            <button class="pop-btn btn-coral" id="btn-confirm-delete">削除する</button>
            <button class="pop-btn btn-cream" id="btn-cancel-delete">キャンセル (B)</button>
          </div>
        </div>
      </div>
    `;
    this.modalLayerEl.querySelector('#btn-confirm-delete')!.addEventListener('click', () => {
      this.cb.onConfirmDeleteStage(stage.id);
    });
    this.modalLayerEl.querySelector('#btn-cancel-delete')!.addEventListener('click', () => {
      this.cb.onOpenStageSelect();
    });
  }

  public openTextImportModal(): void {
    this.clearGamepadFocus();
    this.modalKind = 'import';
    const placeholder = [
      '#######',
      '# @ $ .#',
      '#######',
    ].join('\n');
    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="width:min(580px, 95vw);">
          <h2 class="modal-title">テキスト読込 / 書出</h2>
          <div class="format-legend">
            <div class="format-legend-title">対応フォーマット（標準倉庫番形式 ・ 最大 25×20 マス / 自動中央配置）</div>
            <div class="format-chip-grid">
              <span class="format-chip"><code>#</code> 壁</span>
              <span class="format-chip"><code>スペース</code> <code>-</code> <code>_</code> 床</span>
              <span class="format-chip"><code>$</code> <code>B</code> 荷物</span>
              <span class="format-chip"><code>.</code> <code>G</code> 荷物置き場</span>
              <span class="format-chip"><code>@</code> <code>P</code> プレイヤーロボ</span>
              <span class="format-chip"><code>&amp;</code> <code>*</code> 荷物置き場の上の荷物</span>
              <span class="format-chip"><code>+</code> 置き場の上のロボ</span>
            </div>
          </div>
          <textarea class="pop-textarea" id="import-stage-text" spellcheck="false" placeholder="例：\n${placeholder}"></textarea>
          <div class="import-error hidden" id="import-error"></div>
          <div class="modal-btn-row">
            <button class="pop-btn btn-sky btn-sm" id="btn-import-export">現在のマップを書出</button>
            <button class="pop-btn btn-coral" id="btn-import-apply">読み込む</button>
            <button class="pop-btn btn-cream" id="btn-import-cancel">キャンセル (B)</button>
          </div>
        </div>
      </div>
    `;

    const textarea = this.modalLayerEl.querySelector('#import-stage-text') as HTMLTextAreaElement;
    const errorEl = this.modalLayerEl.querySelector('#import-error') as HTMLElement;
    textarea.focus();

    const doImport = () => {
      const res = this.cb.onImportTextStage(textarea.value);
      if (!res.ok) {
        errorEl.textContent = res.reason || '読み込みに失敗しました';
        errorEl.classList.remove('hidden');
        return;
      }
      this.closeModal();
    };

    this.modalLayerEl.querySelector('#btn-import-apply')!.addEventListener('click', doImport);
    this.modalLayerEl.querySelector('#btn-import-cancel')!.addEventListener('click', () => this.cb.onCloseMenu());
    this.modalLayerEl.querySelector('#btn-import-export')!.addEventListener('click', () => {
      const text = this.cb.onGetCurrentExportText();
      textarea.value = text;
      errorEl.classList.add('hidden');
      textarea.focus();
      textarea.select();
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(
          () => this.showToast('現在のマップを書き出し＆コピーしました！'),
          () => this.showToast('現在のマップをテキスト欄に書き出しました')
        );
      } else {
        this.showToast('現在のマップをテキスト欄に書き出しました');
      }
    });

    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.cb.onCloseMenu();
      }
    });
  }

  public openSaveStageModal(
    defaultName: string,
    canOverwrite: boolean,
    editingStageLabel?: string
  ): void {
    this.clearGamepadFocus();
    this.modalKind = 'save';
    const safeLabel = (editingStageLabel || defaultName)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const descHtml = canOverwrite
      ? `編集中：「<strong>${safeLabel}</strong>」を上書き、または別名で新しく保存できます。<br/><small>コントローラー：上下で選択 ・ Aで決定 ・ Bでキャンセル</small>`
      : `ステージの名前を入力して保存すると、ステージ選択からいつでも遊べます。<br/><small>コントローラー：上下で選択 ・ Aで決定 ・ Bでキャンセル</small>`;

    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 class="modal-title">ステージを保存</h2>
          <p class="modal-desc">${descHtml}</p>
          <input type="text" class="pop-input" id="save-stage-name" maxlength="24" value="${defaultName.replace(/"/g, '&quot;')}" placeholder="マイステージ名" />
          <div class="modal-btn-stack">
            ${canOverwrite ? '<button class="pop-btn btn-mint" id="btn-save-overwrite">上書き保存する</button>' : ''}
            <button class="pop-btn btn-coral" id="btn-save-new">${canOverwrite ? '別名で新しく保存' : '保存する'}</button>
            <button class="pop-btn btn-cream" id="btn-save-cancel">キャンセル (B)</button>
          </div>
        </div>
      </div>
    `;

    const input = this.modalLayerEl.querySelector('#save-stage-name') as HTMLInputElement;
    input.focus();
    input.select();

    const doSave = (overwrite: boolean) => {
      const name = input.value.trim() || defaultName;
      this.closeModal();
      this.cb.onSaveStage(name, overwrite);
    };

    this.modalLayerEl.querySelector('#btn-save-overwrite')?.addEventListener('click', () => doSave(true));
    this.modalLayerEl.querySelector('#btn-save-new')!.addEventListener('click', () => doSave(false));
    this.modalLayerEl.querySelector('#btn-save-cancel')!.addEventListener('click', () => this.closeModal());
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') doSave(canOverwrite);
      if (e.key === 'Escape') this.closeModal();
    });
  }
}
