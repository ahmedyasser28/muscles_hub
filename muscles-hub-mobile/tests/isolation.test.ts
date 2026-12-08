import { execSync } from 'child_process';
import path from 'path';

describe('Milestone 1 — Strict Project Isolation', () => {
  it('confirms that no existing web, backend, or database files were modified', () => {
    // Run git status from repository root
    const rootDir = path.resolve(__dirname, '../..');
    const gitStatusOutput = execSync('git status --porcelain', { cwd: rootDir, encoding: 'utf-8' });

    const lines = gitStatusOutput.split('\n').filter(Boolean);
    
    // Check that no tracked existing files were modified (status code ' M')
    const modifiedFiles = lines.filter((line: string) => line.startsWith(' M ') || line.startsWith('M '));
    expect(modifiedFiles).toHaveLength(0);
  });
});
