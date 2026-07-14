const fs = require('fs');
const path = require('path');

function initDb() {
  const dbPath = path.resolve(__dirname, '../../data.json');
  console.log(`Initializing JSON-based database at: ${dbPath}`);
  
  if (!fs.existsSync(dbPath)) {
    const initialData = {
      jobs: [],
      candidates: [],
      match_results: []
    };
    fs.writeFileSync(dbPath, JSON.stringify(initialData, null, 2), 'utf8');
    console.log('JSON database successfully initialized.');
  } else {
    console.log('JSON database already exists. Skipping initialization.');
  }
}

if (require.main === module) {
  initDb();
}

module.exports = initDb;
