const fs = require('fs');
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

// Parse .env.local manually
const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) env[key.trim()] = value.trim();
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Error: Missing Supabase credentials in .env.local");
    process.exit(1);
}

const USERS = [
    { id: 'dhiki', email: 'dhiki@teamtrack.id', name: 'Dhiki Teguh', role: 'Social Media Research' },
    { id: 'evan', email: 'evan@teamtrack.id', name: 'Evan Helga', role: 'Engineer Development' },
    { id: 'hernanda', email: 'hernanda@teamtrack.id', name: 'Hernanda Ramon', role: 'Graphic Designer' },
    { id: 'aditya', email: 'aditya@teamtrack.id', name: 'Aditya', role: 'Copywriter' },
    { id: 'rachmad', email: 'rachmad@teamtrack.id', name: 'Rachmad', role: 'Pentester' },
    { id: 'winadi', email: 'winadi@teamtrack.id', name: 'Winadi', role: 'Administration' },
    { id: 'admin', email: 'admin@teamtrack.id', name: 'Admin', role: 'Admin' },
];

async function seed() {
    console.log("Seeding members via REST API...");

    for (const user of USERS) {
        const payload = {
            id: user.id,
            name: user.name,
            role: user.role,
            email: user.email,
            bio: `${user.role} at Tim Hore. CO`,
            avatar: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${user.id}`
        };

        try {
            const response = await fetch(`${supabaseUrl}/rest/v1/members`, {
                method: 'POST',
                headers: {
                    'apikey': supabaseKey,
                    'Authorization': `Bearer ${supabaseKey}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=merge-duplicates'
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const error = await response.text();
                console.error(`Error seeding ${user.name}: ${error}`);
            } else {
                console.log(`Successfully seeded ${user.name}`);
            }
        } catch (err) {
            console.error(`Network error seeding ${user.name}: ${err.message}`);
        }
    }
    console.log("Seeding completed.");
}

seed();
