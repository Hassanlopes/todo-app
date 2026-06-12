const express = require('express');
const router = express.Router();
const { saveSubscription, sendPushNotification } = require('../services/pushService');

// POST /api/notifications/subscribe — Save push subscription
router.post('/subscribe', (req, res) => {
  try {
    const subscription = req.body;

    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return res.status(400).json({ success: false, error: 'Subscription inválida' });
    }

    saveSubscription(subscription);
    console.log('✅ Nova subscription push registrada');
    res.json({ success: true, message: 'Subscription salva com sucesso' });
  } catch (error) {
    console.error('Erro ao salvar subscription:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/notifications/test — Send test notification
router.post('/test', async (req, res) => {
  try {
    const testTask = {
      id: 0,
      title: 'Notificação de Teste',
      description: 'Se você está vendo isso, as notificações push estão funcionando! 🎉',
      due_date: new Date().toISOString(),
      priority: 'medium',
      category: 'Geral',
    };

    const sent = await sendPushNotification(testTask);

    if (sent) {
      res.json({ success: true, message: 'Notificação de teste enviada!' });
    } else {
      res.status(400).json({ success: false, error: 'Nenhuma subscription encontrada. Ative as notificações primeiro.' });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/notifications/vapid-key — Get VAPID public key
router.get('/vapid-key', (req, res) => {
  const key = process.env.VAPID_PUBLIC_KEY;
  if (!key) {
    return res.status(404).json({ success: false, error: 'VAPID key não configurada' });
  }
  res.json({ success: true, data: { publicKey: key } });
});

module.exports = router;
