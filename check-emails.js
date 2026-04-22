const { ImapFlow } = require('imapflow');

async function checkEmails() {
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
    
    // Get the 5 most recent emails
    const messages = [];
    for (let i = mailbox.exists; i > Math.max(mailbox.exists - 5, 0); i--) {
      const msg = await client.fetchOne(i, { envelope: true });
      if (msg && msg.envelope) {
        messages.push({
          num: i,
          from: msg.envelope.from?.[0]?.address || 'unknown',
          subject: msg.envelope.subject || '(no subject)',
          date: msg.envelope.date
        });
      }
    }
    
    console.log('5 Newest Emails:');
    console.log('================');
    messages.forEach((msg, idx) => {
      console.log(`${idx + 1}. From: ${msg.from}`);
      console.log(`   Subject: ${msg.subject}`);
      console.log(`   Date: ${msg.date}`);
      console.log('');
    });
    
    await client.logout();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

checkEmails();
