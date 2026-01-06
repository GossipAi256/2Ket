const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

async function run(){
  const dataPath = path.join(__dirname, 'data.json');
  const data = JSON.parse(fs.readFileSync(dataPath,'utf8'));
  const pass = await bcrypt.hash('adminpass', 10);
  data.users.push({ id: 'admin-1', name: '2Ket Admin', email: 'admin@2ket.local', passwordHash: pass, role: 'admin', verifiedLevel: 3, walletBalance:0, rating:5, createdAt: Date.now() });
  data.listings.push({ id: 'sample-1', title: 'Used iPhone 11', description: 'Good condition', price: 5000000, category: 'Phones', city: 'Kampala', condition: 'Good', images: [], sellerId: 'admin-1', views: 0, status: 'active', createdAt: Date.now() });
  fs.writeFileSync(dataPath, JSON.stringify(data,null,2));
  console.log('sample data added');
}
run();
