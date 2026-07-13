const fs = require('fs');
const content = fs.readFileSync('/skills/system_skills/firebase-skill/SKILL.md', 'utf8');
const lines = content.split('\n');
const matchingLines = lines.filter(line => line.toLowerCase().includes('storage'));
console.log(matchingLines.join('\n'));
