const webPush = require('web-push');
const { queryAll, runSql } = require('../database');

function configurePush() {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    webPush.setVapidDetails(
      process.env.VAPID_EMAIL || 'mailto:todo@example.com',
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );
    console.log('✅ Web Push configurado com sucesso');
    return true;
  }
  console.log('⚠️  VAPID keys não configuradas. Web Push desativado.');
  console.log('   Gere as chaves com: npm run generate-vapid');
  return false;
}

function saveSubscription(subscription) {
  // Delete existing with same endpoint first, then insert
  runSql('DELETE FROM push_subscriptions WHERE endpoint = ?', [subscription.endpoint]);
  runSql(
    'INSERT INTO push_subscriptions (endpoint, keys_p256dh, keys_auth) VALUES (?, ?, ?)',
    [subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth]
  );
}

function removeSubscription(endpoint) {
  runSql('DELETE FROM push_subscriptions WHERE endpoint = ?', [endpoint]);
}

function getAllSubscriptions() {
  return queryAll('SELECT * FROM push_subscriptions');
}

async function sendPushNotification(task) {
  const subscriptions = getAllSubscriptions();

  if (subscriptions.length === 0) {
    console.log('⚠️  Nenhuma subscription push registrada');
    return false;
  }

  const dueDate = new Date(task.due_date);
  const formattedTime = dueDate.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const payload = JSON.stringify({
    title: `⏰ ${task.title}`,
    body: task.description
      ? `${task.description}\n📅 ${formattedTime}`
      : `Lembrete agendado para ${formattedTime}`,
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    tag: `task-${task.id}`,
    data: {
      taskId: task.id,
      url: '/',
    },
  });

  let success = false;

  for (const sub of subscriptions) {
    const pushSubscription = {
      endpoint: sub.endpoint,
      keys: {
        p256dh: sub.keys_p256dh,
        auth: sub.keys_auth,
      },
    };

    try {
      await webPush.sendNotification(pushSubscription, payload);
      console.log(`✅ Push enviado — Tarefa: ${task.title}`);
      success = true;
    } catch (error) {
      console.error('❌ Erro ao enviar push:', error.message);
      if (error.statusCode === 410 || error.statusCode === 404) {
        console.log('🗑️  Removendo subscription inválida');
        removeSubscription(sub.endpoint);
      }
    }
  }

  return success;
}

module.exports = { configurePush, saveSubscription, removeSubscription, sendPushNotification };
