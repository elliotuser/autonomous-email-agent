const Imap = require('imap');

const imap = new Imap({
  user: 'philippkloos1@outlook.com',
  password: 'faeqfluoppmofmll',
  host: 'outlook.office365.com',
  port: 993,
  tls: true,
  tlsOptions: { rejectUnauthorized: false },
  connTimeout: 5000,
  authTimeout: 5000,
  debug: (msg) => console.log('DEBUG:', msg),
});

imap.on('error', (err) => {
  console.error('IMAP ERROR:', err.message);
  console.error('Full error:', err);
  process.exit(1);
});

imap.on('ready', () => {
  console.log('✅ Connected and authenticated!');
  imap.end();
  process.exit(0);
});

console.log('Attempting to connect...');
imap.openBox('INBOX', false, (err) => {
  if (err) {
    console.error('Failed to open INBOX:', err.message);
    imap.end();
    process.exit(1);
  }
  console.log('✅ INBOX opened');
  imap.end();
  process.exit(0);
});

imap.connect();
