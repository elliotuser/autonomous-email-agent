const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

// Load env
const envPath = path.join(__dirname, '.env');
const envContent = fs.readFileSync(envPath, 'utf-8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    env[match[1].trim()] = match[2].trim();
  }
});

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: parseInt(env.SMTP_PORT),
  secure: false,
  requireTLS: true,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASSWORD,
  },
});

// File paths
const crealogDir = '/home/philipp/Dropbox/Programming/CreaLog Website Redesign';
const attachments = [
  {
    filename: 'crealog-website-professional.html',
    path: path.join(crealogDir, 'crealog-website-professional.html'),
  },
  {
    filename: 'crealog_logo.svg',
    path: path.join(crealogDir, 'crealog_logo.svg'),
  },
  {
    filename: 'team-kloos.webp',
    path: path.join(crealogDir, 'team-kloos.webp'),
  },
  {
    filename: 'team-plannerer.webp',
    path: path.join(crealogDir, 'team-plannerer.webp'),
  },
  {
    filename: 'team-appel.webp',
    path: path.join(crealogDir, 'team-appel.webp'),
  },
  {
    filename: 'team-birkhold.webp',
    path: path.join(crealogDir, 'team-birkhold.webp'),
  },
];

const mailOptions = {
  from: 'philipp@familie-kloos.com',
  to: 'michael.kloos@crealog.com, philipp@familie-kloos.com',
  subject: 'CreaLog Website Redesign - Modern Professional Version',
  html: `<p>Dear Michael and Philipp,</p>

<p>I've completed a comprehensive redesign of the CreaLog website based on an audit of the current site. This redesign addresses the key issues identified and modernizes the overall presentation.</p>

<h3>What's Included:</h3>

<p><strong>✅ Professional HTML5 Website</strong> (crealog-website-professional.html)</p>
<ul>
<li>Clean, contemporary design with monotone color palette (navy blue, white, yellow, black)</li>
<li>Two-tier navigation header with info links and main navigation</li>
<li>Hero section with clear value proposition and CTAs</li>
<li>Product showcase with 3 key solutions (Bots & AI, Products & Solutions, Platform & Technologies)</li>
<li>Client testimonials section (Swisscom, 123live, A1 Telekom)</li>
<li>About section with company information</li>
<li>Blog/News section with featured articles</li>
<li>Leadership team section with photos</li>
<li>Professional contact form</li>
<li>Footer with organized links</li>
</ul>

<p><strong>✅ Visual Elements</strong></p>
<ul>
<li>Official CreaLog logo (SVG format)</li>
<li>Professional team member photos (Michael Kloos, Dr. Bernd Plannerer, Stefanie Appel, Dr. Marcel Birkhold)</li>
<li>Font Awesome professional icons (6.4.0)</li>
<li>AOS (Animate On Scroll) animations for modern interactions</li>
<li>Responsive design for all devices</li>
<li>Professional shadows and smooth transitions</li>
</ul>

<p><strong>✅ Design Features</strong></p>
<ul>
<li>Modern monotone color scheme: Navy Blue (#1a2d4d), Yellow (#f4c430), with grayscale accents</li>
<li>Professional typography and spacing</li>
<li>Smooth animations and hover effects</li>
<li>Dark blue contact section with yellow submit button</li>
<li>Light gray background for team and blog sections</li>
<li>Professional card-based layouts</li>
</ul>

<p><strong>How to Use:</strong></p>
<ol>
<li>Open the HTML file in a browser</li>
<li>All external assets (logo, photos) are in the same folder</li>
<li>The site is fully responsive and works on all devices</li>
<li>No backend required - it's a static HTML template</li>
</ol>

<p><strong>Key Improvements Over Current Site:</strong></p>
<ul>
<li>Clear, jargon-free value proposition above the fold</li>
<li>Proper hero section with compelling visuals</li>
<li>Modern, contemporary visual design (not dated)</li>
<li>Professional team visibility building trust</li>
<li>Multiple CTAs throughout the page</li>
<li>Proper information hierarchy</li>
<li>No accidental whitespace or layout bugs</li>
<li>Single consolidated navigation</li>
</ul>

<p>The design maintains authenticity by using real company information, actual customer references, and professional photos of your leadership team.</p>

<p>Best regards,<br>Claude Code Design Team</p>`,
  attachments,
};

transporter.sendMail(mailOptions, (error, info) => {
  if (error) {
    console.error('❌ Error sending email:', error);
    process.exit(1);
  } else {
    console.log('✅ Email sent successfully!');
    console.log('Message ID:', info.messageId);
    process.exit(0);
  }
});
