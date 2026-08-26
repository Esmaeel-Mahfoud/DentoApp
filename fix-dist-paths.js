const fs = require('fs');
const path = require('path');

const indexPath = path.join(__dirname, 'dist', 'index.html');

if (fs.existsSync(indexPath)) {
  let content = fs.readFileSync(indexPath, 'utf8');
  
  // Replace absolute paths with relative paths
  // E.g., src="/_expo/..." -> src="./_expo/..."
  // E.g., href="/assets/..." -> href="./assets/..."
  let updatedContent = content
    .replace(/src="\//g, 'src="./')
    .replace(/href="\//g, 'href="./');

  fs.writeFileSync(indexPath, updatedContent, 'utf8');
  console.log('✓ Successfully converted absolute paths in dist/index.html to relative paths for local offline/Electron usage.');
} else {
  console.error('✖ Error: dist/index.html not found! Please run "npm run build" first.');
}
