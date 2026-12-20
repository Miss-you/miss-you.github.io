#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const toolDir = resolve(rootDir, 'tools/world-hero');
const distBundle = resolve(toolDir, 'dist/world-hero.js');
const targetBundle = resolve(rootDir, 'assets/js/world-hero/world-hero.js');

execFileSync('npm', ['run', 'build'], {
  cwd: toolDir,
  stdio: 'inherit',
});

mkdirSync(dirname(targetBundle), { recursive: true });
copyFileSync(distBundle, targetBundle);
console.log(`Built world-hero bundle -> ${targetBundle}`);
