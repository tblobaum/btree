import OpenAI from "openai";
import nodemailer from "nodemailer";

export class MedDaemon {
  constructor(config = {}) {
    this.openai = new OpenAI({
      apiKey: config.openaiApiKey || process.env.OPENAI_API_KEY
    });

    this.forwardTo = config.forwardTo || process.env.MED_FORWARD_TO;
    this.forwardFrom = config.forwardFrom || process.env.MED_FORWARD_FROM;

    this.mailer = nodemailer.createTransport({
      host: config.smtpHost || process.env.SMTP_HOST,
      port: Number(config.smtpPort || process.env.SMTP_PORT || 587),
      secure: false,
      auth: {
        user: config.smtpUser || process.env.SMTP_USER,
        pass: config.smtpPass || process.env.SMTP_PASS
      }
    });
  }

  async receive(payload) {
    const normalized = this.normalize(payload);
    const aiReport = await this.forwardToAI(normalized);

    if (normalized.forwardClinical === true) {
      await this.forwardToClinicalRecipient(normalized, aiReport);
    }

    return {
      daemon: "MED DAEMON",
      status: "received",
      ai_report: aiReport,
      notice: "Not a diagnosis. Seek professional care when appropriate."
    };
  }

  normalize(payload) {
    return {
      patientName: payload.patientName || "Unknown",
      contact: payload.contact || null,
      subject: payload.subject || "Medical Information",
      message: payload.message || "",
      symptoms: payload.symptoms || [],
      medications: payload.medications || [],
      allergies: payload.allergies || [],
      forwardClinical: Boolean(payload.forwardClinical)
    };
  }

  async forwardToAI(data) {
    const response = await this.openai.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        {
          role: "system",
          content: "You summarize medical intake data without diagnosing."
        },
        {
          role: "user",
          content: JSON.stringify(data, null, 2)
        }
      ]
    });

    return response.choices[0].message.content;
  }

  async forwardToClinicalRecipient(data, aiReport) {
    if (!this.forwardTo) return;

    await this.mailer.sendMail({
      from: this.forwardFrom,
      to: this.forwardTo,
      subject: `[MED DAEMON] ${data.subject}`,
      text: `${JSON.stringify(data, null, 2)}\n\nAI SUMMARY:\n${aiReport}`
    });
  }
}
