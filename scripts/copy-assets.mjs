import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'src/nodes/UseFlowApi/useflowapi.svg');
const dest = resolve(root, 'dist/nodes/UseFlowApi/useflowapi.svg');
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
