import fs from 'fs';
import path from 'path';

const IGNORED_DIRS = new Set(['node_modules', 'dist', '.git', '.github', 'assets']);
const IGNORED_FILES = new Set(['package-lock.json', 'claude_project_context.md', 'bundle-for-claude.js']);
const EXTENSIONS_TO_INCLUDE = new Set(['.ts', '.tsx', '.js', '.jsx', '.json', '.html', '.css', '.md', '.rules']);

function traverseDirectory(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      if (!IGNORED_DIRS.has(file)) {
        traverseDirectory(filePath, fileList);
      }
    } else {
      if (!IGNORED_FILES.has(file)) {
        const ext = path.extname(file);
        if (EXTENSIONS_TO_INCLUDE.has(ext) || file.startsWith('.')) {
          fileList.push(filePath);
        }
      }
    }
  }
  return fileList;
}

function generateContext() {
  const rootDir = process.cwd();
  console.log(`Bundling files in: ${rootDir}`);
  const allFiles = traverseDirectory(rootDir);
  
  let markdown = `# AI Interior Workspace - Codebase Context\n\n`;
  markdown += `This file contains the full codebase structure and contents of the **AI-Interior-Workspace** project. It is optimized for Claude or other LLMs to understand the codebase context.\n\n`;
  
  markdown += `## Project Structure\n\`\`\`text\n`;
  
  // Create a visual tree structure
  const relativeFiles = allFiles.map(f => path.relative(rootDir, f).replace(/\\/g, '/'));
  relativeFiles.sort();
  
  // Simple tree representation
  const tree = {};
  for (const file of relativeFiles) {
    const parts = file.split('/');
    let current = tree;
    for (const part of parts) {
      if (!current[part]) {
        current[part] = {};
      }
      current = current[part];
    }
  }
  
  function printTree(node, prefix = '') {
    let result = '';
    const keys = Object.keys(node).sort();
    keys.forEach((key, index) => {
      const isLast = index === keys.length - 1;
      const connector = isLast ? '└── ' : '├── ';
      result += `${prefix}${connector}${key}\n`;
      const isDir = Object.keys(node[key]).length > 0;
      if (isDir) {
        const childPrefix = prefix + (isLast ? '    ' : '│   ');
        result += printTree(node[key], childPrefix);
      }
    });
    return result;
  }
  
  markdown += printTree(tree);
  markdown += `\`\`\`\n\n`;
  
  markdown += `## File Contents\n\n`;
  
  for (const filePath of allFiles) {
    const relativePath = path.relative(rootDir, filePath).replace(/\\/g, '/');
    const content = fs.readFileSync(filePath, 'utf8');
    const ext = path.extname(filePath).replace('.', '');
    const lang = ext === 'tsx' || ext === 'ts' ? 'typescript' : ext === 'json' ? 'json' : ext === 'html' ? 'html' : ext === 'css' ? 'css' : ext === 'rules' ? 'javascript' : 'text';
    
    markdown += `### File: \`${relativePath}\`\n\n`;
    markdown += `\`\`\`${lang}\n`;
    markdown += content;
    markdown += `\n\`\`\`\n\n---\n\n`;
  }
  
  fs.writeFileSync('claude_project_context.md', markdown, 'utf8');
  console.log('Success: Generated claude_project_context.md');
}

generateContext();
