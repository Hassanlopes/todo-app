const cron = require('node-cron');
const { queryAll, runSql } = require('../database');
const { sendReminderEmail } = require('./emailService');
const { sendPushNotification } = require('./pushService');

function startScheduler() {
  // Run every minute to check for pending notifications
  cron.schedule('* * * * *', async () => {
    try {
      await checkPendingNotifications();
    } catch (error) {
      console.error('❌ Erro no scheduler:', error.message);
    }
  });

  console.log('⏰ Scheduler iniciado — verificando notificações a cada minuto');
}

async function checkPendingNotifications() {
  // Find tasks that:
  // 1. Are not completed
  // 2. Have not been notified yet
  // 3. Have a due_date set
  // 4. Are within the notification window (due_date - notify_before_minutes <= now)
  const tasks = queryAll(`
    SELECT * FROM tasks
    WHERE is_completed = 0
      AND notified = 0
      AND due_date IS NOT NULL
      AND datetime(due_date, '-' || notify_before_minutes || ' minutes') <= datetime('now', 'localtime')
  `);

  for (const task of tasks) {
    console.log(`\n🔔 Notificando tarefa: "${task.title}"`);

    let emailSent = false;
    let pushSent = false;

    // Send email notification
    if (task.notify_email) {
      emailSent = await sendReminderEmail(task);
    }

    // Send push notification
    if (task.notify_push) {
      pushSent = await sendPushNotification(task);
    }

    // Mark as notified if at least one notification was attempted
    if (task.notify_email || task.notify_push) {
      runSql("UPDATE tasks SET notified = 1, updated_at = datetime('now', 'localtime') WHERE id = ?", [task.id]);
      console.log(`✅ Tarefa "${task.title}" marcada como notificada (email: ${emailSent}, push: ${pushSent})`);
    }
  }
}

module.exports = { startScheduler };
