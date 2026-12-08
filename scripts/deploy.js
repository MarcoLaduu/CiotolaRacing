// Pubblica CiotolaRacing su GitHub Pages: compila in docs/, fa commit e push.
// Uso: npm run deploy            (messaggio con data e ora)
//      npm run deploy -- "testo" (messaggio a scelta)
import { execSync } from 'node:child_process';

const msg = process.argv.slice(2).join(' ') ||
  'Aggiornamento ' + new Date().toLocaleString('it-IT');
const run = (cmd) => { console.log('> ' + cmd); execSync(cmd, { stdio: 'inherit' }); };

try {
  run('npm run build');
  run('git add -A');
  try { run(`git commit -m "${msg.replace(/"/g, "'")}"`); }
  catch { console.log('Niente di nuovo da salvare, faccio solo il push.'); }
  run('git push');
  console.log('\nFatto! Il gioco sarà aggiornato tra circa un minuto su:');
  console.log('https://marcoladuu.github.io/CiotolaRacing/');
} catch (e) {
  console.error('\nDeploy non riuscito: controlla il messaggio qui sopra.');
  process.exit(1);
}
