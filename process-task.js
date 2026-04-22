const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');

async function processTasks() {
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
    const mailbox = await client.mailboxOpen('INBOX');
    
    console.log(`\n📧 Checking ${mailbox.exists} emails for Claude Task...`);
    
    // Get the most recent email
    const msg = await client.fetchOne(mailbox.exists, { source: true });
    if (!msg || !msg.source) {
      console.log('No email found');
      await client.logout();
      return;
    }

    const parsed = await simpleParser(msg.source);
    
    console.log(`\n✅ Found Email:`);
    console.log(`   From: ${parsed.from?.text}`);
    console.log(`   Subject: ${parsed.subject}`);
    console.log(`   Body:\n${parsed.text || parsed.html}`);
    
    await client.logout();
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

processTasks();
