// MarketPulse India v0.5.1
// Persistent Database Storage

const STORAGE_KEYS = {
    stocks: "marketpulse_stocks",
    industries: "marketpulse_industries"
};


// Save a database

function saveDatabase(key, data) {

    try {

        localStorage.setItem(
            key,
            JSON.stringify({
                updatedAt: new Date().toISOString(),
                data: data
            })
        );

        return true;

    } catch (error) {

        console.error("Storage failed:", error);

        return false;

    }

}


// Retrieve a database

function loadDatabase(key) {

    try {

        const saved = localStorage.getItem(key);

        if (!saved) return [];

        const parsed = JSON.parse(saved);

        return Array.isArray(parsed.data)
            ? parsed.data
            : [];

    } catch (error) {

        console.error("Database recovery failed:", error);

        return [];

    }

}


// Remove a database

function removeDatabase(key) {

    localStorage.removeItem(key);

}
