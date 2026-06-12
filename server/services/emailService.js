const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return transporter;
}

async function sendReminderEmail(task) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log('⚠️  E-mail não configurado. Pulando envio para tarefa:', task.title);
    return false;
  }

  const recipient = process.env.EMAIL_TO || process.env.EMAIL_USER;
  const dueDate = new Date(task.due_date);
  const formattedDate = dueDate.toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formattedTime = dueDate.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const priorityColors = {
    high: '#e74c3c',
    medium: '#f39c12',
    low: '#27ae60',
  };
  const priorityLabels = {
    high: '🔴 Alta',
    medium: '🟡 Média',
    low: '🟢 Baixa',
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin:0; padding:0; background-color:#1a1a2e; font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
      <div style="max-width:600px; margin:0 auto; padding:20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius:16px; padding:30px; text-align:center; margin-bottom:20px;">
          <h1 style="color:#fff; margin:0; font-size:24px;">⏰ Lembrete de Tarefa</h1>
        </div>
        <div style="background:rgba(255,255,255,0.05); backdrop-filter:blur(10px); border:1px solid rgba(255,255,255,0.1); border-radius:16px; padding:30px;">
          <h2 style="color:#fff; margin-top:0; font-size:22px;">${task.title}</h2>
          ${task.description ? `<p style="color:rgba(255,255,255,0.7); font-size:16px; line-height:1.6;">${task.description}</p>` : ''}
          <div style="border-top:1px solid rgba(255,255,255,0.1); margin:20px 0; padding-top:20px;">
            <table style="width:100%; color:rgba(255,255,255,0.8);">
              <tr>
                <td style="padding:8px 0;">📅 <strong>Data:</strong></td>
                <td style="padding:8px 0;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;">🕐 <strong>Horário:</strong></td>
                <td style="padding:8px 0;">${formattedTime}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;">📊 <strong>Prioridade:</strong></td>
                <td style="padding:8px 0;">
                  <span style="background:${priorityColors[task.priority]}; padding:4px 12px; border-radius:20px; font-size:14px; color:#fff;">
                    ${priorityLabels[task.priority]}
                  </span>
                </td>
              </tr>
              <tr>
                <td style="padding:8px 0;">📁 <strong>Categoria:</strong></td>
                <td style="padding:8px 0;">${task.category}</td>
              </tr>
            </table>
          </div>
        </div>
        <p style="color:rgba(255,255,255,0.4); text-align:center; font-size:12px; margin-top:20px;">
          ToDo App Pessoal — Lembrete automático
        </p>
      </div>
    </body>
    </html>
  `;

  try {
    const mail = getTransporter();
    await mail.sendMail({
      from: `"ToDo App 📋" <${process.env.EMAIL_USER}>`,
      to: recipient,
      subject: `⏰ Lembrete: ${task.title}`,
      html: htmlContent,
    });
    console.log(`✅ E-mail enviado para ${recipient} — Tarefa: ${task.title}`);
    return true;
  } catch (error) {
    console.error('❌ Erro ao enviar e-mail:', error.message);
    return false;
  }
}

module.exports = { sendReminderEmail };
