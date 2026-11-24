const http = require('http');

http.get('http://localhost:3000', (res) => {
    let data = '';
    res.on('data', (chunk) => {
        data += chunk;
    });
    res.on('end', () => {
        if (data.includes('Doctor Login')) {
            console.log('SUCCESS: "Doctor Login" found in response.');
        } else {
            console.log('FAILURE: "Doctor Login" NOT found in response.');
        }
    });
}).on('error', (err) => {
    console.log('Error: ' + err.message);
});
