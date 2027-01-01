/** Raw runtime RGBA atlas dump for an auditable visual swatch contact sheet. */
import fs from 'node:fs';import {finishAtlas} from '../../game/src/v11/surface-finish.js';
fs.writeFileSync(process.argv[2],finishAtlas().image.data);
