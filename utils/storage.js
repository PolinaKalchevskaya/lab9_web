const fs = require('fs').promises;
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/db.json');

async function readDB() {
    try {
        const data = await fs.readFile(DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') {
            await writeDB({ equipment: [] });
            return { equipment: [] };
        }
        throw error;
    }
}

async function writeDB(data) {
    await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

async function getAllItems() {
    const db = await readDB();
    return db.equipment;
}

async function getItemById(id) {
    const items = await getAllItems();
    return items.find(item => item.id === id);
}

async function addItem(item) {
    const items = await getAllItems();
    const newId = items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1;
    const newItem = { id: newId, ...item };
    items.push(newItem);
    await writeDB({ equipment: items });
    return newItem;
}

async function updateItem(id, updatedData) {
    const items = await getAllItems();
    const index = items.findIndex(item => item.id === id);
    if (index === -1) return null;
    
    items[index] = { ...items[index], ...updatedData, id: id };
    await writeDB({ equipment: items });
    return items[index];
}

async function deleteItem(id) {
    const items = await getAllItems();
    const newItems = items.filter(item => item.id !== id);
    if (newItems.length === items.length) return false;
    
    await writeDB({ equipment: newItems });
    return true;
}

module.exports = {
    getAllItems,
    getItemById,
    addItem,
    updateItem,
    deleteItem
};