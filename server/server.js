require('dotenv').config();

const express = require('express');
const path = require('path');
const { getDatabase, closeDatabase } = require('./database');
const { configurePush } = require('./services/pushService');
const { startScheduler } = require('./services/scheduler');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, '..', 'public')));

// API Routes
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/sushi', require('./routes/sushi'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Initialize
async function start() {
  // Init database (async for sql.js)
  await getDatabase();
  console.log('💾 Banco de dados inicializado');

  // Configure push notifications
  configurePush();

  // Start scheduler
  startScheduler();

  // Start server
  app.listen(PORT, () => {
    console.log(`\n🚀 ToDo App rodando em http://localhost:${PORT}`);
    console.log(`   Ambiente: ${process.env.NODE_ENV || 'development'}`);
    console.log(`   Data/Hora: ${new Date().toLocaleString('pt-BR')}\n`);
  });
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Encerrando servidor...');
  closeDatabase();
  process.exit(0);
});

process.on('SIGTERM', () => {
  closeDatabase();
  process.exit(0);
});

start().catch((err) => {
  console.error('❌ Erro ao iniciar servidor:', err);
  process.exit(1);
});
