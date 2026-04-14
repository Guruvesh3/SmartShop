import nodemailer from 'nodemailer';

// You can use a free Ethereal account for testing, or your actual SMTP info.
// We'll mock a default Ethereal config for development testing if none is provided.
let transporter;

export const initMailer = async () => {
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log(`✅ Mailer configured using ${process.env.SMTP_HOST}`);
  } else {
    // Generate test SMTP service account from ethereal.email
    let testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log(`⚠️ Mailer running in Test Mode (Ethereal)`);
  }
};

export const sendOrderConfirmation = async (orderId, total, userEmail, userName) => {
  if (!transporter || !userEmail) return;

  try {
    const info = await transporter.sendMail({
      from: '"SmartShop" <noreply@smartshop.com>',
      to: userEmail,
      subject: `Order Confirmed: ${orderId}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
          <h2 style="color: #10B981; text-align: center;">Order Confirmed!</h2>
          <p>Hi ${userName || 'Customer'},</p>
          <p>Thank you for your purchase with SmartShop. Your payment of <strong>₹${total.toFixed(0)}</strong> has been successfully processed.</p>
          <p>Your Order ID is: <strong>${orderId}</strong></p>
          <p>We are currently packing your items and will notify you once they ship!</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="font-size: 12px; color: #888; text-align: center;">If you have any questions, reply to this email.</p>
        </div>
      `,
    });

    console.log(`[MAILER] Receipt sent to ${userEmail}`);
    if (info.messageId && transporter.options.host === "smtp.ethereal.email") {
      console.log(`[MAILER] Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }
  } catch (err) {
    console.error(`[MAILER] Failed to send email to ${userEmail}:`, err.message);
  }
};
