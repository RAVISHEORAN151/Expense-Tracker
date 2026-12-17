
export const sendEmail = async (to, subject, html) => {
    const { EMAIL_USER, EMAIL_PASS } = process.env;

    if (!EMAIL_USER || !EMAIL_PASS) return false;

    const { default: nodemailer } = await import('nodemailer');

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: EMAIL_USER, pass: EMAIL_PASS }
    });

    await transporter.sendMail({ from: EMAIL_USER, to, subject, html });

    return true;
};
