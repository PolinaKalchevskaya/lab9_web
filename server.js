const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const http = require('http');
const socketIO = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const itemsRouter = require('./routes/items');
app.use('/api/items', itemsRouter);

const chatHistory = [];
const MAX_MESSAGES = 50;
const onlineUsers = new Map();

io.on('connection', (socket) => {
    let userNickname = socket.id.slice(0, 6);
    
    socket.on('set username', (username) => {
        userNickname = username;
        onlineUsers.set(socket.id, { id: socket.id, username: userNickname });
        io.emit('online users', Array.from(onlineUsers.values()));
        socket.broadcast.emit('user joined', `${userNickname} присоединился к чату`);
    });
    
    socket.emit('chat history', chatHistory);
    socket.emit('online users', Array.from(onlineUsers.values()));
    
    socket.on('chat message', (data) => {
        const message = {
            id: Date.now(),
            username: data.username,
            text: data.message,
            timestamp: new Date().toLocaleTimeString(),
            userId: socket.id
        };
        
        chatHistory.push(message);
        
        if (chatHistory.length > MAX_MESSAGES) {
            chatHistory.shift();
        }
        
        io.emit('chat message', message);
    });
    
    socket.on('typing', (data) => {
        socket.broadcast.emit('user typing', { 
            username: data.username,
            isTyping: data.isTyping 
        });
    });
    
    socket.on('disconnect', () => {
        onlineUsers.delete(socket.id);
        io.emit('online users', Array.from(onlineUsers.values()));
        io.emit('user left', `${userNickname} покинул чат`);
    });
});

app.get('/chat', (req, res) => {
    res.render('chat', { title: 'Чат поддержки' });
});

app.get('/', async (req, res) => {
    const storage = require('./utils/storage');
    
    const page = parseInt(req.query.page) || 1;
    const sort = req.query.sort || 'name';
    const order = req.query.order === 'desc' ? 'desc' : 'asc';
    const search = req.query.search || '';
    
    let items = await storage.getAllItems();
    
    if (search) {
        items = items.filter(item => 
            item.name.toLowerCase().includes(search.toLowerCase())
        );
    }
    
    items.sort((a, b) => {
        let aVal = a[sort];
        let bVal = b[sort];
        
        if (typeof aVal === 'string') {
            aVal = aVal.toLowerCase();
            bVal = bVal.toLowerCase();
        }
        
        if (order === 'asc') {
            return aVal > bVal ? 1 : -1;
        } else {
            return aVal < bVal ? 1 : -1;
        }
    });
    
    const itemsPerPage = 5;
    const totalItems = items.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const startIndex = (page - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedItems = items.slice(startIndex, endIndex);
    
    res.render('index', { 
        items: paginatedItems, 
        title: 'Управление оборудованием',
        currentPage: page,
        totalPages: totalPages,
        sort: sort,
        order: order,
        search: search,
        totalItems: totalItems
    });
});

app.get('/items/new', (req, res) => {
    res.render('new', { title: 'Добавить оборудование' });
});

app.get('/items/:id/edit', async (req, res) => {
    const storage = require('./utils/storage');
    const item = await storage.getItemById(parseInt(req.params.id));
    if (!item) {
        return res.status(404).send('Оборудование не найдено');
    }
    res.render('edit', { item, title: 'Редактировать оборудование' });
});

app.get('/items/:id', async (req, res) => {
    const storage = require('./utils/storage');
    const item = await storage.getItemById(parseInt(req.params.id));
    if (!item) {
        return res.status(404).send('Оборудование не найдено');
    }
    res.render('show', { item, title: 'Просмотр оборудования' });
});

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});