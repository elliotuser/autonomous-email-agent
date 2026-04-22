const { ImapFlow } = require('imapflow');

async function test() {
  const client = new ImapFlow({
    host: 'outlook.office365.com',
    port: 993,
    secure: true,
    auth: {
      user: 'philippkloos1@outlook.com',
      pass: 'imwkywpmljkcavde'
    }
  });

  try {
    await client.connect();
    console.log('✅ Connected to Outlook!');
    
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
