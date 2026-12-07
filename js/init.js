// Thứ tự gắn sự kiện giữ đúng thứ tự trong bản một-file cũ.
import { init as i0 } from './ui/canvas-input.js';
import { init as i1 } from './ui/modal.js';
import { init as i2 } from './ui/settings.js';
import { init as i3 } from './ui/help.js';
import { init as i4 } from './ui/toolbar.js';
import { init as i5 } from './ui/tooltip.js';

export function init() {
  i0();
  i1();
  i2();
  i3();
  i4();
  i5();
}
