import type { ProgramPaketi } from './types';

declare global {
  var __ogretmenNeredeProgram: ProgramPaketi | null | undefined;
}

export function getActiveProgram(): ProgramPaketi | null {
  return globalThis.__ogretmenNeredeProgram ?? null;
}

export function setActiveProgram(program: ProgramPaketi): void {
  globalThis.__ogretmenNeredeProgram = program;
}

export function clearActiveProgram(): void {
  globalThis.__ogretmenNeredeProgram = null;
}
