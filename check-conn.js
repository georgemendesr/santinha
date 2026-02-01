
// check-conn.js
console.log('Node version:', process.version);

async function check(url) {
    try {
        console.log(`Checking ${url}...`);
        const res = await fetch(url, { method: 'HEAD' });
        console.log(`✅ ${url} is reachable. Status: ${res.status}`);
    } catch (e) {
        console.log(`❌ ${url} failed: ${e.message}`);
        if (e.cause) console.log('Cause:', e.cause);
    }
}

async function run() {
    await check('https://www.google.com');
    await check('https://uyyvncbfqvhoevpgtugp.supabase.co');
}

run();
