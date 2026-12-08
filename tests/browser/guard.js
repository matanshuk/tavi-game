// Hard overall timeout for a browser test script (a hang must fail fast, not eat the CI job): require('./guard') as the first line.
// Prints the last line the script logged (the step it was on) and exits 1. Default 180 s; TAVI_TEST_TIMEOUT=seconds to change it.
const secs = +process.env.TAVI_TEST_TIMEOUT || 180;
let last = '(nothing logged yet)';
const log = console.log;
console.log = (...a) => { last = a.join(' ').slice(0, 300); log(...a); };
setTimeout(() => { log('TIMEOUT: ' + require('path').basename(process.argv[1]) + ' did not finish in ' + secs + ' s. Last step logged: ' + last); process.exit(1); }, secs * 1000).unref();
