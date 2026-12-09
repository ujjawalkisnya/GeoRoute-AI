const { spawn } = require('child_process');
const path = require('path');

const SOLVER_PATH = path.join(
  __dirname, '..', 'solver',
  process.platform === 'win32' ? 'solver.exe' : 'solver'
);

function runSolver(places) {
  return new Promise((resolve, reject) => {
    const child = spawn(SOLVER_PATH);
    let out = '';
    let err = '';

    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', (e) => reject(new Error('Solver start nahi hua: ' + e.message)));

    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(err.trim() || 'Solver fail hua'));
      try {
        resolve(JSON.parse(out));
      } catch (e) {
        reject(new Error('Solver ka output samajh nahi aaya'));
      }
    });

    const lines = places.map((p) => `${p.lat} ${p.lon}`).join('\n');
    child.stdin.write(`${places.length}\n${lines}\n`);
    child.stdin.end();
  });
}

module.exports = { runSolver };