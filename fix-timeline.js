import fs from 'fs';

let content = fs.readFileSync('src/App.jsx', 'utf8');

// Replace both instances of Interview Outcome
content = content.replace(
  /{ id: 'Interview Outcome', label: 'Interview Outcome', icon: '.*?' },/g,
  '{ id: \'Interview Outcome - Not Selected\', label: \'Not Selected\', icon: \'❌\' },\n      { id: \'Interview Outcome - Selected\', label: \'Selected\', icon: \'🎯\' },'
);

fs.writeFileSync('src/App.jsx', content);
console.log('Timeline updated successfully');
