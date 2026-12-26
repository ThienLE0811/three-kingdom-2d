/** Nối lựa chọn âm thanh đã lưu với tiếng trận và nhạc nền. */
import { setMuted, unlockAudio } from '../audio';
import { setMusicOn } from '../music';
import { persist, save } from '../save';

export function applySound(): void {
  setMuted(save.muted);
  setMusicOn(save.music && !save.muted);
}

export const musicOn = () => save.music && !save.muted;

function chose(): void {
  applySound();
  unlockAudio();
  persist();
}

export function toggleSound(): void {
  save.muted = !save.muted;
  chose();
}

/** Bấm nhạc lúc đang tắt tiếng thì mở luôn tiếng, nếu không nút sẽ như bị hỏng. */
export function toggleMusic(): void {
  save.music = !musicOn();
  if (save.music) save.muted = false;
  chose();
}
