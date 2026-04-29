const express = require('express');
const router = express.Router();
const storage = require('../utils/storage');

router.get('/', async (req, res) => {
    try {
        const items = await storage.getAllItems();
        res.json(items);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const item = await storage.getItemById(id);
        if (!item) {
            return res.status(404).json({ error: 'Equipment not found' });
        }
        res.json(item);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', async (req, res) => {
    try {
        const { name, description } = req.body;
        if (!name || !description) {
            return res.status(400).json({ error: 'Name and description are required' });
        }
        const newItem = await storage.addItem({ name, description });
        res.status(201).json(newItem);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { name, description } = req.body;
        const updatedItem = await storage.updateItem(id, { name, description });
        if (!updatedItem) {
            return res.status(404).json({ error: 'Equipment not found' });
        }
        res.json(updatedItem);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const deleted = await storage.deleteItem(id);
        if (!deleted) {
            return res.status(404).json({ error: 'Equipment not found' });
        }
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;