import * as THREE from 'three';
import {
  AppMode,
  CameraMode,
  EDIT_PART_ORDER,
  GRID_H,
  GRID_W,
  GridPos,
  PART_NAMES,
  PartType,
  SaveData,
  StageData,
  UndoSnapshot,
} from './types';
import {
  BUILT_IN_STAGES,
  createBlankRoomGrid,
  exportGridToSokobanText,
  parseSokobanText,
  validateStageGrid,
} from './stages';
import {
  DEFAULT_SAVE,
  loadSaveData,
  persistSaveData,
  registerAutoSave,
  setTouchGamepadGameplay,
} from './platform';
import { AudioManager } from './audio';
import { WarehouseWorld } from './world';
import { UIManager } from './ui';

class RobotWarehouseGame {
  private readonly world: WarehouseWorld;
  private readonly audio = new AudioManager();
  private readonly ui: UIManager;
  private readonly timer = new THREE.Timer();

  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private mode: AppMode = 'title';
  private cameraMode: CameraMode = 'topdown';
  private paused = false;

  // Active gameplay stage state
  private currentStage: StageData = BUILT_IN_STAGES[0];
  private isTestPlay = false;
  private staticGrid: number[] = [];
  private targetSet: Set<number> = new Set();
  private player: GridPos = { x: 14, y: 14 };
  private playerDir = 0; // Yaw radians (0 = +Z south, PI = -Z north, PI/2 = +X east, -PI/2 = -X west)
  private boxes: GridPos[] = [];
  private moves = 0;
  private undoStack: UndoSnapshot[] = [];
  private clearModalDelay = -1;
  private clearAutoAdvanceTimer = -1;
  private pendingNextStage: StageData | null = null;
  private pendingNewlyUnlockedNext = false;

  // Edit mode state
  private editGrid: number[] = createBlankRoomGrid();
  private editingStageId: string | null = null;
  private editingStageIsBuiltIn = false;
  private editingStageName = '';
  private selectedPart: PartType = PartType.Wall;
  private editCursor: GridPos = { x: Math.floor(GRID_W / 2), y: Math.floor(GRID_H / 2) };
  private lastPaintedIdx = -1;

  // Mouse / Pointer camera drag state
  private dragMode: 'none' | 'edit-paint' | 'edit-pan' | 'edit-right-pending' | 'edit-orbit' | 'play-orbit' = 'none';
  private dragStartPos = { x: 0, y: 0 };
  private dragLastPos = { x: 0, y: 0 };
  private dragStartCell: GridPos | null = null;
  private spaceDown = false;
  private swipeStart: { x: number; y: number } | null = null;

  // Gamepad polling state
  private gpPrevButtons: boolean[] = [];
  private gpMoveCooldown = 0;
  private gpUiCooldown = 0;
  private gpEditMoveCooldown = 0;
  private gpEditMoveHeld = false;
  private gpEditRightStickMode: 'pan' | 'orbit' = 'pan';
  private gpActive = false;

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    const uiRoot = document.getElementById('ui-root') as HTMLElement;
    const toastEl = document.getElementById('toast') as HTMLElement;

    this.world = new WarehouseWorld(canvas);
    this.ui = new UIManager(uiRoot, toastEl, {
      onStartGame: () => this.startGameFromTitle(),
      onOpenStageSelect: () => this.openStageSelect(),
      onOpenEditMode: (stage) => this.enterEditMode(stage),
      onUndo: () => this.undo(),
      onRestart: () => this.restartStage(),
      onToggleCamera: () => this.toggleCamera(),
      onResetCamera: () => this.resetCamera(),
      onToggleMute: () => this.toggleMute(),
      onOpenMenu: () => this.openMenu(),
      onCloseMenu: () => this.closeMenu(),
      onReturnToTitle: () => this.returnToTitle(),
      onSelectStage: (stage) => this.startStage(stage, false),
      onRequestDeleteStage: (stage) => this.requestDeleteStage(stage),
      onConfirmDeleteStage: (id) => this.confirmDeleteStage(id),
      onNextStage: () => this.goToNextStage(),
      onSelectPart: (part) => this.selectEditPart(part),
      onTestPlay: () => this.startTestPlay(),
      onReturnToEdit: () => this.returnToEditMode(),
      onOpenSaveModal: () => this.openSaveModal(),
      onSaveStage: (name, overwrite) => this.saveEditedStage(name, overwrite),
      onNewBlankRoom: () => this.resetEditToBlank(),
      onOpenEditStageSelect: () => this.openEditStageSelect(),
      onSelectStageToEdit: (stage) => this.loadStageIntoEditor(stage),
      onOpenTextImportModal: () => this.openTextImportModal(),
      onImportTextStage: (rawText) => this.importTextIntoEditor(rawText),
      onGetCurrentExportText: () => exportGridToSokobanText(this.editGrid),
    });

    this.bindInputEvents(canvas);
    this.registerWindowHandle();
    this.boot();
  }

  private async boot(): Promise<void> {
    this.audio.init(false);
    const [loadedSave] = await Promise.all([
      loadSaveData(),
      this.world.loadModels(),
    ]);

    this.save = loadedSave;
    this.audio.setMuted(this.save.muted);
    this.ui.updateMuteButton(this.save.muted);
    registerAutoSave(() => this.save);

    // Load first available stage in the background for the live 3D title showcase
    if (this.mode === 'title') {
      this.currentStage = this.getFallbackShowcaseStage();
      this.loadStageIntoWorld(this.currentStage, true);
      this.world.setCameraState('topdown', false, true, true);
      this.ui.showTitle();
      this.syncWindowState();
    }

    // Start render loop
    const tick = (time: number) => {
      requestAnimationFrame(tick);
      this.timer.update(time);
      const dt = Math.min(this.timer.getDelta(), 0.05);
      if (!this.paused) {
        this.step(dt);
      }
      this.world.render();
    };
    requestAnimationFrame(tick);
  }

  private step(dt: number): void {
    this.pollGamepad(dt);
    this.world.update(dt);

    if (this.mode === 'clear') {
      if (this.clearModalDelay > 0) {
        this.clearModalDelay -= dt;
        if (this.clearModalDelay <= 0) {
          this.clearModalDelay = -1;
          const autoSec = !this.isTestPlay && this.pendingNextStage ? 2.0 : undefined;
          this.ui.openStageClearModal(
            this.currentStage.name,
            this.moves,
            this.isTestPlay,
            this.pendingNextStage ? this.pendingNextStage.name : null,
            this.pendingNewlyUnlockedNext,
            autoSec
          );
          if (autoSec !== undefined) {
            this.clearAutoAdvanceTimer = autoSec;
          }
          if (this.gpActive) this.ui.initGamepadFocus();
        }
      } else if (this.clearAutoAdvanceTimer > 0) {
        if (this.ui.getModalKind() !== 'clear') {
          this.clearAutoAdvanceTimer = -1;
        } else {
          this.clearAutoAdvanceTimer -= dt;
          if (this.clearAutoAdvanceTimer <= 0) {
            this.clearAutoAdvanceTimer = -1;
            this.ui.closeModal();
            this.goToNextStage();
          } else {
            this.ui.updateClearAutoAdvanceCountdown(this.clearAutoAdvanceTimer);
          }
        }
      }
    }
  }

  private cancelClearTimers(): void {
    this.clearModalDelay = -1;
    this.clearAutoAdvanceTimer = -1;
    this.pendingNextStage = null;
    this.pendingNewlyUnlockedNext = false;
  }

  private getActiveBuiltInStages(): StageData[] {
    const deleted = new Set(this.save.deletedBuiltInIds);
    return BUILT_IN_STAGES.filter((s) => !deleted.has(s.id)).map((s) => {
      const override = this.save.editedBuiltInStages[s.id];
      if (override) {
        return { ...s, name: override.name, grid: [...override.grid] };
      }
      return s;
    });
  }

  private getAllPlayableStages(): StageData[] {
    return [...this.getActiveBuiltInStages(), ...this.save.customStages];
  }

  private isStageUnlocked(stage: StageData): boolean {
    if (!stage.isBuiltIn) return true;
    const activeBuiltIn = this.getActiveBuiltInStages();
    const idx = activeBuiltIn.findIndex((s) => s.id === stage.id);
    if (idx < 0) return false;
    return idx < this.save.unlockedBuiltInCount;
  }

  private getNextStage(stage: StageData): StageData | null {
    const activeBuiltIn = this.getActiveBuiltInStages();
    const builtInIdx = activeBuiltIn.findIndex((s) => s.id === stage.id);
    if (builtInIdx >= 0) {
      if (builtInIdx + 1 < activeBuiltIn.length) {
        return activeBuiltIn[builtInIdx + 1];
      }
      return null;
    }
    const customIdx = this.save.customStages.findIndex((s) => s.id === stage.id);
    if (customIdx >= 0 && customIdx + 1 < this.save.customStages.length) {
      return this.save.customStages[customIdx + 1];
    }
    return null;
  }

  private getFallbackShowcaseStage(): StageData {
    const activeBuiltIn = this.getActiveBuiltInStages();
    if (activeBuiltIn.length > 0) return activeBuiltIn[0];
    if (this.save.customStages.length > 0) return this.save.customStages[0];
    return {
      id: 'empty_room',
      name: 'からの倉庫',
      isBuiltIn: false,
      grid: createBlankRoomGrid(),
    };
  }

  private startGameFromTitle(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    const activeBuiltIn = this.getActiveBuiltInStages();
    if (activeBuiltIn.length > 0) {
      const idx = Math.min(this.save.unlockedBuiltInCount - 1, activeBuiltIn.length - 1);
      this.startStage(activeBuiltIn[Math.max(0, idx)], false);
      return;
    }
    if (this.save.customStages.length > 0) {
      this.startStage(this.save.customStages[0], false);
      return;
    }
    this.enterEditMode();
    this.ui.showToast('ステージがありません。エディットで作成またはテキスト読込してください！', 2600);
  }

  private startStage(stage: StageData, isTestPlay: boolean): void {
    if (!isTestPlay && !this.isStageUnlocked(stage)) {
      this.audio.play('undo');
      this.ui.showToast('前のステージをクリアすると解放されます！', 1800);
      return;
    }
    this.cancelClearTimers();
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    this.currentStage = { ...stage, grid: [...stage.grid] };
    this.isTestPlay = isTestPlay;
    this.mode = 'playing';
    this.world.stopCelebration();
    this.loadStageIntoWorld(this.currentStage, true);
    this.world.resetPlayCamera(false);
    this.world.setCameraState(this.cameraMode, false, false, true);
    this.ui.closeModal();
    this.ui.showGameHud(isTestPlay);
    this.updateHudStats();
    setTouchGamepadGameplay(true);
    this.syncWindowState();
  }

  private loadStageIntoWorld(stage: StageData, instant: boolean): void {
    this.staticGrid = new Array<number>(GRID_W * GRID_H).fill(PartType.Floor);
    this.targetSet = new Set<number>();
    this.boxes = [];
    this.player = { x: Math.floor(GRID_W / 2), y: Math.floor(GRID_H / 2) };
    this.playerDir = 0;
    this.moves = 0;
    this.undoStack = [];

    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const idx = y * GRID_W + x;
        const p = stage.grid[idx];
        if (p === PartType.Wall) {
          this.staticGrid[idx] = PartType.Wall;
        } else if (p === PartType.Target) {
          this.staticGrid[idx] = PartType.Target;
          this.targetSet.add(idx);
        } else if (p === PartType.Box) {
          this.boxes.push({ x, y });
        } else if (p === PartType.Player) {
          this.player = { x, y };
        } else if (p === PartType.BoxOnTarget) {
          this.staticGrid[idx] = PartType.Target;
          this.targetSet.add(idx);
          this.boxes.push({ x, y });
        } else if (p === PartType.PlayerOnTarget) {
          this.staticGrid[idx] = PartType.Target;
          this.targetSet.add(idx);
          this.player = { x, y };
        }
      }
    }

    this.world.syncStaticStage(this.staticGrid, false);
    this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, instant);
  }

  private countBoxesOnTarget(): number {
    let n = 0;
    for (const b of this.boxes) {
      if (this.targetSet.has(b.y * GRID_W + b.x)) n++;
    }
    return n;
  }

  private updateHudStats(): void {
    this.ui.updateGameHud(
      this.currentStage.name,
      this.moves,
      this.countBoxesOnTarget(),
      this.boxes.length,
      this.cameraMode
    );
  }

  public move(dx: number, dy: number): boolean {
    if (this.mode !== 'playing' || this.ui.isModalOpen()) return false;
    this.audio.unlockAndStartBgm();

    // Update facing direction even if blocked
    if (dx === 1) this.playerDir = Math.PI / 2;
    else if (dx === -1) this.playerDir = -Math.PI / 2;
    else if (dy === 1) this.playerDir = 0;
    else if (dy === -1) this.playerDir = Math.PI;

    const nx = this.player.x + dx;
    const ny = this.player.y + dy;
    if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= GRID_H) return false;
    if (this.staticGrid[ny * GRID_W + nx] === PartType.Wall) {
      this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
      return false;
    }

    const boxIdx = this.boxes.findIndex((b) => b.x === nx && b.y === ny);
    let pushed = false;
    let snappedToTarget = false;

    if (boxIdx >= 0) {
      // Robot can only push 1 box into an empty/target tile
      const bx = nx + dx;
      const by = ny + dy;
      if (bx < 0 || bx >= GRID_W || by < 0 || by >= GRID_H) {
        this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
        return false;
      }
      if (this.staticGrid[by * GRID_W + bx] === PartType.Wall) {
        this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
        return false;
      }
      if (this.boxes.some((b) => b.x === bx && b.y === by)) {
        this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
        return false;
      }

      // Save undo snapshot before mutating
      this.pushUndoSnapshot();
      this.boxes[boxIdx] = { x: bx, y: by };
      pushed = true;
      snappedToTarget = this.targetSet.has(by * GRID_W + bx);
    } else {
      this.pushUndoSnapshot();
    }

    this.player = { x: nx, y: ny };
    this.moves++;

    if (pushed) {
      this.world.triggerPushAnim();
      this.audio.play(snappedToTarget ? 'target' : 'push');
      navigator.vibrate?.(snappedToTarget ? 22 : 12);
    } else {
      this.audio.play('move');
    }

    this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
    this.updateHudStats();
    this.syncWindowState();

    // Check clear condition
    if (this.boxes.length > 0 && this.countBoxesOnTarget() === this.boxes.length) {
      this.handleStageClear();
    }
    return true;
  }

  private pushUndoSnapshot(): void {
    this.undoStack.push({
      player: { ...this.player },
      playerDir: this.playerDir,
      boxes: this.boxes.map((b) => ({ ...b })),
      moves: this.moves,
    });
    if (this.undoStack.length > 500) {
      this.undoStack.shift();
    }
  }

  public undo(): boolean {
    if (this.mode !== 'playing' || this.ui.isModalOpen()) return false;
    const snap = this.undoStack.pop();
    if (!snap) return false;
    this.player = snap.player;
    this.playerDir = snap.playerDir;
    this.boxes = snap.boxes;
    this.moves = snap.moves;
    this.audio.play('undo');
    this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
    this.updateHudStats();
    this.syncWindowState();
    return true;
  }

  public restartStage(): void {
    if (this.mode !== 'playing' && this.mode !== 'clear') return;
    this.cancelClearTimers();
    this.audio.play('click');
    this.mode = 'playing';
    this.world.stopCelebration();
    this.loadStageIntoWorld(this.currentStage, true);
    this.ui.closeModal();
    this.updateHudStats();
    setTouchGamepadGameplay(true);
    this.syncWindowState();
  }

  public toggleCamera(): CameraMode {
    this.audio.play('click');
    this.cameraMode = this.cameraMode === 'topdown' ? 'thirdperson' : 'topdown';
    if (this.mode === 'playing' || this.mode === 'clear') {
      this.world.resetPlayCamera(false);
      this.world.setCameraState(this.cameraMode, false, false, false);
      this.updateHudStats();
      this.ui.showToast(
        this.cameraMode === 'topdown' ? 'カメラ：見下ろし視点' : 'カメラ：三人称視点',
        1400
      );
    }
    this.syncWindowState();
    return this.cameraMode;
  }

  public resetCamera(): void {
    this.audio.play('click');
    if (this.mode === 'edit') {
      this.world.resetEditCamera(false);
      this.ui.showToast('エディット視点をリセットしました', 1300);
    } else if (this.mode === 'playing' || this.mode === 'clear') {
      this.world.resetPlayCamera(false);
      this.ui.showToast('プレイ視点をリセットしました', 1300);
    }
    this.syncWindowState();
  }

  private toggleMute(): void {
    const muted = this.audio.toggleMute();
    this.save.muted = muted;
    this.ui.updateMuteButton(muted);
    persistSaveData(this.save);
  }

  private handleStageClear(): void {
    this.cancelClearTimers();
    this.mode = 'clear';
    setTouchGamepadGameplay(false);
    this.world.triggerCelebration();
    this.audio.play('clear');

    const activeBuiltIn = this.getActiveBuiltInStages();
    let newlyUnlockedNext = false;

    if (!this.isTestPlay) {
      if (!this.save.clearedStageIds.includes(this.currentStage.id)) {
        this.save.clearedStageIds.push(this.currentStage.id);
      }
      const builtInIdx = activeBuiltIn.findIndex((s) => s.id === this.currentStage.id);
      if (builtInIdx >= 0 && builtInIdx + 2 > this.save.unlockedBuiltInCount) {
        if (builtInIdx + 1 < activeBuiltIn.length) {
          newlyUnlockedNext = true;
        }
        this.save.unlockedBuiltInCount = Math.min(activeBuiltIn.length, builtInIdx + 2);
      }
      persistSaveData(this.save);
    }

    const nextStage = this.isTestPlay ? null : this.getNextStage(this.currentStage);
    this.pendingNextStage = nextStage;
    this.pendingNewlyUnlockedNext = newlyUnlockedNext;

    if (newlyUnlockedNext && nextStage) {
      this.ui.showToast(`🔓 「${nextStage.name}」が解放されました！`, 2600);
    }

    // Brief celebration moment before showing modal (driven deterministically in step(dt))
    this.clearModalDelay = 0.85;
    this.syncWindowState();
  }

  private goToNextStage(): void {
    this.cancelClearTimers();
    const nextStage = this.getNextStage(this.currentStage);
    if (nextStage) {
      this.startStage(nextStage, false);
    } else {
      this.openStageSelect();
    }
  }

  private openMenu(): void {
    this.cancelClearTimers();
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    setTouchGamepadGameplay(false);
    this.ui.openInGameMenu(this.mode === 'edit');
    if (this.gpActive) this.ui.initGamepadFocus();
  }

  private closeMenu(): void {
    this.audio.play('click');
    const prevKind = this.ui.getModalKind();
    if (prevKind === 'confirm-delete') {
      this.openStageSelect();
      return;
    }
    if (prevKind === 'clear') {
      this.cancelClearTimers();
    }
    this.ui.closeModal();
    if (
      prevKind === 'stages' &&
      (this.mode === 'playing' || this.mode === 'clear') &&
      !this.isTestPlay &&
      this.getAllPlayableStages().length === 0
    ) {
      this.enterEditMode();
      this.ui.showToast('ステージがありません。新しく作成するかテキスト読込してください', 2400);
      return;
    }
    if (this.mode === 'playing') {
      setTouchGamepadGameplay(true);
    } else if (this.mode === 'title' && this.gpActive) {
      this.ui.initGamepadFocus();
    }
  }

  private returnToTitle(): void {
    this.cancelClearTimers();
    this.audio.play('click');
    this.mode = 'title';
    this.isTestPlay = false;
    this.world.stopCelebration();
    setTouchGamepadGameplay(false);
    this.currentStage = this.getFallbackShowcaseStage();
    this.loadStageIntoWorld(this.currentStage, true);
    this.world.setCameraState('topdown', false, true, false);
    this.ui.showTitle();
    if (this.gpActive) this.ui.initGamepadFocus();
    this.syncWindowState();
  }

  public openStageSelect(): void {
    this.cancelClearTimers();
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    setTouchGamepadGameplay(false);
    this.ui.openStageSelectModal(
      this.getActiveBuiltInStages(),
      this.save.customStages,
      this.save.unlockedBuiltInCount,
      new Set(this.save.clearedStageIds)
    );
    if (this.gpActive) this.ui.initGamepadFocus();
  }

  private requestDeleteStage(stage: StageData): void {
    this.audio.play('click');
    this.ui.openConfirmDeleteModal(stage);
    if (this.gpActive) this.ui.initGamepadFocus();
  }

  private confirmDeleteStage(stageId: string): void {
    this.audio.play('click');
    const isBuiltIn = BUILT_IN_STAGES.some((s) => s.id === stageId);
    if (isBuiltIn) {
      const activeBefore = this.getActiveBuiltInStages();
      const deletedIdx = activeBefore.findIndex((s) => s.id === stageId);
      if (!this.save.deletedBuiltInIds.includes(stageId)) {
        this.save.deletedBuiltInIds.push(stageId);
      }
      delete this.save.editedBuiltInStages[stageId];
      if (deletedIdx >= 0 && deletedIdx < this.save.unlockedBuiltInCount) {
        this.save.unlockedBuiltInCount = Math.max(1, this.save.unlockedBuiltInCount - 1);
      }
    } else {
      this.save.customStages = this.save.customStages.filter((s) => s.id !== stageId);
    }
    if (this.editingStageId === stageId) {
      this.editingStageId = null;
      this.editingStageIsBuiltIn = false;
      this.editingStageName = '';
      this.ui.updateEditStageLabel(null);
    }
    this.save.clearedStageIds = this.save.clearedStageIds.filter((id) => id !== stageId);
    persistSaveData(this.save);

    // Handle deleting the currently active or showcase stage cleanly
    if (this.currentStage.id === stageId) {
      const remaining = this.getAllPlayableStages();
      if (remaining.length > 0) {
        this.currentStage = { ...remaining[0], grid: [...remaining[0].grid] };
        this.loadStageIntoWorld(this.currentStage, true);
        if (this.mode === 'playing' || this.mode === 'clear') {
          this.mode = 'playing';
          this.world.stopCelebration();
          this.updateHudStats();
        }
      } else {
        this.currentStage = this.getFallbackShowcaseStage();
        this.loadStageIntoWorld(this.currentStage, true);
        if (this.mode === 'playing' || this.mode === 'clear') {
          this.updateHudStats();
        }
      }
    }

    this.ui.showToast('ステージを削除しました');
    this.openStageSelect();
    this.syncWindowState();
  }

  // ==================== EDIT MODE ====================

  public enterEditMode(stageToEdit?: StageData): void {
    this.cancelClearTimers();
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    this.mode = 'edit';
    this.isTestPlay = false;
    this.world.stopCelebration();
    setTouchGamepadGameplay(false);

    if (stageToEdit) {
      this.editGrid = [...stageToEdit.grid];
      this.editingStageId = stageToEdit.id;
      this.editingStageIsBuiltIn = stageToEdit.isBuiltIn;
      this.editingStageName = stageToEdit.name;
    } else if (!this.editingStageId && this.editGrid.length !== GRID_W * GRID_H) {
      this.editGrid = createBlankRoomGrid();
    }

    this.ui.closeModal();
    this.ui.showEditHud();
    this.ui.updateEditStageLabel(this.editingStageId ? this.editingStageName : null);
    this.ui.updateEditPalette(this.selectedPart);
    this.refreshEditWorld();
    this.world.resetEditCamera(false);
    this.world.setCameraState('topdown', true, false, true);
    this.world.setEditCursor(this.editCursor);
    this.ui.updateEditCursor(this.editCursor);
    this.syncWindowState();
  }

  public openEditStageSelect(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    setTouchGamepadGameplay(false);
    this.ui.openEditStageSelectModal(
      this.getActiveBuiltInStages(),
      this.save.customStages,
      this.editingStageId
    );
    if (this.gpActive) this.ui.initGamepadFocus();
  }

  private loadStageIntoEditor(stage: StageData): void {
    this.audio.play('click');
    this.editGrid = [...stage.grid];
    this.editingStageId = stage.id;
    this.editingStageIsBuiltIn = stage.isBuiltIn;
    this.editingStageName = stage.name;
    this.ui.updateEditStageLabel(this.editingStageName);
    this.refreshEditWorld();
    this.world.resetEditCamera(false);
    this.world.setCameraState('topdown', true, false, true);
    this.world.setEditCursor(this.editCursor);
    this.ui.updateEditCursor(this.editCursor);
    this.ui.showToast(`「${stage.name}」をエディットに読み込みました`);
    this.syncWindowState();
  }

  private returnToEditMode(): void {
    this.cancelClearTimers();
    this.audio.play('click');
    this.mode = 'edit';
    this.isTestPlay = false;
    this.world.stopCelebration();
    setTouchGamepadGameplay(false);
    this.ui.closeModal();
    this.ui.showEditHud();
    this.ui.updateEditStageLabel(this.editingStageId ? this.editingStageName : null);
    this.ui.updateEditPalette(this.selectedPart);
    this.refreshEditWorld();
    this.world.setCameraState('topdown', true, false, true);
    this.world.setEditCursor(this.editCursor);
    this.ui.updateEditCursor(this.editCursor);
    this.syncWindowState();
  }

  private resetEditToBlank(): void {
    this.audio.play('click');
    this.editGrid = createBlankRoomGrid();
    this.editingStageId = null;
    this.editingStageIsBuiltIn = false;
    this.editingStageName = '';
    this.ui.updateEditStageLabel(null);
    this.refreshEditWorld();
    this.world.resetEditCamera(false);
    this.world.setCameraState('topdown', true, false, true);
    this.ui.showToast('25×20 の新規ステージを作成しました');
    this.syncWindowState();
  }

  private openTextImportModal(): void {
    this.audio.play('click');
    this.ui.openTextImportModal();
    if (this.gpActive) this.ui.initGamepadFocus();
  }

  private importTextIntoEditor(rawText: string): { ok: boolean; reason?: string } {
    const res = parseSokobanText(rawText);
    if (!res.ok || !res.grid) {
      this.audio.play('undo');
      return { ok: false, reason: res.reason };
    }
    this.editGrid = res.grid;
    this.editingStageId = null;
    this.editingStageIsBuiltIn = false;
    this.editingStageName = '';
    this.ui.updateEditStageLabel(null);
    this.audio.play('target');
    this.refreshEditWorld();
    this.world.resetEditCamera(false);
    this.world.setCameraState('topdown', true, false, true);
    const note = res.truncated ? '（25×20を超える部分は切り詰めました）' : '';
    this.ui.showToast(
      `テキストから読み込みました（${res.width}×${res.height}）${note}`,
      2600
    );
    this.syncWindowState();
    return { ok: true };
  }

  private selectEditPart(part: PartType): void {
    this.selectedPart = part;
    this.audio.play('click');
    this.ui.updateEditPalette(part);
    this.syncWindowState();
  }

  private refreshEditWorld(): void {
    const staticEdit = new Array<number>(GRID_W * GRID_H).fill(PartType.Floor);
    const editTargets = new Set<number>();
    const editBoxes: GridPos[] = [];
    let editPlayer: GridPos | null = null;

    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const idx = y * GRID_W + x;
        const p = this.editGrid[idx];
        if (p === PartType.Wall) staticEdit[idx] = PartType.Wall;
        else if (p === PartType.Target) {
          staticEdit[idx] = PartType.Target;
          editTargets.add(idx);
        } else if (p === PartType.Box) {
          editBoxes.push({ x, y });
        } else if (p === PartType.Player) {
          editPlayer = { x, y };
        } else if (p === PartType.BoxOnTarget) {
          staticEdit[idx] = PartType.Target;
          editTargets.add(idx);
          editBoxes.push({ x, y });
        } else if (p === PartType.PlayerOnTarget) {
          staticEdit[idx] = PartType.Target;
          editTargets.add(idx);
          editPlayer = { x, y };
        }
      }
    }

    this.world.syncStaticStage(staticEdit, true);
    this.world.syncDynamicEntities(editPlayer, 0, editBoxes, editTargets, true);
    const val = validateStageGrid(this.editGrid);
    this.ui.updateEditStats(val.robotCount, val.boxCount, val.targetCount);
  }

  private paintEditCell(cell: GridPos): void {
    const idx = cell.y * GRID_W + cell.x;
    if (idx === this.lastPaintedIdx && this.editGrid[idx] === this.selectedPart) return;
    this.lastPaintedIdx = idx;

    // Ensure only 1 player robot exists on the board
    if (this.selectedPart === PartType.Player) {
      for (let i = 0; i < this.editGrid.length; i++) {
        if (this.editGrid[i] === PartType.Player) {
          this.editGrid[i] = PartType.Floor;
        } else if (this.editGrid[i] === PartType.PlayerOnTarget) {
          this.editGrid[i] = PartType.Target;
        }
      }
    }

    if (this.editGrid[idx] !== this.selectedPart) {
      this.editGrid[idx] = this.selectedPart;
      this.audio.play('place');
      this.refreshEditWorld();
    }
  }

  private eyedropEditCell(cell: GridPos): void {
    const idx = cell.y * GRID_W + cell.x;
    const rawPicked = this.editGrid[idx] as PartType;
    const picked =
      rawPicked === PartType.PlayerOnTarget
        ? PartType.Player
        : rawPicked;
    this.selectedPart = picked;
    this.audio.play('eyedropper');
    this.ui.updateEditPalette(picked);
    this.ui.showToast(`スポイト：${PART_NAMES[picked]} を選択`, 1400);
    this.syncWindowState();
  }

  private startTestPlay(): void {
    const check = validateStageGrid(this.editGrid);
    if (!check.ok) {
      this.audio.play('undo');
      this.ui.showToast(check.reason || 'ステージ設定を確認してください', 2400);
      return;
    }
    const testStage: StageData = {
      id: this.editingStageId || 'edit_test_stage',
      name: this.editingStageName || 'テストステージ',
      isBuiltIn: this.editingStageIsBuiltIn,
      grid: [...this.editGrid],
    };
    this.startStage(testStage, true);
  }

  private openSaveModal(): void {
    const check = validateStageGrid(this.editGrid);
    if (!check.ok) {
      this.audio.play('undo');
      this.ui.showToast(check.reason || '保存前にパーツを確認してください', 2400);
      return;
    }
    const defaultName =
      this.editingStageName || `マイステージ ${this.save.customStages.length + 1}`;
    this.ui.openSaveStageModal(defaultName, this.editingStageId !== null, this.editingStageName);
    if (this.gpActive) this.ui.initGamepadFocus();
  }

  private saveEditedStage(name: string, overwriteExisting: boolean): void {
    this.audio.play('target');
    if (overwriteExisting && this.editingStageId) {
      if (this.editingStageIsBuiltIn) {
        this.save.editedBuiltInStages[this.editingStageId] = {
          name,
          grid: [...this.editGrid],
        };
        this.editingStageName = name;
        this.ui.updateEditStageLabel(name);
        if (this.currentStage.id === this.editingStageId) {
          this.currentStage = { ...this.currentStage, name, grid: [...this.editGrid] };
        }
        persistSaveData(this.save);
        this.ui.showToast(`「${name}」を上書き保存しました！`);
        this.syncWindowState();
        return;
      }

      const idx = this.save.customStages.findIndex((s) => s.id === this.editingStageId);
      if (idx >= 0) {
        this.save.customStages[idx] = {
          ...this.save.customStages[idx],
          name,
          grid: [...this.editGrid],
        };
        this.editingStageName = name;
        this.ui.updateEditStageLabel(name);
        if (this.currentStage.id === this.editingStageId) {
          this.currentStage = { ...this.currentStage, name, grid: [...this.editGrid] };
        }
        persistSaveData(this.save);
        this.ui.showToast(`「${name}」を上書き保存しました！`);
        this.syncWindowState();
        return;
      }
    }

    const newStage: StageData = {
      id: `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name,
      isBuiltIn: false,
      grid: [...this.editGrid],
    };
    this.save.customStages.push(newStage);
    this.editingStageId = newStage.id;
    this.editingStageIsBuiltIn = false;
    this.editingStageName = name;
    this.ui.updateEditStageLabel(name);
    persistSaveData(this.save);
    this.ui.showToast(`「${name}」を保存しました！ステージ選択から遊べます`);
    this.syncWindowState();
  }

  private cycleEditPart(delta: number): void {
    const idx = EDIT_PART_ORDER.indexOf(this.selectedPart);
    const base = idx >= 0 ? idx : 0;
    const next = EDIT_PART_ORDER[(base + delta + EDIT_PART_ORDER.length) % EDIT_PART_ORDER.length];
    this.selectEditPart(next);
    this.ui.showToast(`パーツ：${PART_NAMES[next]}`, 1000);
  }

  private transformDirByCameraYaw(ix: number, iy: number): { dx: number; dy: number } {
    const yaw = this.world.getActiveCameraYaw();
    const k = Math.round(yaw / (Math.PI / 2));
    const c = Math.round(Math.cos(k * (Math.PI / 2)));
    const s = Math.round(Math.sin(k * (Math.PI / 2)));
    return {
      dx: ix * c + iy * s,
      dy: -ix * s + iy * c,
    };
  }

  // ==================== INPUT & GAMEPAD ====================

  private bindInputEvents(canvas: HTMLCanvasElement): void {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        this.spaceDown = true;
      }

      // Don't hijack typing inside stage name input or text import textarea
      if (
        document.activeElement &&
        (document.activeElement.tagName === 'INPUT' ||
          document.activeElement.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (this.ui.isModalOpen()) {
        if (e.key === 'Escape' || ((e.key === 'm' || e.key === 'M') && this.ui.getModalKind() === 'menu')) {
          e.preventDefault();
          this.closeMenu();
          return;
        }
        const kind = this.ui.getModalKind();
        if (kind === 'stages' || kind === 'edit-stages' || kind === 'menu' || kind === 'clear' || kind === 'confirm-delete') {
          if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
            e.preventDefault();
            this.ui.moveGamepadFocus(0, -1);
            this.audio.play('click');
            return;
          }
          if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
            e.preventDefault();
            this.ui.moveGamepadFocus(0, 1);
            this.audio.play('click');
            return;
          }
          if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
            e.preventDefault();
            this.ui.moveGamepadFocus(-1, 0);
            this.audio.play('click');
            return;
          }
          if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
            e.preventDefault();
            this.ui.moveGamepadFocus(1, 0);
            this.audio.play('click');
            return;
          }
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.ui.activateGamepadFocus();
            return;
          }
        }
        return;
      }

      if (this.mode === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.startGameFromTitle();
        }
        return;
      }

      if (e.key === 'Escape' || e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        this.openMenu();
        return;
      }

      if (this.mode === 'edit' && !this.ui.isModalOpen()) {
        if (e.key >= '1' && e.key <= String(EDIT_PART_ORDER.length)) {
          this.selectEditPart(EDIT_PART_ORDER[Number(e.key) - 1]);
        } else if (e.key === '0') {
          this.resetCamera();
        }
        return;
      }

      if (this.mode !== 'playing' || this.ui.isModalOpen()) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W': {
          e.preventDefault();
          const d = this.transformDirByCameraYaw(0, -1);
          this.move(d.dx, d.dy);
          break;
        }
        case 'ArrowDown':
        case 's':
        case 'S': {
          e.preventDefault();
          const d = this.transformDirByCameraYaw(0, 1);
          this.move(d.dx, d.dy);
          break;
        }
        case 'ArrowLeft':
        case 'a':
        case 'A': {
          e.preventDefault();
          const d = this.transformDirByCameraYaw(-1, 0);
          this.move(d.dx, d.dy);
          break;
        }
        case 'ArrowRight':
        case 'd':
        case 'D': {
          e.preventDefault();
          const d = this.transformDirByCameraYaw(1, 0);
          this.move(d.dx, d.dy);
          break;
        }
        case 'z':
        case 'Z':
        case 'Backspace':
          e.preventDefault();
          this.undo();
          break;
        case 'r':
        case 'R':
          e.preventDefault();
          this.restartStage();
          break;
        case 'l':
        case 'L':
        case 'c':
        case 'C':
          e.preventDefault();
          this.toggleCamera();
          break;
        case '0':
          e.preventDefault();
          this.resetCamera();
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        this.spaceDown = false;
      }
    });

    window.addEventListener('blur', () => {
      this.spaceDown = false;
      this.dragMode = 'none';
      this.lastPaintedIdx = -1;
    });

    // Suppress context menu on canvas for right-click eyedropper & camera orbit
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    // Mouse wheel zoom directly on canvas (ignores UI panels & modals automatically)
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.ui.isModalOpen()) return;
        if (this.mode === 'edit') {
          e.preventDefault();
          const factor = Math.exp(e.deltaY * 0.0012);
          this.world.zoomEditCamera(factor);
          this.syncWindowState();
        } else if (this.mode === 'playing' || this.mode === 'clear') {
          e.preventDefault();
          const factor = Math.exp(e.deltaY * 0.0012);
          this.world.zoomPlayCamera(factor);
          this.syncWindowState();
        }
      },
      { passive: false }
    );

    canvas.addEventListener('pointerdown', (e) => {
      this.audio.unlockAndStartBgm();
      this.ui.clearGamepadFocus();
      this.gpActive = false;

      if (this.mode === 'edit' && !this.ui.isModalOpen()) {
        this.dragStartPos = { x: e.clientX, y: e.clientY };
        this.dragLastPos = { x: e.clientX, y: e.clientY };

        if (e.button === 1 || (e.button === 0 && this.spaceDown) || (e.button === 2 && e.shiftKey)) {
          e.preventDefault();
          this.dragMode = 'edit-pan';
          return;
        }

        const cell = this.world.screenToGridCell(e.clientX, e.clientY);
        if (e.button === 2) {
          // Wait for drag threshold: quick right-click = eyedropper, right-drag = orbit/tilt
          this.dragMode = 'edit-right-pending';
          this.dragStartCell = cell;
          return;
        }

        if (e.button === 0 && cell) {
          this.dragMode = 'edit-paint';
          this.lastPaintedIdx = -1;
          this.editCursor = { ...cell };
          this.world.setEditCursor(this.editCursor);
          this.ui.updateEditCursor(this.editCursor);
          this.paintEditCell(cell);
        }
        return;
      }

      if ((this.mode === 'playing' || this.mode === 'clear') && !this.ui.isModalOpen()) {
        if (e.pointerType === 'touch') {
          if (this.mode === 'playing') {
            this.swipeStart = { x: e.clientX, y: e.clientY };
          }
        } else if (e.button === 0 || e.button === 1 || e.button === 2) {
          if (e.button === 1) e.preventDefault();
          this.dragMode = 'play-orbit';
          this.dragStartPos = { x: e.clientX, y: e.clientY };
          this.dragLastPos = { x: e.clientX, y: e.clientY };
        }
      }
    });

    window.addEventListener('pointermove', (e) => {
      const dx = e.clientX - this.dragLastPos.x;
      const dy = e.clientY - this.dragLastPos.y;
      this.dragLastPos = { x: e.clientX, y: e.clientY };

      if (this.dragMode === 'edit-pan') {
        this.world.panEditCameraByPixels(dx, dy);
        this.syncWindowState();
        return;
      }

      if (this.dragMode === 'edit-right-pending') {
        const dist = Math.hypot(
          e.clientX - this.dragStartPos.x,
          e.clientY - this.dragStartPos.y
        );
        if (dist > 6) {
          this.dragMode = 'edit-orbit';
          this.world.orbitEditCamera(
            -(e.clientX - this.dragStartPos.x) * 0.0075,
            (e.clientY - this.dragStartPos.y) * 0.0065
          );
          this.syncWindowState();
        }
        return;
      }

      if (this.dragMode === 'edit-orbit') {
        this.world.orbitEditCamera(-dx * 0.0075, dy * 0.0065);
        this.syncWindowState();
        return;
      }

      if (this.dragMode === 'play-orbit') {
        this.world.orbitPlayCamera(-dx * 0.0075, dy * 0.0065);
        this.syncWindowState();
        return;
      }

      if (this.mode === 'edit' && !this.ui.isModalOpen()) {
        if (this.dragMode === 'edit-paint' || e.target === canvas) {
          const cell = this.world.screenToGridCell(e.clientX, e.clientY);
          if (cell) {
            this.editCursor = { ...cell };
            this.world.setEditCursor(this.editCursor);
            this.ui.updateEditCursor(this.editCursor);
            if (this.dragMode === 'edit-paint') {
              this.paintEditCell(cell);
            }
          }
        }
      }
    });

    const endPointer = (e: PointerEvent) => {
      if (this.dragMode === 'edit-right-pending' && this.dragStartCell) {
        this.editCursor = { ...this.dragStartCell };
        this.world.setEditCursor(this.editCursor);
        this.ui.updateEditCursor(this.editCursor);
        this.eyedropEditCell(this.dragStartCell);
      }

      this.dragMode = 'none';
      this.dragStartCell = null;
      this.lastPaintedIdx = -1;

      if (this.swipeStart && this.mode === 'playing') {
        const dx = e.clientX - this.swipeStart.x;
        const dy = e.clientY - this.swipeStart.y;
        this.swipeStart = null;
        const dist = Math.hypot(dx, dy);
        if (dist > 28) {
          const dir =
            Math.abs(dx) > Math.abs(dy)
              ? this.transformDirByCameraYaw(dx > 0 ? 1 : -1, 0)
              : this.transformDirByCameraYaw(0, dy > 0 ? 1 : -1);
          this.move(dir.dx, dir.dy);
        }
      }
    };

    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', () => {
      this.dragMode = 'none';
      this.dragStartCell = null;
      this.lastPaintedIdx = -1;
      this.swipeStart = null;
    });
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return;

    this.gpMoveCooldown = Math.max(0, this.gpMoveCooldown - dt);
    this.gpUiCooldown = Math.max(0, this.gpUiCooldown - dt);
    this.gpEditMoveCooldown = Math.max(0, this.gpEditMoveCooldown - dt);

    const pressed = (idx: number): boolean => Boolean(pad.buttons[idx]?.pressed);
    const btnValue = (idx: number): number => {
      const b = pad.buttons[idx];
      if (!b) return 0;
      return typeof b.value === 'number' ? b.value : b.pressed ? 1 : 0;
    };
    const justPressed = (idx: number): boolean => pressed(idx) && !this.gpPrevButtons[idx];

    const lx = pad.axes[0] ?? 0;
    const ly = pad.axes[1] ?? 0;
    const rx = pad.axes[2] ?? 0;
    const ry = pad.axes[3] ?? 0;

    const anyButtonNow = pad.buttons.some((b) => b.pressed);
    const anyAxisNow =
      Math.abs(lx) > 0.35 ||
      Math.abs(ly) > 0.35 ||
      Math.abs(rx) > 0.25 ||
      Math.abs(ry) > 0.25;
    if (anyButtonNow || anyAxisNow) {
      if (!this.gpActive) {
        this.gpActive = true;
        if (this.ui.isModalOpen() || this.mode === 'title') {
          this.ui.initGamepadFocus();
        }
      }
    }

    // Read discrete direction from D-pad (12-15) or Left Stick
    let dirX = 0;
    let dirY = 0;
    if (pressed(12) || ly < -0.52) dirY = -1;
    else if (pressed(13) || ly > 0.52) dirY = 1;
    else if (pressed(14) || lx < -0.52) dirX = -1;
    else if (pressed(15) || lx > 0.52) dirX = 1;

    // 1. UI / Menu / Modal / Title Navigation
    if (this.ui.isModalOpen() || this.mode === 'title') {
      if ((dirX !== 0 || dirY !== 0) && this.gpUiCooldown <= 0) {
        this.audio.unlockAndStartBgm();
        this.ui.moveGamepadFocus(dirX, dirY);
        this.audio.play('click');
        this.gpUiCooldown = 0.17;
      }

      // Stage select pagination with LB (4) / RB (5)
      if (this.ui.getModalKind() === 'stages' || this.ui.getModalKind() === 'edit-stages') {
        if (justPressed(4)) this.ui.pageStageSelect(-1);
        else if (justPressed(5)) this.ui.pageStageSelect(1);
      }

      // A button (0) => Activate focused button/stage card
      if (justPressed(0)) {
        this.audio.unlockAndStartBgm();
        this.ui.activateGamepadFocus();
      } else if (justPressed(9)) {
        // Start button (9): confirm on title, close menu if in menu modal
        this.audio.unlockAndStartBgm();
        if (this.mode === 'title' && !this.ui.isModalOpen()) {
          this.ui.activateGamepadFocus();
        } else if (this.ui.getModalKind() === 'menu') {
          this.closeMenu();
        } else {
          this.ui.activateGamepadFocus();
        }
      }

      // B button (1) => Cancel / Close modal
      if (justPressed(1) && this.ui.isModalOpen()) {
        if (this.ui.getModalKind() === 'clear') {
          if (this.isTestPlay) this.returnToEditMode();
          else this.openStageSelect();
        } else {
          this.closeMenu();
        }
      }

      this.gpPrevButtons = pad.buttons.map((b) => b.pressed);
      return;
    }

    // 2. Editor Mode (No modal open)
    if (this.mode === 'edit') {
      // D-Pad / Left Stick => Move 25x20 grid cursor
      if (dirX !== 0 || dirY !== 0) {
        if (this.gpEditMoveCooldown <= 0) {
          const d = this.transformDirByCameraYaw(dirX, dirY);
          const nx = Math.max(0, Math.min(GRID_W - 1, this.editCursor.x + d.dx));
          const ny = Math.max(0, Math.min(GRID_H - 1, this.editCursor.y + d.dy));
          if (nx !== this.editCursor.x || ny !== this.editCursor.y) {
            this.editCursor = { x: nx, y: ny };
            this.world.setEditCursor(this.editCursor);
            this.ui.updateEditCursor(this.editCursor);
            if (pressed(0)) {
              // Continuous paint while holding A
              this.paintEditCell(this.editCursor);
            }
            this.syncWindowState();
          }
          this.gpEditMoveCooldown = this.gpEditMoveHeld ? 0.075 : 0.19;
          this.gpEditMoveHeld = true;
        }
      } else {
        this.gpEditMoveHeld = false;
        this.gpEditMoveCooldown = 0;
      }

      // A button (0) => Place block at cursor
      if (justPressed(0)) {
        this.audio.unlockAndStartBgm();
        this.lastPaintedIdx = -1;
        this.paintEditCell(this.editCursor);
      }

      // B button (1) => Eyedropper at cursor
      if (justPressed(1)) {
        this.eyedropEditCell(this.editCursor);
      }

      // LB (4) / RB (5) => Cycle block palette
      if (justPressed(4)) this.cycleEditPart(-1);
      if (justPressed(5)) this.cycleEditPart(1);

      // X button (2) => Test Play
      if (justPressed(2)) this.startTestPlay();

      // Y button (3) => Save Stage Modal
      if (justPressed(3)) this.openSaveModal();

      // Select/Back (8) => Reset Editor Camera
      if (justPressed(8)) this.resetCamera();

      // Start (9) => Open Editor Menu
      if (justPressed(9)) this.openMenu();

      // R3 (11) => Toggle Right Stick between Pan/Slide and Orbit/Tilt
      if (justPressed(11)) {
        this.gpEditRightStickMode = this.gpEditRightStickMode === 'pan' ? 'orbit' : 'pan';
        this.audio.play('click');
        this.ui.showToast(
          this.gpEditRightStickMode === 'pan'
            ? '右スティック：視点スライド'
            : '右スティック：視点回転・チルト',
          1400
        );
      }

      // Right Stick => Pan/Slide or Orbit/Tilt camera
      let editCamChanged = false;
      if (Math.abs(rx) > 0.18 || Math.abs(ry) > 0.18) {
        const sx = Math.abs(rx) > 0.18 ? rx : 0;
        const sy = Math.abs(ry) > 0.18 ? ry : 0;
        if (this.gpEditRightStickMode === 'pan') {
          this.world.panEditCameraByStick(sx, sy, dt);
        } else {
          this.world.orbitEditCamera(-sx * 2.0 * dt, sy * 1.45 * dt);
        }
        editCamChanged = true;
      }

      // LT (6) / RT (7) => Zoom Out / Zoom In
      const lt = btnValue(6);
      const rt = btnValue(7);
      if (lt > 0.1) {
        this.world.zoomEditCamera(Math.exp(lt * 1.35 * dt));
        editCamChanged = true;
      }
      if (rt > 0.1) {
        this.world.zoomEditCamera(Math.exp(-rt * 1.35 * dt));
        editCamChanged = true;
      }
      if (editCamChanged) {
        this.syncWindowState();
      }

      this.gpPrevButtons = pad.buttons.map((b) => b.pressed);
      return;
    }

    // 3. Game Mode (Playing, no modal open)
    if (this.mode === 'playing') {
      // A button (0) or Start (9) => Open Menu
      if (justPressed(0) || justPressed(9)) {
        this.openMenu();
      }
      // B button (1) => 1-step Undo
      if (justPressed(1)) {
        this.undo();
      }
      // LB (4) => Toggle Camera Mode (Top-Down <-> Third-Person)
      if (justPressed(4)) {
        this.toggleCamera();
      }
      // Y button (3) => Restart Stage
      if (justPressed(3)) {
        this.restartStage();
      }
      // X button (2) => Return to Edit in test play, else reset camera
      if (justPressed(2)) {
        if (this.isTestPlay) this.returnToEditMode();
        else this.resetCamera();
      }
      // RB (5) / Select (8) / R3 (11) => Reset Play Camera
      if (justPressed(5) || justPressed(8) || justPressed(11)) {
        this.resetCamera();
      }

      // Right Stick => Orbit / Tilt Play Camera
      let playCamChanged = false;
      if (Math.abs(rx) > 0.18 || Math.abs(ry) > 0.18) {
        const sx = Math.abs(rx) > 0.18 ? rx : 0;
        const sy = Math.abs(ry) > 0.18 ? ry : 0;
        this.world.orbitPlayCamera(-sx * 2.1 * dt, sy * 1.45 * dt);
        playCamChanged = true;
      }

      // LT (6) / RT (7) => Zoom Out / Zoom In
      const lt = btnValue(6);
      const rt = btnValue(7);
      if (lt > 0.1) {
        this.world.zoomPlayCamera(Math.exp(lt * 1.35 * dt));
        playCamChanged = true;
      }
      if (rt > 0.1) {
        this.world.zoomPlayCamera(Math.exp(-rt * 1.35 * dt));
        playCamChanged = true;
      }
      if (playCamChanged) {
        this.syncWindowState();
      }

      // Movement via D-pad (12-15) or Left Stick (camera-yaw aligned)
      if ((dirX !== 0 || dirY !== 0) && this.gpMoveCooldown <= 0) {
        const d = this.transformDirByCameraYaw(dirX, dirY);
        this.move(d.dx, d.dy);
        this.gpMoveCooldown = 0.19;
      }
    }

    this.gpPrevButtons = pad.buttons.map((b) => b.pressed);
  }

  // ==================== WINDOW.GAME HANDLE ====================

  private syncWindowState(): void {
    if (!window.game) return;
    const cam = this.world.getCameraDebugState();
    window.game.state = {
      screen: this.mode === 'title' ? 'title' : 'playing',
      mode: this.mode,
      cameraMode: this.cameraMode,
      stageId: this.currentStage.id,
      stageName: this.currentStage.name,
      score: this.countBoxesOnTarget(),
      moves: this.moves,
      boxesOnTarget: this.countBoxesOnTarget(),
      totalBoxes: this.boxes.length,
      lives: 1,
      player: { x: this.player.x, y: this.player.y },
      customStageCount: this.save.customStages.length,
      unlockedBuiltInCount: this.save.unlockedBuiltInCount,
      clearedStageIds: [...this.save.clearedStageIds],
      editCursor: this.mode === 'edit' ? { ...this.editCursor } : null,
      editingStageId: this.editingStageId,
      editingStageName: this.editingStageName,
      selectedPart: this.selectedPart,
      cameraZoom: Number(cam.zoom.toFixed(3)),
      cameraYaw: Number(cam.yaw.toFixed(3)),
      cameraPitch: Number(cam.pitch.toFixed(3)),
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        mode: 'title',
        cameraMode: 'topdown',
        stageId: BUILT_IN_STAGES[0].id,
        stageName: BUILT_IN_STAGES[0].name,
        score: 0,
        moves: 0,
        boxesOnTarget: 0,
        totalBoxes: 0,
        lives: 1,
        player: { x: 0, y: 0 },
        customStageCount: 0,
        unlockedBuiltInCount: 1,
        clearedStageIds: [],
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      move: (dx: number, dy: number) => this.move(dx, dy),
      undo: () => this.undo(),
      restart: () => this.restartStage(),
      toggleCamera: () => this.toggleCamera(),
      openEditMode: () => this.enterEditMode(),
      openStageSelect: () => this.openStageSelect(),
      openEditStageSelect: () => this.openEditStageSelect(),
    };
  }
}

new RobotWarehouseGame();
