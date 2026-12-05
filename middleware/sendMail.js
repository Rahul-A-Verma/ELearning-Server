const sendMail = async (email, subject, data) => {
  if (!process.env.BREVO_API_KEY) {
    throw new Error("BREVO_API_KEY is missing in environment variables");
  }

  const displayName = data.userName || data.UserName || "Learner";
  const senderEmail = process.env.MAIL_FROM || process.env.Gmail;

  if (!senderEmail) {
    throw new Error("MAIL_FROM or Gmail sender address is missing in environment variables");
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OTP Verification</title>
</head>
<body style="font-family: Arial, sans-serif; padding: 20px; background-color: #f4f6f9;">
  <div style="max-width: 480px; margin: auto; background: #ffffff; padding: 24px; border-radius: 10px; text-align: center;">
    <h2 style="color: #053474;">OTP Verification</h2>
    <p>Hello ${displayName}, your One-Time Password (OTP) for LearnNest is:</p>
    <p style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #094f9f;">${data.otp}</p>
    <p style="color: #666666; font-size: 13px;">This code is valid for 5 minutes.</p>
  </div>
</body>
</html>`;

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": process.env.BREVO_API_KEY,
      "content-type": "application/json",
    },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      sender: {
        name: "LearnNest",
        email: senderEmail,
      },
      to: [
        {
          email,
          name: displayName,
        },
      ],
      subject,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Email API error (${response.status}): ${errText}`);
  }
};

export default sendMail;