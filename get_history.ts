import { execSync } from 'child_process';
import * as fs from 'fs';

try {
  // Let's quote the files properly
  console.log("=== Git Log ===");
  const log = execSync('git log --oneline -n 10 "app/(tabs)/profile.tsx"').toString();
  console.log(log);

  // Let's get the commits and search for one before the messy automated commits.
  // Actually let's list all commits.
  const allCommits = execSync('git log --oneline').toString().split('\n');
  console.log("=== Recent Commits ===");
  console.log(allCommits.slice(0, 15).join('\n'));

  // Let's try to query various commits to find the original template modal code
  for (let i = 1; i <= 6; i++) {
    try {
      console.log(`=== Show HEAD~${i} ===`);
      const content = execSync(`git show "HEAD~${i}:app/(tabs)/profile.tsx"`).toString();
      fs.writeFileSync(`profile_backup_${i}.tsx`, content);
      console.log(`Saved HEAD~${i} backup successfully`);
    } catch (err: any) {
      console.log(`Failed to show HEAD~${i}:`, err.message);
    }
  }

} catch (error: any) {
  console.error("Error running git:", error.message);
}
