
import { getEmailProvider } from './src/integrations/email/index.js';

async function main() {
  const emailProvider = getEmailProvider();

  await emailProvider.send({
    to: 'ankuushrivastav2074@gmail.com',
    subject: 'DevDesk Email Test',
    html: '<h1>It works!</h1><p>DevDesk can send emails through Resend.</p><p>Hey Riyaaaa 😂, congratulations! You\'ve officially been selected as my unpaid QA tester. 🧪</p>\n' +
        '\n' +
        '<p>If you\'re reading this, my email system works. If not, well... you\'re probably the bug. 💀😂</p>\n' +
        '\n' +
        '<p>Cheers,<br>\n' +
        'Anurag — Developer by passion, debugger by suffering. ☕💻</p>',
    text: 'It works! DevDesk can send emails through Resend.',
  });

  console.log('Email request completed successfully.');
}

main().catch((error) => {
  console.error('Email test failed:', error);
  process.exitCode = 1;
});
