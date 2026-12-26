import Phaser from 'phaser';
import { music } from '../audio/music';
import { EditorView } from '../editor/EditorView';
import { hasSharedLevel, takeSharedLevel } from '../editor/sharedLink';
import { setTouchControlsVisible } from '../touch';

/**
 * The level editor. Its screens are web page elements laid over the game (EditorView): they need text fields,
 * scrolling lists and the whole window. The view is kept while a level is tried, so undo and position survive.
 */
export class EditorScene extends Phaser.Scene {
  private view: EditorView | null = null;

  constructor() {
    super('editor');
  }

  create(): void {
    music.stop();
    setTouchControlsVisible(false);
    // Played levels make Phaser swallow keys such as Space, which are needed for typing here.
    this.input.keyboard?.disableGlobalCapture();
    this.view ??= new EditorView({
      image: (key) => this.textures.get(key).getSourceImage() as HTMLCanvasElement,
      play: (level) => {
        music.unlock();
        this.scene.start('stage', { custom: level });
      },
      quit: () => this.scene.start('title'),
    });
    this.view.show();
    if (hasSharedLevel()) this.view.addShared(takeSharedLevel());
    this.events.once('shutdown', () => {
      this.view?.hide();
      this.input.keyboard?.enableGlobalCapture();
      setTouchControlsVisible(true);
    });
  }
}
