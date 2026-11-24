const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

async function setupAdmin() {
    const doctorsPath = path.join(__dirname, 'data', 'doctors.json');
    const doctors = require(doctorsPath);

    const hashedPassword = await bcrypt.hash('password', 10);

    // Update admin user
    const admin = doctors.find(d => d.username === 'admin');
    if (admin) {
        admin.password = hashedPassword;
        fs.writeFileSync(doctorsPath, JSON.stringify(doctors, null, 4));
        console.log('Admin password updated successfully.');
    } else {
        console.error('Admin user not found.');
    }
}

setupAdmin();
