const https = require('https');

function testRegister() {
  const data = JSON.stringify({
    email: "testuser1@example.com",
    password: "strongPassword123",
    full_name: "Test User"
  });

  const options = {
    hostname: 'zerobacklogdbserver.tail2ad1a8.ts.net',
    port: 8443,
    path: '/auth/register',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length
    },
    rejectUnauthorized: false
  };

  const req = https.request(options, res => {
    let body = '';
    res.on('data', d => {
      body += d;
    });
    res.on('end', () => {
      console.log(`Response for /auth/register (${res.statusCode}):`, body);
    });
  });

  req.on('error', error => {
    console.error(`Error for /auth/register:`, error);
  });

  req.write(data);
  req.end();
}

testRegister();
