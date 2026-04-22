const { ImapFlow } = require('imapflow');

async function test() {
  const client = new ImapFlow({
    host: 'imap.ionos.de',
    port: 993,
    secure: true,
    auth: {
      user: 'philipp@familie-kloos.com',
      pass: 'phil29011307'
    }
  });

  try {
    await client.connect();
    console.log('✅ Connected to IONOS!');
    
    const mailbox = await client.mailboxOpen('INBOX');
    console.log(`✅ INBOX opened - ${mailbox.exists} messages`);
    
    await client.logout();
    console.log('✅ Authentication successful!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

test();
