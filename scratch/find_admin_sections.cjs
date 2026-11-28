const fs = require('fs');
const path = require('path');

const adminFilePath = path.join(__dirname, '..', 'src', 'app', 'components', 'AdminPage.tsx');
const code = fs.readFileSync(adminFilePath, 'utf8');
const lines = code.split('\n');

console.log('Searching for "campaign" in AdminPage.tsx...');
lines.forEach((line, idx) => {
  if (line.includes("'campaign'") || line.includes('"campaign"')) {
    console.log(`Line ${idx + 1}: ${line.trim()}`);
  }
});

console.log('\nSearching for "leads" in AdminPage.tsx...');
lines.forEach((line, idx) => {
  if (line.includes("'leads'") || line.includes('"leads"')) {
    console.log(`Line ${idx + 1}: ${line.trim()}`);
  }
});
